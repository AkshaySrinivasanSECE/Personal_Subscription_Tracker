import mongoose from "mongoose";

const schema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0, max: 10000000 },
    category: { type: String, enum: ["Entertainment", "Productivity", "Utilities", "Health", "Education", "Other"], required: true },
    cycle: { type: String, enum: ["monthly", "yearly"], required: true },
    renewalDate: { type: String, required: true },
    status: { type: String, enum: ["active", "paused", "cancelled"], default: "active" },
    notes: { type: String, maxlength: 1000, default: "" },
    trialEndsOn: { type: String, default: "" },
    reminderDays: { type: Number, default: 3, min: 0, max: 30 },
    remindersEnabled: { type: Boolean, default: true },
    logoUrl: { type: String, default: "" },
    logoPublicId: { type: String, default: "" },
    priceHistory: [{
        _id: false,
        amount: Number,
        cycle: String,
        recordedAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true, optimisticConcurrency: true });

export default mongoose.model("Subscription", schema);
