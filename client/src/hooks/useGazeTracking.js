import { useEffect, useRef, useCallback } from "react";

let detectorInstance = null;

export function useGazeTracking(onGazeAway, onFaceNotDetected, videoElementRef, onReady) {
  const intervalRef = useRef(null);
  const streamRef = useRef(null);
  const gazeAwayCountRef = useRef(0); // require multiple detections before triggering

  const stopTracking = useCallback(() => {
    clearInterval(intervalRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const startTracking = async () => {
      try {
        const tf = await import("@tensorflow/tfjs");
        const faceLandmarksDetection = await import("@tensorflow-models/face-landmarks-detection");

        await tf.setBackend("webgl");
        await tf.ready();
        console.log("✅ TensorFlow WebGL ready");

        if (!detectorInstance) {
          const model = faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh;
          detectorInstance = await faceLandmarksDetection.createDetector(model, {
            runtime: "tfjs",
            refineLandmarks: true, // needed for accurate iris tracking
            maxFaces: 1,
          });
          console.log("✅ FaceMesh loaded");
        }

        if (!isMounted) return;

        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (!isMounted) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;

        if (videoElementRef?.current) {
          videoElementRef.current.srcObject = stream;
          // Wait for video to be ready
          await new Promise((resolve) => {
            videoElementRef.current.onloadedmetadata = resolve;
          });
        }

        if (onReady) onReady();
        console.log("✅ Camera ready, gaze tracking active");

        intervalRef.current = setInterval(async () => {
          if (!isMounted || !detectorInstance || !videoElementRef?.current) return;

          const video = videoElementRef.current;
          if (video.readyState < 2) return; // video not ready yet

          try {
            const faces = await detectorInstance.estimateFaces(video);

            if (faces.length === 0) {
              gazeAwayCountRef.current += 1;
              console.log(`⚠️ No face detected (${gazeAwayCountRef.current})`);
              if (gazeAwayCountRef.current >= 2) {
                onFaceNotDetected();
                gazeAwayCountRef.current = 0;
              }
              return;
            }

            gazeAwayCountRef.current = 0; // reset on face found
            const keypoints = faces[0].keypoints;
            const videoWidth = video.videoWidth;
            const videoHeight = video.videoHeight;

            // --- METHOD: Use face bounding box center vs video center ---
            // This is more reliable than nose/eye math
            const xCoords = keypoints.map(k => k.x);
            const yCoords = keypoints.map(k => k.y);
            const faceMinX = Math.min(...xCoords);
            const faceMaxX = Math.max(...xCoords);
            const faceMinY = Math.min(...yCoords);
            const faceMaxY = Math.max(...yCoords);

            const faceCenterX = (faceMinX + faceMaxX) / 2;
            const faceCenterY = (faceMinY + faceMaxY) / 2;

            const videoCenterX = videoWidth / 2;
            const videoCenterY = videoHeight / 2;

            // Allow 35% deviation from center before flagging
            const thresholdX = videoWidth * 0.35;
            const thresholdY = videoHeight * 0.35;

            const deviationX = Math.abs(faceCenterX - videoCenterX);
            const deviationY = Math.abs(faceCenterY - videoCenterY);

            console.log(`Face center: (${faceCenterX.toFixed(0)}, ${faceCenterY.toFixed(0)}) | Video center: (${videoCenterX}, ${videoCenterY}) | Deviation: (${deviationX.toFixed(0)}, ${deviationY.toFixed(0)})`);

            if (deviationX > thresholdX || deviationY > thresholdY) {
              console.log("⚠️ Gaze away — face not centered");
              onGazeAway();
            } else {
              console.log("✅ Looking at screen");
            }

          } catch (err) {
            console.warn("Detection error:", err.message);
          }
        }, 5000);

      } catch (err) {
        console.warn("Gaze tracking unavailable:", err.message);
        if (onReady) onReady();
      }
    };

    startTracking();

    return () => {
      isMounted = false;
      stopTracking();
    };
  }, []);

  return { stopTracking };
}