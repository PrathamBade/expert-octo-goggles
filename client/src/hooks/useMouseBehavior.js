import { useEffect, useRef, useCallback } from "react";

export function useMouseBehavior(onErraticDetected) {
  const positionsRef = useRef([]);
  const lastDirectionRef = useRef(null);
  const directionChangesRef = useRef(0);
  const checkIntervalRef = useRef(null);
  const hasTriggeredRef = useRef(false);

  const getDirection = (dx, dy) => {
    if (Math.abs(dx) > Math.abs(dy)) {
      return dx > 0 ? "right" : "left";
    }
    return dy > 0 ? "down" : "up";
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      const now = Date.now();
      positionsRef.current.push({ x: e.clientX, y: e.clientY, t: now });

      // Keep only last 30 positions
      if (positionsRef.current.length > 30) {
        positionsRef.current.shift();
      }

      // Calculate direction changes
      const positions = positionsRef.current;
      if (positions.length >= 2) {
        const prev = positions[positions.length - 2];
        const curr = positions[positions.length - 1];
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;

        // Only count significant movements
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
          const direction = getDirection(dx, dy);
          if (lastDirectionRef.current && direction !== lastDirectionRef.current) {
            directionChangesRef.current += 1;
          }
          lastDirectionRef.current = direction;
        }
      }
    };

    // Check every 5 seconds if movement is erratic
    checkIntervalRef.current = setInterval(() => {
      const changes = directionChangesRef.current;
      console.log(`Mouse direction changes in last 5s: ${changes}`);

      // More than 20 direction changes in 5 seconds = erratic
      if (changes > 20 && !hasTriggeredRef.current) {
        hasTriggeredRef.current = true;
        onErraticDetected(changes);
      }

      // Reset counter
      directionChangesRef.current = 0;
    }, 5000);

    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      clearInterval(checkIntervalRef.current);
    };
  }, [onErraticDetected]);

  // Allow re-triggering after confirmation
  const resetTrigger = useCallback(() => {
    hasTriggeredRef.current = false;
  }, []);

  return { resetTrigger };
}