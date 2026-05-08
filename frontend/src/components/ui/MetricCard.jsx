/**
 * MetricCard — compact stat tile.
 * Props:
 *   label: String
 *   value: Number | String
 *   trend?: "up" | "down" | null
 *   unit?: String
 */

const MetricCard = ({ label, value, trend, unit }) => {
    const trendColor = trend === "up" ? "#00C853" : trend === "down" ? "#FF3B3B" : "#9CA3AF";
    const trendArrow = trend === "up" ? "↑" : trend === "down" ? "↓" : null;

    return (
        <div
            className="flex flex-col gap-1 rounded-xl p-4"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
        >
            <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "#4B5563" }}>
                {label}
            </span>
            <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold tabular-nums" style={{ color: "#F9FAFB" }}>
                    {value ?? "—"}
                </span>
                {unit && (
                    <span className="text-xs" style={{ color: "#9CA3AF" }}>
                        {unit}
                    </span>
                )}
                {trendArrow && (
                    <span className="text-sm font-bold ml-1" style={{ color: trendColor }}>
                        {trendArrow}
                    </span>
                )}
            </div>
        </div>
    );
};

export default MetricCard;
