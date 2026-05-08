import { useEffect, useState } from "react";
import { useCommand } from "../../context/CommandContext";
import StatusBadge from "../ui/StatusBadge";

/** Left-border color by emergency status */
const STATUS_LEFT_COLOR = {
    pending:     "#FF3B3B",
    dispatching: "#FF8C00",
    assigned:    "#FF8C00",
    active:      "#FF8C00",
    done:        "#1F2937",
    cancelled:   "#1F2937",
};

/** Map emergency type strings to a color + short icon label */
const ETYPE_CONFIG = {
    cardiac:    { color: "#FF3B3B", icon: "♥", label: "Cardiac" },
    trauma:     { color: "#FF8C00", icon: "⚡", label: "Trauma" },
    stroke:     { color: "#8B5CF6", icon: "⚠", label: "Stroke" },
    respiratory:{ color: "#3B82F6", icon: "◎", label: "Resp." },
    burns:      { color: "#FF8C00", icon: "▲", label: "Burns" },
    obstetric:  { color: "#EC4899", icon: "✦", label: "OB" },
    psychiatric:{ color: "#6366F1", icon: "◈", label: "Psych" },
    accident:   { color: "#FF8C00", icon: "⬡", label: "Accident" },
    default:    { color: "#9CA3AF", icon: "✚", label: "Emergency" },
};

function getEtypeConfig(type) {
    if (!type) return ETYPE_CONFIG.default;
    const key = type.toLowerCase();
    return ETYPE_CONFIG[key] || ETYPE_CONFIG.default;
}

/** Format seconds elapsed into human-readable "Xm ago" */
function useTimeSince(isoDate) {
    const [label, setLabel] = useState("");

    useEffect(() => {
        if (!isoDate) return;

        const compute = () => {
            const diffMs = Date.now() - new Date(isoDate).getTime();
            const diffSec = Math.floor(diffMs / 1000);
            if (diffSec < 60) {
                setLabel(`${diffSec}s ago`);
            } else if (diffSec < 3600) {
                setLabel(`${Math.floor(diffSec / 60)}m ago`);
            } else {
                setLabel(`${Math.floor(diffSec / 3600)}h ago`);
            }
        };

        compute();
        const id = setInterval(compute, 15000);
        return () => clearInterval(id);
    }, [isoDate]);

    return label;
}

