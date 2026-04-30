import { useEffect, useState } from "react";
import { useCommand } from "../../context/CommandContext";
import StatusBadge from "../ui/StatusBadge";

/** Color from design tokens for status — used for card accent */
const STATUS_COLOR = {
    active:  "#00C853",
    working: "#FF8C00",
    offline: "#4B5563",
    broken:  "#FF3B3B",
};

function getStatusColor(status) {
    return STATUS_COLOR[status] || "#4B5563";
}

/** Truncate VIN to last 8 chars for compact display */
function truncateVin(vin) {
    if (!vin) return "—";
    return vin.length > 8 ? "..." + vin.slice(-8) : vin;
}

/** Count inventory gaps */
function countInventoryGaps(inventory) {
    if (!Array.isArray(inventory)) return 0;
    return inventory.filter(
        (item) =>
            typeof item.quantity === "number" &&
            typeof item.minRequired === "number" &&
            item.quantity < item.minRequired
    ).length;
}

/** GPS freshness label: "GPS: 3s ago" or "GPS: unknown" */
function useGpsFreshness(lastSeen) {
    const [label, setLabel] = useState("");

    useEffect(() => {
        if (!lastSeen) {
            setLabel("GPS: unknown");
            return;
        }

        const compute = () => {
            const diffMs = Date.now() - new Date(lastSeen).getTime();
            const diffSec = Math.floor(diffMs / 1000);
            if (diffSec < 5) {
                setLabel("GPS: live");
            } else if (diffSec < 60) {
                setLabel(`GPS: ${diffSec}s ago`);
            } else if (diffSec < 3600) {
                setLabel(`GPS: ${Math.floor(diffSec / 60)}m ago`);
            } else {
                setLabel(`GPS: ${Math.floor(diffSec / 3600)}h ago`);
            }
        };

        compute();
        const id = setInterval(compute, 5000);
        return () => clearInterval(id);
    }, [lastSeen]);

    return label;
}

/** Single vehicle card */
function VehicleCard({ vehicle, hasCoverageGap, onClick }) {
    const gapCount = countInventoryGaps(vehicle.inventory || vehicle.inventoryGaps);
    const gpsFreshness = useGpsFreshness(vehicle.lastSeen);
    const statusColor = getStatusColor(vehicle.status);
    const isOffline = vehicle.status === "offline" || vehicle.status === "broken";

    return (
        <button
            onClick={onClick}
            className="w-full text-left transition-all duration-150 group focus:outline-none focus-visible:ring-2"
            style={{
                backgroundColor: isOffline ? "#0A0E1A" : "#0F1623",
                border: hasCoverageGap
                    ? "1px solid rgba(255,140,0,0.5)"
                    : `1px solid #1F2937`,
                opacity: isOffline ? 0.6 : 1,
                boxShadow: hasCoverageGap
                    ? "0 0 0 1px rgba(255,140,0,0.2)"
                    : "none",
                borderRadius: "4px",
            }}
        >
            {/* Coverage gap subtle header */}
            {hasCoverageGap && (
                <div
                    className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold"
                    style={{ borderRadius: "4px 4px 0 0" }}
                    style={{
                        backgroundColor: "rgba(255,140,0,0.1)",
                        color: "#FF8C00",
                    }}
                >
                    <span>◈</span> Coverage gap — reposition suggested
                </div>
            )}

            <div className="p-3">
                {/* Top row: status accent + VIN + status badge */}
                <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                        {/* Status indicator bar */}
                        <div
                            className="flex-shrink-0 w-1 h-8 rounded-full"
                            style={{ backgroundColor: statusColor }}
                        />
                        <div className="min-w-0">
                            <div
                                className="text-sm font-mono font-bold truncate"
                                style={{ color: isOffline ? "#6B7280" : "#F9FAFB" }}
                            >
                                {truncateVin(vehicle.vin || vehicle.VIN)}
                            </div>
                            <div
                                className="text-xs truncate"
                                style={{ color: "#4B5563" }}
                            >
                                {gpsFreshness}
                            </div>
                        </div>
                    </div>
                    <StatusBadge status={vehicle.status || "offline"} />
                </div>

                {/* Personnel row: driver + paramedic */}
                <div className="flex flex-col gap-1 mb-2">
                    {vehicle.driverName ? (
                        <div className="flex items-center gap-1.5 text-xs">
                            <span style={{ color: "#4B5563" }}>Driver</span>
                            <span
                                className="font-medium truncate"
                                style={{ color: "#9CA3AF" }}
                            >
                                {vehicle.driverName}
                            </span>
                        </div>
                    ) : (
                        <div className="text-xs" style={{ color: "#4B5563" }}>
                            No driver assigned
                        </div>
                    )}
                    {vehicle.paramedicName && (
                        <div className="flex items-center gap-1.5 text-xs">
                            <span style={{ color: "#4B5563" }}>Medic</span>
                            <span
                                className="font-medium truncate"
                                style={{ color: "#9CA3AF" }}
                            >
                                {vehicle.paramedicName}
                            </span>
                        </div>
                    )}
                </div>

                {/* Bottom row: inventory warning */}
                {gapCount > 0 && (
                    <div
                        className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold"
                        style={{
                            backgroundColor: "rgba(255,215,0,0.1)",
                            color: "#FFD700",
                            border: "1px solid rgba(255,215,0,0.2)",
                        }}
                    >
                        <span>⚠</span>
                        {gapCount} item{gapCount !== 1 ? "s" : ""} low
                    </div>
                )}
            </div>

            {/* Hover accent bottom line */}
            <div
                className="h-px opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ backgroundColor: statusColor }}
            />
        </button>
    );
}

