
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

export default function RevenueChart({ data, currency }) {
    return (
        <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
                <defs>
                    <linearGradient
                        id="revenueGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                    >
                        <stop
                            offset="0%"
                            stopColor="#06b6d4"
                            stopOpacity={0.32}
                        />
                        <stop
                            offset="100%"
                            stopColor="#06b6d4"
                            stopOpacity={0}
                        />
                    </linearGradient>
                </defs>

                <CartesianGrid
                    stroke="var(--border)"
                    strokeDasharray="3 5"
                    vertical={false}
                />

                <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{
                        fill: "var(--muted)",
                        fontSize: 12,
                    }}
                    dy={10}
                />

                <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{
                        fill: "var(--muted)",
                        fontSize: 11,
                    }}
                    tickFormatter={(value) =>
                        `₹${value >= 1000
                            ? `${(value / 1000).toFixed(1)}k`
                            : value}`
                    }
                    width={60}
                />

                <Tooltip
                    contentStyle={{
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        borderRadius: 0,
                        color: "var(--text)",
                    }}
                    itemStyle={{
                        color: "var(--accent)",
                    }}
                    labelStyle={{
                        color: "var(--muted)",
                    }}
                    formatter={(value) => [
                        currency(value),
                        "Revenue",
                    ]}
                />

                <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#06b6d4"
                    strokeWidth={3}
                    fill="url(#revenueGradient)"
                    activeDot={{
                        r: 5,
                        fill: "#67e8f9",
                        stroke: "#06b6d4",
                        strokeWidth: 2,
                    }}
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}
