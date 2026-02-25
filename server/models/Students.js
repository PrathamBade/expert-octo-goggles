import mongoose from "mongoose";

const studentSchema = new mongoose.Schema({
    name: String,
    email: String,
    disabilityDetected: String,
    settings: {
        textSize: String,
        contrastMode: Boolean,
        audioMode: Boolean
    }
});

export default mongoose.model("Student", studentSchema);