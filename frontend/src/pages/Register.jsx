
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
    ArrowRight,
    Eye,
    EyeOff,
    User,
    Mail,
    Lock,
    Loader2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import toast from "../utils/toast.js";

function Register() {
    const navigate = useNavigate();
    const { register } = useAuth();

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (form.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        try {
            setLoading(true);

            await register({
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password,
            });

            toast.success(
                "Account created successfully!",
                "Welcome to FreelanceFlow."
            );

            navigate("/dashboard", { replace: true });
        } catch (err) {
            const message =
                err.response?.data?.message ||
                err.response?.data?.errors?.[0]?.msg ||
                "Registration failed. Please try again.";

            setError(message);
            toast.error("Registration failed", message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--bg)] p-5 text-[var(--text)]">

            {/* Background */}
            <div className="pointer-events-none absolute inset-0 grid-background opacity-40" />

            <div
                className="pointer-events-none absolute -right-24 -top-28 h-96 w-96 rounded-full opacity-20 blur-[130px]"
                style={{ background: "var(--accent)" }}
            />

            <motion.div
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="relative w-full max-w-md"
            >
                {/* Brand */}
                <Link
                    to="/login"
                    className="mb-8 flex items-center justify-center gap-3"
                >
                    <img
                        src="/favicon-source.png"
                        alt="FreelanceFlow"
                        className="h-12 w-12 rounded-xl object-contain"
                    />

                    <span className="text-2xl font-bold tracking-tight">
                        Freelance
                        <span style={{ color: "var(--brand)" }}>
                            Flow
                        </span>
                    </span>
                </Link>

                {/* Register Card */}
                <div className="glass-panel border border-[var(--border)] p-7 sm:p-9">

                    <p
                        className="mb-3 text-xs font-semibold uppercase tracking-[0.2em]"
                        style={{ color: "var(--accent)" }}
                    >
                        Get Started
                    </p>

                    <h1 className="mb-2 text-3xl font-bold">
                        Create your account
                    </h1>

                    <p className="mb-7 text-sm text-[var(--muted)]">
                        Start managing your freelance business smarter.
                    </p>

                    {/* Error */}
                    {error && (
                        <div className="mb-5 border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">

                        {/* Full Name */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Full Name
                            </label>

                            <div className="relative">
                                <User
                                    size={18}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                                />

                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="Your full name"
                                    autoComplete="name"
                                    required
                                    className="w-full border border-[var(--border)] bg-[var(--surface-2)] py-3 pl-11 pr-4 text-sm outline-none focus:border-[var(--accent)]"
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Email Address
                            </label>

                            <div className="relative">
                                <Mail
                                    size={18}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                                />

                                <input
                                    type="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    required
                                    className="w-full border border-[var(--border)] bg-[var(--surface-2)] py-3 pl-11 pr-4 text-sm outline-none focus:border-[var(--accent)]"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Password
                            </label>

                            <div className="relative">
                                <Lock
                                    size={18}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                                />

                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    placeholder="Minimum 8 characters"
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                    className="w-full border border-[var(--border)] bg-[var(--surface-2)] py-3 pl-11 pr-12 text-sm outline-none focus:border-[var(--accent)]"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex w-full items-center justify-center gap-2 py-3.5 text-sm font-semibold transition-opacity disabled:opacity-60"
                            style={{
                                background: "var(--accent)",
                                color: "var(--accent-foreground)",
                            }}
                        >
                            {loading ? (
                                <Loader2 size={18} className="animate-spin" />
                            ) : (
                                "Create Account"
                            )}

                            {!loading && <ArrowRight size={18} />}
                        </button>
                    </form>

                    {/* Login Link */}
                    <p className="mt-7 text-center text-sm text-[var(--muted)]">
                        Already have an account?{" "}
                        <Link
                            to="/login"
                            className="font-semibold"
                            style={{ color: "var(--accent)" }}
                        >
                            Sign In
                        </Link>
                    </p>
                </div>
            </motion.div>
        </div>
    );
}

export default Register;