/**
 * CommandFleetStatus — grid of vehicle cards.
 * Online vehicles first, offline/broken last.
 */
const CommandFleetStatus = () => {
    const { vehicles, coverageGapVehicles, setSelectedEntity } = useCommand();

    // Sort: online first, offline/broken last
    const sorted = [...vehicles].sort((a, b) => {
        const aOff = a.status === "offline" || a.status === "broken" ? 1 : 0;
        const bOff = b.status === "offline" || b.status === "broken" ? 1 : 0;
        return aOff - bOff;
    });

    const gapSet = new Set(coverageGapVehicles || []);

    // Count summary
    const activeCount = vehicles.filter(
        (v) => v.status === "active" || v.status === "working"
    ).length;
    const offlineCount = vehicles.filter(
        (v) => v.status === "offline" || v.status === "broken"
    ).length;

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
                        style={{ backgroundColor: "#00C853" }}
                    />
                    <h2
                        className="text-sm font-semibold uppercase tracking-wider"
                        style={{ color: "#F9FAFB" }}
                    >
                        Fleet Status
                    </h2>
                </div>

                {/* Fleet summary pills */}
                <div className="flex items-center gap-2">
                    <span
                        className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
                        style={{
                            backgroundColor: "rgba(0,200,83,0.12)",
                            color: "#00C853",
                        }}
                    >
                        {activeCount} on
                    </span>
                    {offlineCount > 0 && (
                        <span
                            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
                            style={{
                                backgroundColor: "rgba(75,85,99,0.2)",
                                color: "#6B7280",
                            }}
                        >
                            {offlineCount} off
                        </span>
                    )}
                </div>
            </div>

            {/* Scrollable vehicle grid */}
            <div className="flex-1 overflow-y-auto min-h-0 p-3">
                {sorted.length === 0 ? (
                    <div
                        className="flex flex-col items-center justify-center h-full gap-3 py-8"
                    >
                        <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                            style={{ backgroundColor: "#1F2937" }}
                        >
                            ☐
                        </div>
                        <p className="text-sm" style={{ color: "#4B5563" }}>
                            No vehicles registered
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2">
                        {sorted.map((v) => (
                            <VehicleCard
                                key={v._id}
                                vehicle={v}
                                hasCoverageGap={gapSet.has(v._id)}
                                onClick={() =>
                                    setSelectedEntity({ type: "vehicle", id: v._id })
                                }
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default CommandFleetStatus;
