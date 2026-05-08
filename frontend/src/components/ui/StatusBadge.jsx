/**
 * StatusBadge — colored pill showing entity status.
 * Props:
 *   status: "active"|"working"|"offline"|"broken"|"pending"|"assigned"|"picked"|"onway"|"done"
 */

const STATUS_CONFIG = {
    active:   { label: "Active",    bg: "rgba(0,200,83,0.15)",   color: "#00C853", dot: "#00C853" },
    working:  { label: "Working",   bg: "rgba(255,140,0,0.15)",  color: "#FF8C00", dot: "#FF8C00" },
    offline:  { label: "Offline",   bg: "rgba(75,85,99,0.3)",    color: "#9CA3AF", dot: "#4B5563" },
    broken:   { label: "Broken",    bg: "rgba(255,59,59,0.15)",  color: "#FF3B3B", dot: "#FF3B3B" },
    pending:  { label: "Pending",   bg: "rgba(59,130,246,0.15)", color: "#3B82F6", dot: "#3B82F6" },
    assigned: { label: "Assigned",  bg: "rgba(139,92,246,0.15)", color: "#8B5CF6", dot: "#8B5CF6" },
    picked:   { label: "Picked Up", bg: "rgba(255,215,0,0.15)",  color: "#FFD700", dot: "#FFD700" },
    onway:    { label: "On Way",    bg: "rgba(255,140,0,0.15)",  color: "#FF8C00", dot: "#FF8C00" },
    done:     { label: "Done",      bg: "rgba(75,85,99,0.2)",    color: "#6B7280", dot: "#4B5563" },
    dispatching: { label: "Dispatching", bg: "rgba(139,92,246,0.15)", color: "#8B5CF6", dot: "#8B5CF6" },
    cancelled: { label: "Cancelled", bg: "rgba(255,59,59,0.1)", color: "#6B7280", dot: "#4B5563" },
};

const StatusBadge = ({ status }) => {
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.offline;

    return (
        <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold"
            style={{ backgroundColor: cfg.bg, color: cfg.color }}
        >
            <span
                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: cfg.dot }}
            />
            {cfg.label}
        </span>
    );
};

export default StatusBadge;
