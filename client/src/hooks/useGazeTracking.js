import { useEffect, useRef, useCallback } from "react";

export function useGazeTracking(onGazeAway, onFaceNotDetected, videoElementRef) {
  const detectorRef = useRef(null);
  const intervalRef = useRef(null);
  const streamRef = useRef(null);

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
        // Request camera first so user sees the permission popup
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (!isMounted) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;

        // Attach stream to the visible video element passed from TestPage
        if (videoElementRef && videoElementRef.current) {
          videoElementRef.current.srcObject = stream;
        }

        // Dynamically import TensorFlow to avoid blocking UI
        const tf = await import("@tensorflow/tfjs");
        const faceLandmarksDetection = await import("@tensorflow-models/face-landmarks-detection");

        await tf.setBackend("webgl");
        await tf.ready();

        const model = faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh;
        const detectorConfig = {
          runtime: "mediapipe",
          solutionPath: "https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh",
          refineLandmarks: false,
        };
        detectorRef.current = await faceLandmarksDetection.createDetector(model, detectorConfig);

        if (!isMounted) return;

        // Run detection every 2 seconds
        intervalRef.current = setInterval(async () => {
          if (!isMounted || !detectorRef.current || !videoElementRef?.current) return;
          try {
            const faces = await detectorRef.current.estimateFaces(videoElementRef.current);

            if (faces.length === 0) {
              onFaceNotDetected();
              return;
            }

            const keypoints = faces[0].keypoints;
            const noseTip = keypoints.find((k) => k.name === "noseTip");
            const leftEye = keypoints.find((k) => k.name === "leftEye");
            const rightEye = keypoints.find((k) => k.name === "rightEye");

            if (noseTip && leftEye && rightEye) {
              const eyeCenterX = (leftEye.x + rightEye.x) / 2;
              const eyeCenterY = (leftEye.y + rightEye.y) / 2;
              const gazeOffsetX = Math.abs(noseTip.x - eyeCenterX);
              const gazeOffsetY = Math.abs(noseTip.y - eyeCenterY);
              if (gazeOffsetX > 40 || gazeOffsetY > 30) {
                onGazeAway();
              }
            }
          } catch (err) {
            console.warn("Detection error:", err.message);
          }
        }, 2000);

      } catch (err) {
        console.warn("Gaze tracking unavailable:", err.message);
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