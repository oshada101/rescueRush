/**
 * TimelineEvent — single row in an emergency timeline.
 * Props:
 *   event: String (e.g. "vehicle_dispatched")
 *   actor?: String
 *   actorRole?: String
 *   note?: String
 *   timestamp: Date | String
 */

const EVENT_CONFIG = {
    emergency_created:   { icon: "◉", color: "#FF3B3B", label: "Emergency Created" },
    vehicle_dispatched:  { icon: "→", color: "#3B82F6", label: "Vehicle Dispatched" },
    vehicle_accepted:    { icon: "✓", color: "#00C853", label: "Vehicle Accepted" },
    vehicle_rejected:    { icon: "✗", color: "#FF3B3B", label: "Vehicle Rejected" },
    patient_picked:      { icon: "▲", color: "#FFD700", label: "Patient Picked Up" },
    hospital_assigned:   { icon: "H", color: "#8B5CF6", label: "Hospital Assigned" },
    patient_delivered:   { icon: "✦", color: "#00C853", label: "Patient Delivered" },
    emergency_done:      { icon: "■", color: "#4B5563", label: "Emergency Done" },
    emergency_cancelled: { icon: "✗", color: "#4B5563", label: "Cancelled" },
    manual_override:     { icon: "⚙", color: "#FF8C00", label: "Manual Override" },
};

function formatTimestamp(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

const TimelineEvent = ({ event, actor, actorRole, note, timestamp }) => {
    const cfg = EVENT_CONFIG[event] || { icon: "•", color: "#9CA3AF", label: event };

    return (
        <div className="flex gap-3 group">
            {/* Icon + connector line */}
            <div className="flex flex-col items-center flex-shrink-0">
                <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                    style={{
                        backgroundColor: `${cfg.color}18`,
                        color: cfg.color,
                        border: `1px solid ${cfg.color}40`,
                    }}
                >
                    {cfg.icon}
                </div>
                <div
                    className="w-px flex-1 mt-1"
                    style={{ backgroundColor: "#1F2937", minHeight: "8px" }}
                />
            </div>

            {/* Content */}
            <div className="flex-1 pb-3 min-w-0">
                <div className="flex items-start justify-between gap-2">
                    <span
                        className="text-xs font-semibold"
                        style={{ color: "#F9FAFB" }}
                    >
                        {cfg.label}
                    </span>
                    <span
                        className="text-xs flex-shrink-0 tabular-nums"
                        style={{ color: "#4B5563" }}
                    >
                        {formatTimestamp(timestamp)}
                    </span>
                </div>
                {(actor || actorRole) && (
                    <div className="mt-0.5 flex items-center gap-1.5">
                        {actorRole && (
                            <span
                                className="text-xs px-1.5 py-0.5 rounded"
                                style={{
                                    backgroundColor: "#1F2937",
                                    color: "#9CA3AF",
                                    fontSize: "10px",
                                }}
                            >
                                {actorRole}
                            </span>
                        )}
                        {actor && (
                            <span className="text-xs" style={{ color: "#6B7280" }}>
                                {actor}
                            </span>
                        )}
                    </div>
                )}
                {note && (
                    <p
                        className="text-xs mt-1 leading-relaxed"
                        style={{ color: "#6B7280" }}
                    >
                        {note}
                    </p>
                )}
            </div>
        </div>
    );
};

export default TimelineEvent;
