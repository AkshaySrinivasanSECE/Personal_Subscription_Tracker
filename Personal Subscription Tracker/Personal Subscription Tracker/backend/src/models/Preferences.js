import mongoose from "mongoose";
const schema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    monthlyBudget: { type: Number, default: 0, min: 0, max: 10000000 }
}, { timestamps: true });
export default mongoose.model("Preferences", schema);
