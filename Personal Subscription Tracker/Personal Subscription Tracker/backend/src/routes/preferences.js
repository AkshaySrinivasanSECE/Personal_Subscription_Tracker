import { Router } from "express";
import Preferences from "../models/Preferences.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
const router = Router();
router.use(authMiddleware);
router.get("/", async (req, res) => {
    const preferences = await Preferences.findOne({ user: req.user._id });
    res.json({ monthlyBudget: preferences?.monthlyBudget || 0 });
});
router.put("/", async (req, res) => {
    const value = req.body?.monthlyBudget;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 10000000
        || Math.abs(value * 100 - Math.round(value * 100)) > 0.000001) {
        return res.status(400).json({ message: "Enter a budget between 0 and 10,000,000 with up to two decimal places." });
    }
    await Preferences.updateOne({ user: req.user._id }, { $set: { monthlyBudget: value } }, { upsert: true, runValidators: true });
    res.json({ monthlyBudget: value });
});
export default router;
