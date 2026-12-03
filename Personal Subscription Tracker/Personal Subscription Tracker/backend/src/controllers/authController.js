import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { cookieOptions } from "../middleware/authMiddleware.js";

const safeUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt
});

const validEmail = (email) => {
    return typeof email === "string"
        && email.length <= 254
        && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

export const registerUser = async (req, res, next) => {
    const { name, email, password } = req.body || {};

    const validName = typeof name === "string"
        && name.trim().length >= 3
        && name.trim().length <= 100;

    const validPassword = typeof password === "string"
        && password.length >= 8
        && Buffer.byteLength(password) <= 72;

    if (!validName || !validEmail(email) || !validPassword) {
        return res.status(400).json({
            message: "Use a name of 3–100 characters, a valid email, and a password of at least 8 characters (maximum 72 bytes)."
        });
    }

    try {
        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.exists({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash
        });

        res.status(201).json({
            message: "Account created. You can now sign in.",
            user: safeUser(user)
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        next(error);
    }
};

export const loginUser = async (req, res, next) => {
    const { email, password } = req.body || {};

    const validPassword = typeof password === "string"
        && password.trim().length > 0
        && Buffer.byteLength(password) <= 72;

    if (!validEmail(email) || !validPassword) {
        return res.status(400).json({
            message: "Enter a valid email and password."
        });
    }

    try {
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+passwordHash");

        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            { userId: user._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: "1d", algorithm: "HS256" }
        );

        res.cookie("sst_session", token, {
            ...cookieOptions(),
            maxAge: 86400000
        });

        res.json({
            user: safeUser(user)
        });
    } catch (error) {
        next(error);
    }
};

export const getCurrentUser = (req, res) => {
    res.json({
        user: safeUser(req.user)
    });
};

export const logoutUser = (req, res) => {
    res.clearCookie("sst_session", cookieOptions());

    res.json({
        message: "Signed out successfully."
    });
};

