import { useEffect, useState, useCallback } from "react";

const EMERGENCY_TYPE_COLORS = {
    "Heart Attack":    "#FF3B3B",
    "Cardiac Arrest":  "#FF3B3B",
    "Stroke":          "#FF8C00",
    "Trauma":          "#FF8C00",
    "Respiratory":     "#FFD700",
    "Road Accident":   "#FF8C00",
    "Burns":           "#FF8C00",
    "Drowning":        "#3B82F6",
    "Poisoning":       "#8B5CF6",
    "Minor Injury":    "#00C853",
    "unknown":         "#4B5563",
};

function typeColor(type) {
    return EMERGENCY_TYPE_COLORS[type] || "#3B82F6";
}

function fmtSeconds(sec) {
    if (sec == null) return "—";
    if (sec < 60) return `${sec}s`;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function BarChart({ data }) {
    if (!data || Object.keys(data).length === 0) {
        return (
            <div className="flex items-center justify-center py-6" style={{ color: "#4B5563" }}>
                <span className="text-xs">No data</span>
            </div>
        );
    }

    const entries = Object.entries(data).sort((a, b) => (b[1].avg ?? 0) - (a[1].avg ?? 0));
    const maxAvg = Math.max(...entries.map(([, s]) => s.avg ?? 0), 1);

    return (
        <svg
            width="100%"
            viewBox={`0 0 300 ${entries.length * 28 + 8}`}
            style={{ display: "block", overflow: "visible" }}
        >
            {entries.map(([type, stats], i) => {
                const y = i * 28 + 4;
                const barW = Math.max(2, Math.round(((stats.avg ?? 0) / maxAvg) * 200));
                const color = typeColor(type);
                const label = type.length > 16 ? type.slice(0, 15) + "…" : type;

                return (
                    <g key={type}>
                        {/* Type label */}
                        <text
                            x="0"
                            y={y + 10}
                            fontSize="9"
                            fill="#9CA3AF"
                            dominantBaseline="middle"
                        >
                            {label}
                        </text>
                        {/* Track */}
                        <rect
                            x="0"
                            y={y + 15}
                            width="200"
                            height="8"
                            rx="2"
                            fill="#1F2937"
                        />
                        {/* Bar */}
                        <rect
                            x="0"
                            y={y + 15}
                            width={barW}
                            height="8"
                            rx="2"
                            fill={color}
                            fillOpacity="0.8"
                        />
                        {/* Value */}
                        <text
                            x="206"
                            y={y + 20}
                            fontSize="9"
                            fill="#F9FAFB"
                            dominantBaseline="middle"
                        >
                            {fmtSeconds(stats.avg)}
                        </text>
                        {/* p90 tick */}
                        {stats.p90 != null && (
                            <rect
                                x={Math.min(Math.round((stats.p90 / maxAvg) * 200), 200)}
                                y={y + 13}
                                width="1"
                                height="12"
                                fill={color}
                                fillOpacity="0.5"
                            />
                        )}
                    </g>
                );
            })}
        </svg>
    );
}

function VehicleRow({ vehicleId, stats, rank, isFast }) {
    const vin = stats.vin || vehicleId.slice(-6);
    const accent = isFast ? "#00C853" : "#FF3B3B";
    return (
        <div
            className="flex items-center justify-between px-3 py-1.5 rounded"
            style={{ backgroundColor: "#0F1623", border: "1px solid #1F2937" }}
        >
            <div className="flex items-center gap-2 min-w-0">
                <span
                    className="w-4 h-4 flex items-center justify-center rounded-full text-xs font-bold flex-shrink-0"
                    style={{ backgroundColor: `${accent}22`, color: accent, fontSize: 9 }}
                >
                    {rank}
                </span>
                <span className="font-mono text-xs truncate" style={{ color: "#9CA3AF" }}>
                    {vin}
                </span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                <span className="text-xs font-semibold" style={{ color: "#F9FAFB" }}>
                    {fmtSeconds(stats.avg)}
                </span>
                <span className="text-xs" style={{ color: "#4B5563" }}>
                    n={stats.count}
                </span>
            </div>
        </div>
    );
}

const CommandAnalyticsPanel = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async () => {
        try {
            const token = localStorage.getItem("token");
            const res = await fetch("/api/command/analytics/response_times", {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            setData(json);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const id = setInterval(fetchData, 5 * 60 * 1000);
        return () => clearInterval(id);
    }, [fetchData]);

    const vehicleEntries = data?.byVehicle
        ? Object.entries(data.byVehicle).filter(([, s]) => s.avg != null && s.count > 0)
        : [];
    const sortedVehicles = [...vehicleEntries].sort((a, b) => (a[1].avg ?? 0) - (b[1].avg ?? 0));
    const top3Fast   = sortedVehicles.slice(0, 3);
    const top3Slow   = sortedVehicles.slice(-3).reverse();

    return (
        <div className="flex flex-col h-full min-h-0 overflow-y-auto" style={{ backgroundColor: "#111827" }}>
            {/* Overall metric */}
            <div
                className="flex items-center justify-between px-4 py-3 flex-shrink-0"
                style={{ borderBottom: "1px solid #1F2937" }}
            >
                <div>
                    <div className="text-xs uppercase tracking-wider mb-0.5" style={{ color: "#4B5563" }}>
                        Avg Pickup Time
                    </div>
                    {loading ? (
                        <div className="text-lg font-bold" style={{ color: "#4B5563" }}>—</div>
                    ) : error ? (
                        <div className="text-xs" style={{ color: "#FF3B3B" }}>Error</div>
                    ) : (
                        <div className="text-2xl font-bold tabular-nums" style={{ color: "#F9FAFB" }}>
                            {fmtSeconds(data?.overall?.avg)}
                        </div>
                    )}
                </div>
                {data?.overall && (
                    <div className="flex flex-col items-end gap-0.5">
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs" style={{ color: "#4B5563" }}>P50</span>
                            <span className="text-xs font-semibold tabular-nums" style={{ color: "#9CA3AF" }}>
                                {fmtSeconds(data.overall.p50)}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs" style={{ color: "#4B5563" }}>P90</span>
                            <span className="text-xs font-semibold tabular-nums" style={{ color: "#9CA3AF" }}>
                                {fmtSeconds(data.overall.p90)}
                            </span>
                        </div>
                        <div className="text-xs" style={{ color: "#4B5563" }}>
                            {data.overall.count} incident{data.overall.count !== 1 ? "s" : ""}
                        </div>
                    </div>
                )}
            </div>

            {loading && (
                <div className="flex items-center justify-center flex-1 py-8">
                    <span className="text-xs" style={{ color: "#4B5563" }}>Loading…</span>
                </div>
            )}

            {!loading && error && (
                <div className="flex items-center justify-center flex-1 py-8">
                    <span className="text-xs" style={{ color: "#FF3B3B" }}>{error}</span>
                </div>
            )}

            {!loading && !error && data && (
                <div className="flex-1 px-4 py-3 space-y-4 min-h-0">
                    {/* Bar chart by type */}
                    <div>
                        <div className="text-xs uppercase tracking-wider mb-2" style={{ color: "#4B5563" }}>
                            By Emergency Type
                        </div>
                        <BarChart data={data.byType} />
                        <div className="flex items-center gap-2 mt-1">
                            <div className="w-3 h-0.5" style={{ backgroundColor: "#4B5563", opacity: 0.5 }} />
                            <span className="text-xs" style={{ color: "#4B5563" }}>P90 marker</span>
                        </div>
                    </div>

                    {/* Vehicle performance */}
                    {sortedVehicles.length > 0 && (
                        <div>
                            <div className="text-xs uppercase tracking-wider mb-2" style={{ color: "#4B5563" }}>
                                Fastest Vehicles
                            </div>
                            <div className="flex flex-col gap-1">
                                {top3Fast.map(([id, stats], i) => (
                                    <VehicleRow key={id} vehicleId={id} stats={stats} rank={i + 1} isFast />
                                ))}
                            </div>
                        </div>
                    )}

                    {sortedVehicles.length > 3 && (
                        <div>
                            <div className="text-xs uppercase tracking-wider mb-2" style={{ color: "#4B5563" }}>
                                Slowest Vehicles
                            </div>
                            <div className="flex flex-col gap-1">
                                {top3Slow.map(([id, stats], i) => (
                                    <VehicleRow key={id} vehicleId={id} stats={stats} rank={i + 1} isFast={false} />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default CommandAnalyticsPanel;
