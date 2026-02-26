import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import Timer from "../components/Timer";
import ProgressBar from "../components/ProgressBar";
import QuestionCard from "../components/QuestionCard";
import BehaviorTracker from "../components/BehaviorTracker";
import { useMouseBehavior } from "../hooks/useMouseBehavior";
import { useAccessibility } from "../context/AccessibilityContext";
import AdhdDetectionModal from "../components/AdhdDetectionModal";

function TestPage() {
  const navigate = useNavigate();

  const studentId = sessionStorage.getItem("studentId");
  const sessionId = sessionStorage.getItem("sessionId");
  const totalQuestions = parseInt(sessionStorage.getItem("totalQuestions") || "10");
  const timeAlloted = parseInt(sessionStorage.getItem("timeAlloted") || "600");

  const [question, setQuestion] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(timeAlloted);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);
  const [trackerReady, setTrackerReady] = useState(false);
  const questionStartTime = useRef(Date.now());
  const { setAdhdFocus } = useAccessibility();
const [showAdhdModal, setShowAdhdModal] = useState(false);

const handleErraticMouse = useCallback((changeCount) => {
  console.log(`⚠️ Erratic mouse detected: ${changeCount} direction changes`);
  setShowAdhdModal(true);
}, []);

const { resetTrigger } = useMouseBehavior(handleErraticMouse);

const handleAdhdConfirm = () => {
  setAdhdFocus(true);
  setShowAdhdModal(false);
  resetTrigger();
};

