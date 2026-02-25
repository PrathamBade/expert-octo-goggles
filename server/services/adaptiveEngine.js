// Adaptive Engine
// Analyzes behavior summary from a test session
// Returns whether to adjust the timer and by how much

export function analyzeAndAdjust(behaviorSummary, currentTimeRemaining) {
  let adjustment = 0;
  const reasons = [];

  // --- NEGATIVE SIGNALS (student is struggling / distracted) ---

  // Idle detected repeatedly → student is stuck or confused
  if (behaviorSummary.idleCount >= 3) {
    const extra = Math.min(behaviorSummary.idleCount * 10, 60);
    adjustment += extra;
    reasons.push(`Idle detected ${behaviorSummary.idleCount} times → +${extra}s`);
  }

  // Gaze away from screen → distracted or struggling to read
  if (behaviorSummary.gazeAwayCount >= 3) {
    const extra = Math.min(behaviorSummary.gazeAwayCount * 8, 48);
    adjustment += extra;
    reasons.push(`Gaze away ${behaviorSummary.gazeAwayCount} times → +${extra}s`);
  }

  // Face not detected → student left screen or positioning issue
  if (behaviorSummary.faceNotDetectedCount >= 2) {
    const extra = Math.min(behaviorSummary.faceNotDetectedCount * 12, 60);
    adjustment += extra;
    reasons.push(`Face not detected ${behaviorSummary.faceNotDetectedCount} times → +${extra}s`);
  }

  // --- NEGATIVE SIGNALS (concerning behavior) ---

  // Rapid question skipping → anxiety or guessing randomly
  if (behaviorSummary.rapidSkipCount >= 3) {
    const extra = Math.min(behaviorSummary.rapidSkipCount * 6, 36);
    adjustment += extra;
    reasons.push(`Rapid skipping ${behaviorSummary.rapidSkipCount} times → +${extra}s`);
  }

  // Tab switching → distraction or looking up answers
  if (behaviorSummary.tabSwitchCount >= 2) {
    const penalty = Math.min(behaviorSummary.tabSwitchCount * 5, 30);
    adjustment -= penalty;
    reasons.push(`Tab switched ${behaviorSummary.tabSwitchCount} times → -${penalty}s`);
  }

  // --- CAP TOTAL ADJUSTMENT ---
  // Max +120 seconds added, max -60 seconds removed per engine call
  adjustment = Math.max(-60, Math.min(120, adjustment));

  const newTime = Math.max(30, currentTimeRemaining + adjustment); // never below 30s
  const adjusted = adjustment !== 0;

  return {
    adjusted,
    adjustment,
    newTime,
    reasons,
    severity: getSeverity(behaviorSummary)
  };
}

// Severity helps frontend decide what warning to show the student
function getSeverity(behaviorSummary) {
  const totalIssues =
    behaviorSummary.idleCount +
    behaviorSummary.gazeAwayCount +
    behaviorSummary.faceNotDetectedCount +
    behaviorSummary.rapidSkipCount;

  if (totalIssues >= 10) return "high";
  if (totalIssues >= 5) return "medium";
  return "low";
}

// Generates a human-readable insight for the results page
export function generateBehaviorInsights(behaviorSummary) {
  const insights = [];

  if (behaviorSummary.idleCount >= 3) {
    insights.push("You paused frequently — some questions may have been challenging.");
  }
  if (behaviorSummary.gazeAwayCount >= 3) {
    insights.push("Your gaze moved away from the screen several times.");
  }
  if (behaviorSummary.faceNotDetectedCount >= 2) {
    insights.push("You moved away from the camera a few times during the test.");
  }
  if (behaviorSummary.rapidSkipCount >= 3) {
    insights.push("You skipped through some questions quickly — consider reviewing those.");
  }
  if (behaviorSummary.tabSwitchCount >= 2) {
    insights.push("You switched tabs during the test.");
  }
  if (behaviorSummary.timerAdjustments > 0) {
    insights.push(`Your timer was adjusted ${behaviorSummary.timerAdjustments} time(s) based on your activity.`);
  }
  if (insights.length === 0) {
    insights.push("Great focus throughout the test! Well done.");
  }

  return insights;
}