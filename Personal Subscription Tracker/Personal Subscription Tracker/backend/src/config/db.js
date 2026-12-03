import mongoose from "mongoose";

export const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is required. Copy .env.example to .env.");
    }

    await mongoose.connect(process.env.MONGO_URI, {
        dbName: "SmartSubscriptionTracker",
        serverSelectionTimeoutMS: 5000
    });

    console.log("MongoDB connected: SmartSubscriptionTracker");
};

