import { useEffect, useRef, useCallback } from "react";
import { useBehaviorLogger } from "../hooks/useBehaviorLogger";
import { useInactivityTracking } from "../hooks/useInactivityTracking";
import { useGazeTracking } from "../hooks/useGazeTracking";

function BehaviorTracker({ studentId, sessionId, onTimerAdjustment }) {
  const { logEvent } = useBehaviorLogger(studentId, sessionId);
  const lastSkipTime = useRef(null);
  const skipCountRef = useRef(0);
  const videoRef = useRef(null);

  const handleIdle = useCallback(async () => {
    const result = await logEvent("idle", { note: "User inactive for 10 seconds" });
    if (result?.timerAdjustment?.adjusted) {
      onTimerAdjustment(result.timerAdjustment.newTime, result.timerAdjustment.reasons);
    }
  }, [logEvent, onTimerAdjustment]);

  const handleGazeAway = useCallback(async () => {
    const result = await logEvent("gaze_away", { note: "Gaze deviated from screen" });
    if (result?.timerAdjustment?.adjusted) {
      onTimerAdjustment(result.timerAdjustment.newTime, result.timerAdjustment.reasons);
    }
  }, [logEvent, onTimerAdjustment]);

  const handleFaceNotDetected = useCallback(async () => {
    const result = await logEvent("face_not_detected", { note: "No face detected by camera" });
    if (result?.timerAdjustment?.adjusted) {
      onTimerAdjustment(result.timerAdjustment.newTime, result.timerAdjustment.reasons);
    }
  }, [logEvent, onTimerAdjustment]);

  // Tab switch
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.hidden) {
        const result = await logEvent("tab_switch", { note: "Student switched tab" });
        if (result?.timerAdjustment?.adjusted) {
          onTimerAdjustment(result.timerAdjustment.newTime, result.timerAdjustment.reasons);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [logEvent, onTimerAdjustment]);

  // Inactivity
  useInactivityTracking(handleIdle, 10000);

  // Gaze tracking with visible video ref
  useGazeTracking(handleGazeAway, handleFaceNotDetected, videoRef);

  // Rapid skip logger
  useEffect(() => {
    window.__logRapidSkip = async () => {
      const now = Date.now();
      if (lastSkipTime.current && now - lastSkipTime.current < 3000) {
        skipCountRef.current += 1;
        if (skipCountRef.current >= 2) {
          const result = await logEvent("rapid_skip", { note: "Rapid skipping detected" });
          if (result?.timerAdjustment?.adjusted) {
            onTimerAdjustment(result.timerAdjustment.newTime, result.timerAdjustment.reasons);
          }
          skipCountRef.current = 0;
        }
      } else {
        skipCountRef.current = 1;
      }
      lastSkipTime.current = now;
    };
    return () => { window.__logRapidSkip = null; };
  }, [logEvent, onTimerAdjustment]);

  return (
    <div style={{
      position: "fixed",
      bottom: "16px",
      right: "16px",
      zIndex: 999,
      borderRadius: "12px",
      overflow: "hidden",
      boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
      border: "3px solid #f4845f",
      background: "#000"
    }}>
      <div style={{
        background: "#f4845f",
        color: "white",
        fontSize: "0.7rem",
        fontWeight: "700",
        padding: "4px 8px",
        textAlign: "center"
      }}>
        📷 Focus Tracking ON
      </div>
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        width={160}
        height={120}
        style={{ display: "block" }}
      />
    </div>
  );
}

export default BehaviorTracker;