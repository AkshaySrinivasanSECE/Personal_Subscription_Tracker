import { Router } from "express";
import { randomUUID } from "node:crypto";
import multer from "multer";
import Subscription from "../models/Subscription.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { deleteImage, isCloudinaryConfigured, uploadImage } from "../config/cloudinary.js";
const router = Router();
router.use(authMiddleware);
const logoUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, callback) => {
        callback(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype));
    }
});
const receiveLogo = (req, res, next) => {
    logoUpload.single("logo")(req, res, (error) => {
        if (!error) return next();
        if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({ message: "Logo images must be 5 MB or smaller." });
        }
        if (error instanceof multer.MulterError) {
            return res.status(400).json({ message: "Upload one logo image at a time." });
        }
        next(error);
    });
};
const validDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value && value >= "2000-01-01" && value <= "2100-12-31";
const validate = (body) => {
    if (!body || typeof body !== "object") return null;
    const { name, amount, category, cycle, renewalDate, status, notes = "", trialEndsOn = "", reminderDays = 3, remindersEnabled = true } = body;
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100
        || typeof amount !== "number" || !Number.isFinite(amount) || amount < 0 || amount > 10000000
        || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001
        || !["Entertainment", "Productivity", "Utilities", "Health", "Education", "Other"].includes(category)
        || !["monthly", "yearly"].includes(cycle) || !["active", "paused", "cancelled"].includes(status)
        || !validDate(renewalDate) || (trialEndsOn !== "" && (!validDate(trialEndsOn) || trialEndsOn !== renewalDate))
        || !Number.isInteger(reminderDays) || reminderDays < 0 || reminderDays > 30 || typeof remindersEnabled !== "boolean"
        || typeof notes !== "string" || notes.length > 1000) return null;
    return { name: name.trim(), amount, category, cycle, renewalDate, status, notes: notes.trim(), trialEndsOn, reminderDays, remindersEnabled };
};
const invalid = (res) => res.status(400).json({ message: "Check your service details. Use a valid billing date, an amount with up to two decimals and a reminder period of 0–30 days. A trial must end on its first billing date." });
router.get("/", async (req, res) => res.json({ subscriptions: await Subscription.find({ user: req.user._id }).sort({ createdAt: -1 }) }));
router.post("/", async (req, res) => {
    const values = validate(req.body);
    if (!values) return invalid(res);
    const subscription = await Subscription.create({ ...values, user: req.user._id, priceHistory: [{ amount: values.amount, cycle: values.cycle }] });
    res.status(201).json({ subscription });
});
router.param("id", (req, res, next, id) => {
    if (!/^[a-f\d]{24}$/i.test(id)) return res.status(404).json({ message: "Subscription not found." });
    next();
});
router.post("/:id/logo", receiveLogo, async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: "Choose a PNG, JPEG or WebP logo image." });
    }
    if (!isCloudinaryConfigured()) {
        return res.status(503).json({ message: "Cloudinary is not configured on the server." });
    }
    const subscription = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!subscription) return res.status(404).json({ message: "Subscription not found." });

    let uploaded;
    try {
        uploaded = await uploadImage(req.file.buffer, {
            folder: "subscription-logos",
            public_id: `${req.user._id}-${subscription._id}-${randomUUID()}`
        });
        const previousPublicId = subscription.logoPublicId;
        subscription.logoUrl = uploaded.secure_url;
        subscription.logoPublicId = uploaded.public_id;
        await subscription.save();

        if (previousPublicId) {
            try {
                await deleteImage(previousPublicId);
            } catch (error) {
                console.error("Could not remove the previous Cloudinary logo:", error.message);
            }
        }
        return res.json({ subscription });
    } catch (error) {
        if (uploaded?.public_id) {
            try {
                await deleteImage(uploaded.public_id);
            } catch (cleanupError) {
                console.error("Could not clean up an unused Cloudinary logo:", cleanupError.message);
            }
        }
        console.error("Cloudinary logo upload failed:", error.message);
        return res.status(502).json({ message: "Could not upload the service logo. Please try again." });
    }
});
router.delete("/:id/logo", async (req, res) => {
    const subscription = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!subscription) return res.status(404).json({ message: "Subscription not found." });
    if (!subscription.logoPublicId) return res.sendStatus(204);
    if (!isCloudinaryConfigured()) {
        return res.status(503).json({ message: "Cloudinary is not configured on the server." });
    }

    try {
        await deleteImage(subscription.logoPublicId);
        subscription.logoUrl = "";
        subscription.logoPublicId = "";
        await subscription.save();
        return res.sendStatus(204);
    } catch (error) {
        console.error("Cloudinary logo deletion failed:", error.message);
        return res.status(502).json({ message: "Could not remove the service logo. Please try again." });
    }
});
router.put("/:id", async (req, res) => {
    const values = validate(req.body);
    if (!values) return invalid(res);
    const subscription = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!subscription) return res.status(404).json({ message: "Subscription not found." });
    if (!subscription.priceHistory.length) subscription.priceHistory.push({ amount: subscription.amount, cycle: subscription.cycle, recordedAt: subscription.createdAt });
    if (subscription.amount !== values.amount || subscription.cycle !== values.cycle) subscription.priceHistory.push({ amount: values.amount, cycle: values.cycle });
    subscription.set(values);
    try { await subscription.save(); }
    catch (error) {
        if (error.name === "VersionError") return res.status(409).json({ message: "This subscription changed in another window. Close the editor, refresh and try again." });
        throw error;
    }
    res.json({ subscription });
});
router.delete("/:id", async (req, res) => {
    const subscription = await Subscription.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!subscription) return res.status(404).json({ message: "Subscription not found." });
    res.sendStatus(204);
});
export default router;
