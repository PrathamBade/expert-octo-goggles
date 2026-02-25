import { useEffect, useRef } from "react";

export function useInactivityTracking(onIdle, idleThreshold = 10000) {
  // idleThreshold in ms, default 10 seconds
  const timerRef = useRef(null);
  const isIdleRef = useRef(false);

  useEffect(() => {
    const resetTimer = () => {
      if (isIdleRef.current) {
        isIdleRef.current = false;
      }
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        isIdleRef.current = true;
        onIdle();
      }, idleThreshold);
    };

    const events = ["mousemove", "keydown", "mousedown", "touchstart", "scroll"];
    events.forEach((e) => window.addEventListener(e, resetTimer));

    // Start the timer immediately
    resetTimer();

    return () => {
      clearTimeout(timerRef.current);
      events.forEach((e) => window.removeEventListener(e, resetTimer));
    };
  }, [onIdle, idleThreshold]);
}