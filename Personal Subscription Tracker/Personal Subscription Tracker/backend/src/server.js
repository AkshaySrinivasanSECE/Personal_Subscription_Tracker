import "./config/env.js";
import app from "./app.js";
import { connectDB } from "./config/db.js";

try {
    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32 || secret.startsWith("replace-with")) {
        throw new Error("Set JWT_SECRET to a random secret of at least 32 characters.");
    }

    await connectDB();

    const port = Number(process.env.PORT || 5000);
    const server = app.listen(port, () => {
        console.log(`Smart Subscription Tracker API: http://localhost:${port}`);
    });

    server.on("error", (error) => {
        console.error("Server could not listen:", error.message);
        process.exit(1);
    });
} catch (error) {
    console.error("Could not start the application:", error.message);
    process.exit(1);
}