const handleAdhdDismiss = () => {
  setShowAdhdModal(false);
  resetTrigger();
};
  // Redirect if no session
  useEffect(() => {
    if (!studentId || !sessionId) navigate("/");
  }, []);

  // Load question
  const loadQuestion = useCallback(async (index) => {
    setLoading(true);
    setSelectedAnswer(null);
    questionStartTime.current = Date.now();
    try {
      const res = await API.get(`/tests/next/${sessionId}?currentIndex=${index}`);
      if (res.data.done) {
        await handleSubmit();
        return;
      }
      setQuestion(res.data.question);
      setTimeRemaining(res.data.timeRemaining);
    } catch (err) {
      showNotification("Failed to load question.", "error");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadQuestion(0);
  }, []);

  const showNotification = (message, type = "info") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Timer adjustment callback from BehaviorTracker
  const handleTimerAdjustment = useCallback((newTime, reasons) => {
    setTimeRemaining(newTime);
    if (reasons && reasons.length > 0) {
      showNotification(`⏱ Timer adjusted: ${reasons[0]}`, "warning");
    }
  }, []);

  // Answer a question
  const handleAnswer = (option) => {
    setSelectedAnswer(option);
  };

  // Move to next question
  const handleNext = async () => {
    if (!selectedAnswer) {
      showNotification("Please select an answer before continuing.", "warning");
      return;
    }

    const timeSpent = Math.round((Date.now() - questionStartTime.current) / 1000);

    try {
      await API.post("/tests/answer", {
        sessionId,
        questionId: question._id,
        selected: selectedAnswer,
        timeSpent,
      });
    } catch (err) {
      console.error("Answer save failed:", err.message);
    }

    // Log rapid skip if applicable
    if (window.__logRapidSkip) window.__logRapidSkip();

    const nextIndex = questionIndex + 1;
    if (nextIndex >= totalQuestions) {
      await handleSubmit();
    } else {
      setQuestionIndex(nextIndex);
      loadQuestion(nextIndex);
    }
  };

  // Submit test
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await API.post("/tests/submit", { sessionId });
      sessionStorage.setItem("results", JSON.stringify(res.data));
      navigate("/results");
    } catch (err) {
      showNotification("Failed to submit test. Please try again.", "error");
      setSubmitting(false);
    }
  };

  if (submitting) {
    return (
      <div className="page">
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "3rem", marginBottom: "16px" }}>⏳</div>
          <h2>Submitting your test...</h2>
          <p>Please wait a moment.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-top">
      {/* Behavior Tracker - invisible */}
      <BehaviorTracker
        studentId={studentId}
        sessionId={sessionId}
        onTimerAdjustment={handleTimerAdjustment}
        onTrackerReady={() => setTrackerReady(true)}
      />
      {/* Loading overlay until tracker is ready */}
      {!trackerReady && (
        <div style={{
          position: "fixed",
          top: 0, left: 0,
          width: "100vw", height: "100vh",
          background: "rgba(255, 248, 240, 0.95)",
          zIndex: 2000,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px"
        }}>
          <div style={{ fontSize: "4rem" }}>🧠</div>
          <h2 style={{ color: "#d9623f" }}>Setting up your test...</h2>
          <p style={{ color: "#7a5c4a", textAlign: "center", maxWidth: "300px" }}>
            We are loading the focus tracking system. This usually takes 10–20 seconds.
          </p>
          <div style={{
            width: "200px",
            height: "8px",
            background: "#f0ddd0",
            borderRadius: "999px",
            overflow: "hidden"
          }}>
            <div style={{
              height: "100%",
              width: "60%",
              background: "linear-gradient(90deg, #f4845f, #f9b49a)",
              borderRadius: "999px",
              animation: "pulse 1.5s ease-in-out infinite"
            }} />
          </div>
          <p style={{ fontSize: "0.85rem", color: "#aaa" }}>Please allow camera access when prompted</p>
        </div>
      )}
      {/* Notification Banner */}
      {notification && (
        <div style={{
          position: "fixed",
          top: "16px",
          left: "50%",
          transform: "translateX(-50%)",
          background: notification.type === "error" ? "#e74c3c" : notification.type === "warning" ? "#f0a500" : "#5cb85c",
          color: "white",
          padding: "12px 24px",
          borderRadius: "12px",
          fontWeight: "600",
          zIndex: 1000,
          boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
          maxWidth: "90vw",
          textAlign: "center"
        }}>
          {notification.message}
        </div>
      )}

      {/* Top Bar */}
      <div style={{
        width: "100%",
        maxWidth: "720px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "16px 0",
        marginBottom: "16px"
      }}>
        <span style={{ fontWeight: "700", fontSize: "1.1rem", color: "#d9623f" }}>
          📝 Adaptive Test
        </span>
        <Timer
          timeRemaining={timeRemaining}
          setTimeRemaining={setTimeRemaining}
          onTimeUp={handleSubmit}
        />
      </div>

      {/* Progress Bar */}
      <div style={{ width: "100%", maxWidth: "720px", marginBottom: "24px" }}>
        <ProgressBar current={questionIndex + 1} total={totalQuestions} />
      </div>

      {/* Question */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "48px" }}>
          <div style={{ fontSize: "2rem" }}>🔄</div>
          <p style={{ marginTop: "12px" }}>Loading question...</p>
        </div>
      ) : (
        <QuestionCard
          question={question}
          selectedAnswer={selectedAnswer}
          onAnswer={handleAnswer}
        />
      )}

      {/* Next Button */}
      {!loading && (
        <div style={{
          width: "100%",
          maxWidth: "680px",
          display: "flex",
          justifyContent: "flex-end",
          marginTop: "24px",
          gap: "12px"
        }}>
          <button
            className="btn-primary"
            onClick={handleNext}
            disabled={!selectedAnswer}
            style={{ opacity: selectedAnswer ? 1 : 0.5 }}
          >
            {questionIndex + 1 >= totalQuestions ? "Submit Test ✅" : "Next Question →"}
          </button>
        </div>
      )}
      {showAdhdModal && (
    <AdhdDetectionModal
      onConfirm={handleAdhdConfirm}
      onDismiss={handleAdhdDismiss}
     />
        )}
    </div>
  );
}

export default TestPage;