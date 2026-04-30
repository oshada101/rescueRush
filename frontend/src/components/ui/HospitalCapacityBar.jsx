/**
 * HospitalCapacityBar — visual capacity bar for beds or ICU slots.
 * Props:
 *   available: Number
 *   total: Number
 *   label: String
 */

function getCapacityColor(available, total) {
    if (!total || total === 0) return "#4B5563";
    const pct = available / total;
    if (pct > 0.5) return "#00C853";
    if (pct >= 0.2) return "#FFD700";
    return "#FF3B3B";
}

const HospitalCapacityBar = ({ available, total, label }) => {
    const safeTotal = total || 0;
    const safeAvail = Math.min(available || 0, safeTotal);
    const pct = safeTotal > 0 ? (safeAvail / safeTotal) * 100 : 0;
    const color = getCapacityColor(safeAvail, safeTotal);

    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
                <span className="text-xs" style={{ color: "#9CA3AF" }}>
                    {label}
                </span>
                <span className="text-xs font-semibold tabular-nums" style={{ color }}>
                    {safeAvail}/{safeTotal}
                </span>
            </div>
            <div
                className="h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: "#1F2937" }}
            >
                <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                />
            </div>
        </div>
    );
};

export default HospitalCapacityBar;
