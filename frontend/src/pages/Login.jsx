
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import {
    ArrowRight,
    Eye,
    EyeOff,
    Mail,
    Lock,
    Loader2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import toast from "../utils/toast.js";

function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!formData.email.trim() || !formData.password) {
            setError("Please enter your email and password.");
            return;
        }

        try {
            setLoading(true);

            await login({
                email: formData.email.trim(),
                password: formData.password,
            });

            toast.success(
                "Welcome back!",
                "You have successfully signed in to FreelanceFlow."
            );

            const destination =
                location.state?.from?.pathname || "/dashboard";

            navigate(destination, { replace: true });
        } catch (err) {
            const message =
                err.response?.data?.message ||
                err.response?.data?.errors?.[0]?.msg ||
                "Unable to log in. Please check your credentials.";

            setError(message);
            toast.error("Login failed", message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--bg)] p-5 text-[var(--text)]">
            {/* Background */}
            <div className="pointer-events-none absolute inset-0 grid-background opacity-40" />

            <div
                className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full blur-[130px] opacity-20"
                style={{ background: "var(--accent)" }}
            />

            <motion.div
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="relative w-full max-w-md"
            >
                {/* Brand */}
                <Link
                    to="/"
                    className="mb-9 flex items-center justify-center gap-3"
                >
                    <img
                        src="/favicon-source.png"
                        alt="FreelanceFlow"
                        className="h-12 w-12 rounded-xl object-contain"
                    />

                    <span className="text-2xl font-bold tracking-tight">
                        Freelance
                        <span style={{ color: "var(--accent)" }}>
                            Flow
                        </span>
                    </span>
                </Link>

                {/* Login Card */}
                <div className="glass-panel border border-[var(--border)] p-7 shadow-2xl sm:p-9">
                    <div className="mb-8">
                        <p
                            className="mb-3 text-xs font-semibold uppercase tracking-[0.2em]"
                            style={{ color: "var(--accent)" }}
                        >
                            Welcome Back
                        </p>

                        <h1 className="mb-2 text-3xl font-bold">
                            Sign in to your account
                        </h1>

                        <p className="text-sm text-[var(--muted)]">
                            Manage your freelance business from one workspace.
                        </p>
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="mb-5 border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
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
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    className="w-full border border-[var(--border)] bg-[var(--surface-2)] py-3 pl-11 pr-4 text-sm outline-none transition-colors focus:border-[var(--accent)]"
                                    required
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
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    className="w-full border border-[var(--border)] bg-[var(--surface-2)] py-3 pl-11 pr-12 text-sm outline-none transition-colors focus:border-[var(--accent)]"
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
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
                            className="flex w-full items-center justify-center gap-2 py-3.5 text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-60"
                            style={{
                                background: "var(--accent)",
                                color: "var(--accent-foreground)",
                                boxShadow: "0 0 25px var(--glow)",
                            }}
                        >
                            {loading ? (
                                <>
                                    <Loader2 size={18} className="animate-spin" />
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    Sign In
                                    <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Register Link */}
                    <div className="mt-7 text-center text-sm text-[var(--muted)]">
                        Don't have an account?{" "}
                        <Link
                            to="/register"
                            className="font-semibold hover:underline"
                            style={{ color: "var(--accent)" }}
                        >
                            Create account
                        </Link>
                    </div>
                </div>

                {/* Footer */}
                <p className="mt-7 text-center text-xs text-[var(--muted)]">
                    © {new Date().getFullYear()} FreelanceFlow. All rights reserved.
                </p>
            </motion.div>
        </div>
    );
}

export default Login;
