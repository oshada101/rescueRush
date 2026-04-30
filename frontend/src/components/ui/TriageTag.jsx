/**
 * TriageTag — colored triage level label.
 * Props:
 *   level: "RED" | "YELLOW" | "GREEN" | "BLACK"
 */

const LEVEL_CONFIG = {
    RED:    { bg: "rgba(255,59,59,0.15)",  color: "#FF3B3B", label: "RED" },
    YELLOW: { bg: "rgba(255,215,0,0.15)",  color: "#FFD700", label: "YELLOW" },
    GREEN:  { bg: "rgba(0,200,83,0.15)",   color: "#00C853", label: "GREEN" },
    BLACK:  { bg: "rgba(31,41,55,0.8)",    color: "#9CA3AF", label: "BLACK" },
};

const TriageTag = ({ level }) => {
    const cfg = LEVEL_CONFIG[level] || LEVEL_CONFIG.BLACK;

    return (
        <span
            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold tracking-wide"
            style={{ backgroundColor: cfg.bg, color: cfg.color }}
        >
            {cfg.label}
        </span>
    );
};

export default TriageTag;
