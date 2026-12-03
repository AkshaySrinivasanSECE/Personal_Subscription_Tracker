import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRouter from "./routes/auth.js";
import subscriptionsRouter from "./routes/subscriptions.js";
import preferencesRouter from "./routes/preferences.js";

const app = express();
const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

app.disable("x-powered-by");

app.use(cors({
    origin: clientUrl,
    credentials: true
}));

app.use(express.json({ limit: "16kb" }));

app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");

    const isReadRequest = ["GET", "HEAD", "OPTIONS"].includes(req.method);
    const origin = req.headers.origin;

    if (!isReadRequest && origin && origin !== clientUrl) {
        return res.status(403).json({
            message: "Request origin is not allowed."
        });
    }

    next();
});

app.get("/api/health", (req, res) => {
    const isConnected = mongoose.connection.readyState === 1;

    res.status(isConnected ? 200 : 503).json({
        application: "Smart Subscription Tracker",
        status: isConnected ? "running" : "database unavailable"
    });
});

app.use("/api/auth", authRouter);
app.use("/api/subscriptions", subscriptionsRouter);
app.use("/api/preferences", preferencesRouter);

app.use((req, res) => {
    res.status(404).json({
        message: "Endpoint not found."
    });
});

app.use((error, req, res, next) => {
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "Invalid JSON request."
        });
    }

    if (error.type === "entity.too.large") {
        return res.status(413).json({
            message: "Request is too large."
        });
    }

    console.error(error.name, error.message);

    res.status(500).json({
        message: "Something went wrong. Please try again."
    });
});

export default app;