/** Single emergency card */
function EmergencyCard({ emergency, hasAI, isMassCas, onClick }) {
    const etypeConfig = getEtypeConfig(emergency.emergencyType);
    const timeSince = useTimeSince(emergency.createdAt || emergency.timestamp);

    // Determine assigned vehicle label
    const assignedVehicle =
        emergency.assignedVehicles && emergency.assignedVehicles.length > 0
            ? `Veh. ${emergency.assignedVehicles.length}`
            : null;

    const leftColor = STATUS_LEFT_COLOR[emergency.status] || "#1F2937";

    return (
        <button
            onClick={onClick}
            className="w-full text-left transition-all duration-150 group focus:outline-none focus-visible:ring-2"
            style={{
                backgroundColor: "#0F1623",
                border: isMassCas
                    ? "1px solid rgba(255,59,59,0.6)"
                    : "1px solid #1F2937",
                borderLeft: `3px solid ${leftColor}`,
                borderRadius: "4px",
            }}
        >
            {/* Mass casualty banner */}
            {isMassCas && (
                <div
                    className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold tracking-widest uppercase"
                    style={{ backgroundColor: "rgba(255,59,59,0.2)", color: "#FF3B3B", borderRadius: "4px 4px 0 0" }}
                >
                    <span className="animate-pulse">◉</span> MASS CASUALTY
                </div>
            )}

            <div className="p-3">
                {/* Top row: icon + type + AI badge + time */}
                <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                        {/* Emergency type icon */}
                        <div
                            className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-base font-bold"
                            style={{
                                backgroundColor: `${etypeConfig.color}18`,
                                color: etypeConfig.color,
                                boxShadow: `0 0 0 1px ${etypeConfig.color}30`,
                            }}
                        >
                            {etypeConfig.icon}
                        </div>

                        {/* Type label */}
                        <div className="min-w-0">
                            <div
                                className="text-sm font-semibold truncate"
                                style={{ color: "#F9FAFB" }}
                            >
                                {emergency.emergencyType
                                    ? emergency.emergencyType.charAt(0).toUpperCase() +
                                      emergency.emergencyType.slice(1)
                                    : "Unknown"}
                            </div>
                            {emergency.callerName && (
                                <div className="text-xs truncate" style={{ color: "#4B5563" }}>
                                    {emergency.callerName}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right cluster: AI badge + time */}
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        {hasAI && (
                            <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold"
                                style={{
                                    backgroundColor: "rgba(139,92,246,0.2)",
                                    color: "#8B5CF6",
                                    border: "1px solid rgba(139,92,246,0.35)",
                                }}
                            >
                                ✦ AI
                            </span>
                        )}
                        {timeSince && (
                            <span className="text-xs" style={{ color: "#4B5563" }}>
                                {timeSince}
                            </span>
                        )}
                    </div>
                </div>

                {/* Bottom row: status + patient count + assigned vehicle */}
                <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={emergency.status || "pending"} />

                    <div className="flex items-center gap-2">
                        {emergency.patientCount != null && emergency.patientCount > 0 && (
                            <span
                                className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
                                style={{
                                    backgroundColor: "rgba(255,59,59,0.12)",
                                    color: "#FF3B3B",
                                }}
                            >
                                {emergency.patientCount}
                                <span style={{ color: "#9CA3AF" }}>pts</span>
                            </span>
                        )}
                        {assignedVehicle && (
                            <span className="text-xs" style={{ color: "#4B5563" }}>
                                {assignedVehicle}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Hover accent line */}
            <div
                className="h-px opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ backgroundColor: etypeConfig.color }}
            />
        </button>
    );
}

/**
 * CommandEmergencyList — scrollable active emergencies panel.
 * Displays oldest unresolved emergencies first (most urgent at top).
 */
const CommandEmergencyList = () => {
    const {
        emergencies,
        recommendations,
        massCasualtyAlert,
        setSelectedEntity,
    } = useCommand();

    // Filter to active (non-done, non-cancelled), sort oldest first
    const active = [...emergencies]
        .filter((e) => e.status !== "done" && e.status !== "cancelled")
        .sort((a, b) => {
            const ta = new Date(a.createdAt || a.timestamp || 0).getTime();
            const tb = new Date(b.createdAt || b.timestamp || 0).getTime();
            return ta - tb; // oldest first = most urgent at top
        });

    const massCasIds = new Set(massCasualtyAlert?.emergencies || []);
    const recEmergencyIds = new Set(recommendations.map((r) => r.emergencyId));

    return (
        <div
            className="flex flex-col h-full min-h-0"
            style={{ backgroundColor: "#111827" }}
        >
            {/* Panel header */}
            <div
                className="flex items-center justify-between px-4 py-3 flex-shrink-0"
                style={{ borderBottom: "1px solid #1F2937" }}
            >
                <div className="flex items-center gap-2">
                    <span
                        className="w-1.5 h-4 rounded-full"
                        style={{ backgroundColor: "#FF3B3B" }}
                    />
                    <h2 className="text-sm font-semibold uppercase tracking-wider" style={{ color: "#F9FAFB" }}>
                        Active Emergencies
                    </h2>
                </div>
                <span
                    className="flex items-center justify-center min-w-[22px] h-[22px] rounded-full text-xs font-bold tabular-nums px-1.5"
                    style={{
                        backgroundColor: active.length > 0 ? "rgba(255,59,59,0.2)" : "#1F2937",
                        color: active.length > 0 ? "#FF3B3B" : "#4B5563",
                    }}
                >
                    {active.length}
                </span>
            </div>

            {/* Scrollable list */}
            <div className="flex-1 overflow-y-auto min-h-0 p-3 flex flex-col gap-2">
                {active.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
                        <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                            style={{ backgroundColor: "#1F2937" }}
                        >
                            ✓
                        </div>
                        <p className="text-sm" style={{ color: "#4B5563" }}>
                            No active emergencies
                        </p>
                    </div>
                ) : (
                    active.map((e) => (
                        <EmergencyCard
                            key={e._id}
                            emergency={e}
                            hasAI={recEmergencyIds.has(e._id)}
                            isMassCas={massCasIds.has(e._id)}
                            onClick={() =>
                                setSelectedEntity({ type: "emergency", id: e._id })
                            }
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default CommandEmergencyList;
