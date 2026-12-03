import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 100
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        maxlength: 254
    },
    passwordHash: {
        type: String,
        required: true,
        select: false
    }
}, {
    timestamps: true
});

// Keep the password hash out of JSON, even when explicitly selected.
userSchema.set("toJSON", {
    transform(document, result) {
        delete result.passwordHash;
        return result;
    }
});

const User = mongoose.model("User", userSchema, "users");

export default User;

