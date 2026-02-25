import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";

function StartTest() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleStart = async () => {
    if (!name.trim() || !email.trim()) {
      setError("Please enter your name and email.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      // Create student
      const studentRes = await API.post("/students", { name, email });
      const studentId = studentRes.data._id;

      // Start test session
      const testRes = await API.post("/tests/start", { studentId });

      // Store in sessionStorage for use across pages
      sessionStorage.setItem("studentId", studentId);
      sessionStorage.setItem("studentName", name);
      sessionStorage.setItem("sessionId", testRes.data.sessionId);
      sessionStorage.setItem("totalQuestions", testRes.data.totalQuestions);
      sessionStorage.setItem("timeAlloted", testRes.data.timeAlloted);

      navigate("/test");
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="card" style={{ width: "100%", maxWidth: "480px" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{ fontSize: "3rem", marginBottom: "8px" }}>📝</div>
          <h1>Welcome!</h1>
          <p style={{ fontSize: "1rem", color: "#7a5c4a" }}>
            Enter your details to begin the test
          </p>
        </div>

        {/* Form */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label style={{
              display: "block",
              marginBottom: "6px",
              fontWeight: "600",
              color: "#3d2c1e"
            }}>
              Your Name
            </label>
            <input
              type="text"
              placeholder="e.g. Arjun"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label style={{
              display: "block",
              marginBottom: "6px",
              fontWeight: "600",
              color: "#3d2c1e"
            }}>
              Email Address
            </label>
            <input
              type="email"
              placeholder="e.g. arjun@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleStart()}
            />
          </div>

          {error && <p className="error">⚠️ {error}</p>}

          <button
            className="btn-primary"
            onClick={handleStart}
            disabled={loading}
            style={{ marginTop: "8px", opacity: loading ? 0.7 : 1 }}
          >
            {loading ? "Setting up your test..." : "Start Test 🚀"}
          </button>
        </div>

        {/* Info */}
        <div style={{
          marginTop: "24px",
          padding: "16px",
          background: "#fff8f0",
          borderRadius: "12px",
          fontSize: "0.9rem",
          color: "#7a5c4a",
          lineHeight: "1.8"
        }}>
          ℹ️ <strong>What to expect:</strong><br />
          • 10 questions<br />
          • 10 minutes to complete<br />
          • Timer adjusts based on your activity<br />
          • Camera access needed for focus tracking
        </div>
      </div>
    </div>
  );
}

export default StartTest;