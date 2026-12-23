
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

export default function StatCard({
    title,
    value,
    description,
    icon: Icon,
    trend,
    delay = 0,
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay }}
            whileHover={{ y: -5 }}
            className="glass-panel group relative overflow-hidden p-5 transition-all duration-300 hover:border-[var(--accent)] md:p-6"
        >
            {/* Decorative cyan glow */}
            <div
                className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-3xl transition-all duration-500 group-hover:scale-150"
                style={{ background: "var(--glow)" }}
            />

            {/* Top section */}
            <div className="relative flex items-center justify-between">
                <p
                    className="text-sm font-medium"
                    style={{ color: "var(--muted)" }}
                >
                    {title}
                </p>

                <div
                    className="flex h-10 w-10 items-center justify-center border transition-all duration-300 group-hover:scale-110"
                    style={{
                        borderColor: "var(--border)",
                        background: "var(--accent-soft)",
                        color: "var(--accent)",
                    }}
                >
                    <Icon size={19} />
                </div>
            </div>

            {/* Value and trend */}
            <div className="relative mt-7 flex items-end justify-between gap-2">
                <h3 className="text-3xl font-semibold tracking-tight md:text-4xl">
                    {value}
                </h3>

                {trend && (
                    <span
                        className="flex items-center gap-1 text-xs font-semibold"
                        style={{ color: "var(--accent)" }}
                    >
                        <ArrowUpRight size={14} />
                        {trend}
                    </span>
                )}
            </div>

            {/* Description */}
            <p
                className="relative mt-2 text-xs leading-relaxed"
                style={{ color: "var(--muted)" }}
            >
                {description}
            </p>

            {/* Bottom accent line */}
            <div
                className="absolute bottom-0 left-0 h-[2px] w-0 transition-all duration-500 group-hover:w-full"
                style={{ background: "var(--accent)" }}
            />
        </motion.div>
    );
}
