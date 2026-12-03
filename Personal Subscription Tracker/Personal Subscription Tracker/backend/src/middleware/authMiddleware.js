import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api"
});

export const authMiddleware = async (req, res, next) => {
    const authorization = req.headers.authorization;
    const bearer = authorization?.startsWith("Bearer ")
        ? authorization.slice(7)
        : null;

    const cookie = req.headers.cookie
        ?.split(";")
        .map((value) => value.trim())
        .find((value) => value.startsWith("sst_session="))
        ?.slice(12);

    let payload;

    try {
        payload = jwt.verify(
            bearer || cookie || "",
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        if (!/^[a-f\d]{24}$/i.test(payload.userId || "")) {
            throw new Error("Invalid subject");
        }
    } catch {
        res.clearCookie("sst_session", cookieOptions());

        return res.status(401).json({
            message: "Your session has expired. Please sign in again."
        });
    }

    try {
        const user = await User.findById(payload.userId);

        if (!user) {
            res.clearCookie("sst_session", cookieOptions());

            return res.status(401).json({
                message: "Please sign in again."
            });
        }

        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
};

