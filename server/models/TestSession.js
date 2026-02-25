import mongoose from "mongoose";

const answerSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, ref: "Question" },
  selected: { type: String, default: null },
  isCorrect: { type: Boolean, default: false },
  timeSpent: { type: Number, default: 0 } // in seconds
});

const testSessionSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  questions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
  answers: [answerSchema],
  score: { type: Number, default: null },
  status: { type: String, enum: ["in_progress", "completed", "abandoned"], default: "in_progress" },
  timeAlloted: { type: Number, default: 60 }, // in seconds, default 10 mins
  timeRemaining: { type: Number, default: 60 },
  behaviorSummary: {
    idleCount: { type: Number, default: 0 },
    rapidSkipCount: { type: Number, default: 0 },
    gazeAwayCount: { type: Number, default: 0 },
    faceNotDetectedCount: { type: Number, default: 0 },
    tabSwitchCount: { type: Number, default: 0 },
    timerAdjustments: { type: Number, default: 0 }
  },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null }
});

export default mongoose.model("TestSession", testSessionSchema);