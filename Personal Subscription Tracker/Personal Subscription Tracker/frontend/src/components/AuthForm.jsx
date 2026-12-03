import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";
import Brand from "./Brand";

const emailSchema = z.string()
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address")
    .max(254);

const passwordSchema = z.string()
    .min(8, "Use at least 8 characters")
    .refine(
        (value) => new TextEncoder().encode(value).length <= 72,
        "Use a password of at most 72 bytes"
    );

const registerSchema = z.object({
    name: z.string().trim().min(3, "Use at least 3 characters").max(100),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password")
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"]
});

const loginSchema = z.object({
    email: emailSchema,
    password: z.string()
        .min(1, "Password is required")
        .refine((value) => !!value.trim(), "Password is required")
});

const AuthForm = ({ signup = false }) => {
    const auth = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting }
    } = useForm({
        resolver: zodResolver(signup ? registerSchema : loginSchema)
    });

    const onSubmit = async (data) => {
        setError("");

        try {
            if (signup) {
                await auth.register(data);

                navigate("/login", {
                    replace: true,
                    state: {
                        message: "Account created successfully. Sign in to open your workspace."
                    }
                });
            } else {
                await auth.login(data);
                navigate("/dashboard", { replace: true });
            }
        } catch (err) {
            setError(errorMessage(err));
        }
    };

    const fields = [
        {
            name: "email",
            label: "Email address",
            type: "email",
            placeholder: "you@example.com",
            autoComplete: "email"
        },
        {
            name: "password",
            label: "Password",
            type: showPassword ? "text" : "password",
            placeholder: signup ? "At least 8 characters" : "Enter your password",
            autoComplete: signup ? "new-password" : "current-password"
        }
    ];

    if (signup) {
        fields.unshift({
            name: "name",
            label: "Full name",
            type: "text",
            placeholder: "Alex Morgan",
            autoComplete: "name"
        });

        fields.push({
            name: "confirmPassword",
            label: "Confirm password",
            type: showPassword ? "text" : "password",
            placeholder: "Re-enter your password",
            autoComplete: "new-password"
        });
    }

    return (
        <div className="auth-form">
            <div className="mobile-brand">
                <Brand />
            </div>

            <span className="eyebrow">YOUR PERSONAL WORKSPACE</span>
            <h1>{signup ? "A smarter start." : "Welcome back."}</h1>
            <p>
                {signup
                    ? "Create an account and bring everything together."
                    : "Sign in to find a little more financial clarity."}
            </p>

            {!signup && location.state?.message && (
                <div className="notice success" role="status">
                    {location.state.message}
                </div>
            )}

            {error && (
                <div className="notice error" role="alert">
                    {error}
                </div>
            )}

            <form noValidate onSubmit={handleSubmit(onSubmit)}>
                {fields.map((field) => (
                    <div className="field" key={field.name}>
                        <label htmlFor={field.name}>{field.label}</label>
                        <input
                            id={field.name}
                            type={field.type}
                            placeholder={field.placeholder}
                            autoComplete={field.autoComplete}
                            {...register(field.name)}
                            aria-invalid={!!errors[field.name]}
                            aria-describedby={errors[field.name] ? field.name + "-error" : undefined}
                        />

                        {errors[field.name] && (
                            <p
                                className="field-error"
                                id={field.name + "-error"}
                                role="alert"
                            >
                                {errors[field.name].message}
                            </p>
                        )}
                    </div>
                ))}

                <label className="checkbox-label">
                    <input
                        type="checkbox"
                        checked={showPassword}
                        onChange={(event) => setShowPassword(event.target.checked)}
                    />
                    Show password
                </label>

                <button className="primary full" disabled={isSubmitting}>
                    {isSubmitting
                        ? "Please wait…"
                        : signup ? "Create account" : "Sign in"}
                </button>
            </form>

            <p className="auth-switch">
                {signup ? "Already have an account?" : "New here?"}{" "}
                <Link to={signup ? "/login" : "/register"}>
                    {signup ? "Sign in" : "Create an account"}
                </Link>
            </p>

            <div className="form-footnote">
                Simple, organized, and all in one place.
            </div>
        </div>
    );
};

export default AuthForm;

