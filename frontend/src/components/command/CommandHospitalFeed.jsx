import { useEffect, useRef, useState } from "react";
import { useCommand } from "../../context/CommandContext";
import HospitalCapacityBar from "../ui/HospitalCapacityBar";

/**
 * Determine color class based on available / total ratio.
 * Returns a design-token color string.
 */
function capacityColor(available, total) {
    if (!total || total === 0) return "#4B5563";
    const pct = available / total;
    if (pct > 0.5) return "#00C853";
    if (pct >= 0.2) return "#FFD700";
    return "#FF3B3B";
}

/**
 * Return "Updated Xm ago" label. Reactively re-computes every 30 s.
 */
function useUpdatedAgo(updatedAt) {
    const [label, setLabel] = useState("");

    useEffect(() => {
        if (!updatedAt) {
            setLabel("");
            return;
        }
        const compute = () => {
            const diffMs = Date.now() - new Date(updatedAt).getTime();
            const diffMin = Math.floor(diffMs / 60000);
            if (diffMin < 1) setLabel("Updated just now");
            else if (diffMin < 60) setLabel(`Updated ${diffMin}m ago`);
            else setLabel(`Updated ${Math.floor(diffMin / 60)}h ago`);
        };
        compute();
        const id = setInterval(compute, 30000);
        return () => clearInterval(id);
    }, [updatedAt]);

    return label;
}

/** Single hospital card in the horizontal strip */
function HospitalCard({ hospital, onClick }) {
    const bedColor = capacityColor(hospital.availableBeds, hospital.totalBeds);
    const icuColor = capacityColor(hospital.availableICU, hospital.totalICU);
    const updatedLabel = useUpdatedAgo(hospital._updatedAt || hospital.updatedAt);

    // Dominant color — worst of beds/ICU drives the card accent
    const dominantColor =
        bedColor === "#FF3B3B" || icuColor === "#FF3B3B"
            ? "#FF3B3B"
            : bedColor === "#FFD700" || icuColor === "#FFD700"
            ? "#FFD700"
            : "#00C853";

    return (
        <button
            onClick={onClick}
            className="flex-shrink-0 w-56 text-left transition-all duration-150 group focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            style={{
                backgroundColor: "#0F1623",
                border: `1px solid #1F2937`,
                boxShadow: `inset 0 0 0 1px transparent`,
                borderRadius: "4px",
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = `${dominantColor}40`;
                e.currentTarget.style.boxShadow = `0 0 0 1px ${dominantColor}18`;
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "#1F2937";
                e.currentTarget.style.boxShadow = "none";
            }}
        >
            {/* Top accent bar — color reflects capacity status */}
            <div
                className="h-0.5 transition-all duration-500"
                style={{ backgroundColor: dominantColor, borderRadius: "4px 4px 0 0" }}
            />

            <div className="p-3 flex flex-col gap-2.5">
                {/* Hospital name + city */}
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <div
                            className="text-sm font-semibold leading-tight truncate"
                            style={{ color: "#F9FAFB" }}
                        >
                            {hospital.name || "Unnamed Hospital"}
                        </div>
                        <div className="text-xs truncate mt-0.5" style={{ color: "#4B5563" }}>
                            {hospital.city || ""}
                        </div>
                    </div>

                    {/* Emergency unit badge */}
                    {hospital.Emergency_Unit && (
                        <span
                            className="flex-shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold"
                            style={{
                                backgroundColor: "rgba(255,59,59,0.15)",
                                color: "#FF3B3B",
                                border: "1px solid rgba(255,59,59,0.3)",
                                fontSize: "10px",
                            }}
                        >
                            ER
                        </span>
                    )}
                </div>

                {/* Capacity bars */}
                <div className="flex flex-col gap-1.5">
                    <HospitalCapacityBar
                        available={hospital.availableBeds}
                        total={hospital.totalBeds}
                        label="Beds"
                    />
                    <HospitalCapacityBar
                        available={hospital.availableICU}
                        total={hospital.totalICU}
                        label="ICU"
                    />
                </div>

                {/* Footer: incoming patients + updated */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                    {hospital.incomingPatients > 0 ? (
                        <span
                            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
                            style={{
                                backgroundColor: "rgba(255,140,0,0.12)",
                                color: "#FF8C00",
                            }}
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                            {hospital.incomingPatients} incoming
                        </span>
                    ) : (
                        <span
                            className="text-xs px-2 py-0.5 rounded-full"
                            style={{
                                backgroundColor: "#1F2937",
                                color: "#4B5563",
                            }}
                        >
                            No queue
                        </span>
                    )}

                    {updatedLabel && (
                        <span className="text-xs" style={{ color: "#4B5563", fontSize: "10px" }}>
                            {updatedLabel}
                        </span>
                    )}
                </div>
            </div>
        </button>
    );
}

/**
 * CommandHospitalFeed — horizontal scrollable strip of hospital capacity cards.
 * Sits at the bottom of the command dashboard.
 * Real-time updates come via cmd_hospital_update events handled in CommandContext.
 */
const CommandHospitalFeed = () => {
    const { hospitals, setSelectedEntity } = useCommand();
    const stripRef = useRef(null);

    // Compute overall critical count for header badge
    const criticalCount = hospitals.filter((h) => {
        const bedCrit =
            h.totalBeds > 0 && h.availableBeds / h.totalBeds < 0.2;
        const icuCrit =
            h.totalICU > 0 && h.availableICU / h.totalICU < 0.2;
        return bedCrit || icuCrit;
    }).length;

    return (
        <div
            className="flex flex-col flex-shrink-0"
            style={{
                backgroundColor: "#111827",
                borderTop: "1px solid #1F2937",
                height: "160px",
            }}
        >
            {/* Strip header */}
            <div
                className="flex items-center justify-between px-4 py-2 flex-shrink-0"
                style={{ borderBottom: "1px solid #1F2937" }}
            >
                <div className="flex items-center gap-2">
                    <span
                        className="w-1.5 h-4 rounded-full"
                        style={{ backgroundColor: "#3B82F6" }}
                    />
                    <h2
                        className="text-xs font-semibold uppercase tracking-wider"
                        style={{ color: "#F9FAFB" }}
                    >
                        Hospital Capacity
                    </h2>
                </div>

                <div className="flex items-center gap-2">
                    {criticalCount > 0 && (
                        <span
                            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold"
                            style={{
                                backgroundColor: "rgba(255,59,59,0.15)",
                                color: "#FF3B3B",
                                border: "1px solid rgba(255,59,59,0.25)",
                            }}
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                            {criticalCount} critical
                        </span>
                    )}
                    <span className="text-xs" style={{ color: "#4B5563" }}>
                        {hospitals.length} hospitals
                    </span>
                </div>
            </div>

            {/* Horizontal scrollable strip */}
            <div
                ref={stripRef}
                className="flex-1 overflow-x-auto overflow-y-hidden"
                style={{ scrollbarWidth: "thin", scrollbarColor: "#1F2937 transparent" }}
            >
                {hospitals.length === 0 ? (
                    <div
                        className="flex items-center justify-center h-full px-4 gap-2"
                        style={{ color: "#4B5563" }}
                    >
                        <span className="text-sm">No hospital data available</span>
                    </div>
                ) : (
                    <div className="flex gap-3 px-4 py-2 h-full items-center">
                        {hospitals.map((h) => (
                            <HospitalCard
                                key={h._id}
                                hospital={h}
                                onClick={() =>
                                    setSelectedEntity({ type: "hospital", id: h._id })
                                }
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default CommandHospitalFeed;
