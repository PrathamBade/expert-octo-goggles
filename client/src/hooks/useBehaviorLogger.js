import { useCallback } from "react";
import API from "../api/axios";

export function useBehaviorLogger(studentId, sessionId) {
  const logEvent = useCallback(
    async (event, details = {}) => {
      if (!studentId || !sessionId) return null;

      try {
        const response = await API.post("/behavior/log", {
          studentId,
          sessionId,
          event,
          timestamp: Date.now(),
          details,
        });
        return response.data;
      } catch (err) {
        console.error("Behavior log failed:", err.message);
        return null;
      }
    },
    [studentId, sessionId]
  );

  return { logEvent };
}