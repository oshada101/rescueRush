import { useCallopContext } from "../hooks/useCallopContext";
import CallOpOngoingEmergencyMap from "./CallOpOngoingEmergencyMap";
import { useState } from "react";

const CallOpOngoingEmergency = () => {
    const { currentEmergency } = useCallopContext();
    const [expanded, setExpanded] = useState({});

    const toggleExpand = (id) => {
        setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    if (!currentEmergency) {
        return (
            <div
                className="flex flex-col items-center justify-center w-full h-full gap-3"
                style={{ backgroundColor: "#0A0E1A" }}
            >
                <span style={{ color: "#1F2937", fontSize: "32px" }}>◉</span>
                <p className="text-sm font-bold uppercase tracking-widest" style={{ color: "#4B5563" }}>
                    No ongoing emergency
                </p>
            </div>
        );
    }

    return (
        <div className="h-full w-full flex" style={{ backgroundColor: "#0A0E1A" }}>
            {/* ─── Left: live map ─── */}
            <div className="flex-1 min-w-0 h-full">
                <CallOpOngoingEmergencyMap />
            </div>

            {/* ─── Separator ─── */}
            <div
                className="shrink-0 w-px h-full"
                style={{ backgroundColor: "#1F2937" }}
            />

            {/* ─── Right: details panel ─── */}
            <div
                className="shrink-0 flex flex-col h-full overflow-y-auto"
                style={{
                    width: "320px",
                    backgroundColor: "#111827",
                    scrollbarWidth: "thin",
                    scrollbarColor: "#1F2937 transparent",
                }}
            >
                {/* Panel header */}
                <div
                    className="px-4 py-3 shrink-0"
                    style={{ borderBottom: "1px solid #1F2937" }}
                >
                    <div className="flex items-center gap-2">
                        <span
                            className="w-1.5 h-1.5 rounded-full animate-pulse"
                            style={{ backgroundColor: "#FF3B3B" }}
                        />
                        <h2
                            className="text-xs font-bold uppercase tracking-widest"
                            style={{ color: "#9CA3AF", letterSpacing: "0.14em" }}
                        >
                            Ongoing Emergency
                        </h2>
                    </div>
                </div>

                <div className="flex flex-col gap-3 p-4">
                    {/* Caller info */}
                    <section
                        className="p-3"
                        style={{
                            backgroundColor: "#0A0E1A",
                            border: "1px solid #1F2937",
                            borderRadius: "4px",
                        }}
                    >
                        <div
                            className="text-xs font-bold uppercase tracking-widest mb-2"
                            style={{ color: "#4B5563", letterSpacing: "0.14em" }}
                        >
                            Caller
                        </div>
                        <div className="text-sm font-semibold" style={{ color: "#F9FAFB" }}>
                            {currentEmergency.caller?.name || "—"}
                        </div>
                        <div className="text-xs mt-0.5 font-mono" style={{ color: "#9CA3AF" }}>
                            {currentEmergency.caller?.number || "—"}
                        </div>
                    </section>

                    {/* Patients */}
                    <section>
                        <div
                            className="text-xs font-bold uppercase tracking-widest mb-2"
                            style={{ color: "#4B5563", letterSpacing: "0.14em" }}
                        >
                            Patients ({currentEmergency.patients?.length ?? 0})
                        </div>
                        <div className="flex flex-col gap-2">
                            {currentEmergency.patients?.map((patient) => (
                                <div
                                    key={patient._id}
                                    style={{
                                        backgroundColor: "#0A0E1A",
                                        border: "1px solid #1F2937",
                                        borderRadius: "4px",
                                        overflow: "hidden",
                                    }}
                                >
                                    {/* Patient row header */}
                                    <button
                                        className="w-full flex items-center justify-between px-3 py-2.5 text-left"
                                        onClick={() => toggleExpand(patient._id)}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="min-w-0">
                                                <div
                                                    className="text-xs font-semibold truncate"
                                                    style={{ color: "#F9FAFB" }}
                                                >
                                                    {patient.name || "Unnamed"}
                                                </div>
                                                <div
                                                    className="text-xs"
                                                    style={{ color: "#4B5563" }}
                                                >
                                                    Age {patient.age || "—"}
                                                </div>
                                            </div>
                                            {/* Vehicle status pill */}
                                            <span
                                                className="text-xs px-1.5 py-0.5 font-medium shrink-0"
                                                style={{
                                                    backgroundColor: patient.vehicle
                                                        ? "rgba(0,200,83,0.12)"
                                                        : "rgba(75,85,99,0.2)",
                                                    color: patient.vehicle ? "#00C853" : "#4B5563",
                                                    borderRadius: "4px",
                                                    border: `1px solid ${patient.vehicle ? "rgba(0,200,83,0.25)" : "#1F2937"}`,
                                                }}
                                            >
                                                {patient.vehicle ? "Assigned" : "No vehicle"}
                                            </span>
                                        </div>
                                        <span
                                            className="text-xs ml-2 shrink-0"
                                            style={{ color: "#4B5563" }}
                                        >
                                            {expanded[patient._id] ? "▲" : "▼"}
                                        </span>
                                    </button>

                                    {/* Expanded details */}
                                    {expanded[patient._id] && (
                                        <div
                                            className="px-3 pb-3 flex flex-col gap-3"
                                            style={{ borderTop: "1px solid #1F2937" }}
                                        >
                                            {/* Ambulance info */}
                                            <div className="pt-2">
                                                <div
                                                    className="text-xs font-bold uppercase tracking-widest mb-1.5"
                                                    style={{ color: "#4B5563", fontSize: "10px" }}
                                                >
                                                    Ambulance
                                                </div>
                                                {patient.vehicle ? (
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div>
                                                            <div
                                                                className="text-xs font-mono font-medium"
                                                                style={{ color: "#F9FAFB" }}
                                                            >
                                                                VIN: {patient.vehicle.vin || "—"}
                                                            </div>
                                                            <div
                                                                className="text-xs mt-0.5"
                                                                style={{ color: "#9CA3AF" }}
                                                            >
                                                                {patient.vehicle.driver?.firstName}{" "}
                                                                {patient.vehicle.driver?.lastName}
                                                            </div>
                                                        </div>
                                                        <button
                                                            className="text-xs px-2.5 py-1.5 font-semibold transition-colors shrink-0"
                                                            style={{
                                                                backgroundColor: "rgba(255,215,0,0.12)",
                                                                color: "#FFD700",
                                                                border: "1px solid rgba(255,215,0,0.25)",
                                                                borderRadius: "4px",
                                                            }}
                                                        >
                                                            Contact
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div
                                                        className="text-xs"
                                                        style={{ color: "#4B5563" }}
                                                    >
                                                        Not assigned yet
                                                    </div>
                                                )}
                                            </div>

                                            {/* Patient details */}
                                            <div>
                                                <div
                                                    className="text-xs font-bold uppercase tracking-widest mb-1.5"
                                                    style={{ color: "#4B5563", fontSize: "10px" }}
                                                >
                                                    Details
                                                </div>
                                                {patient.details && (
                                                    <div
                                                        className="text-xs leading-relaxed"
                                                        style={{ color: "#9CA3AF" }}
                                                    >
                                                        {patient.details}
                                                    </div>
                                                )}
                                                {patient.hospital && (
                                                    <div
                                                        className="mt-1 text-xs"
                                                        style={{ color: "#3B82F6" }}
                                                    >
                                                        Hospital: {patient.hospital}
                                                    </div>
                                                )}
                                                {!patient.hospital && (
                                                    <div
                                                        className="text-xs"
                                                        style={{ color: "#4B5563" }}
                                                    >
                                                        No hospital assigned
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default CallOpOngoingEmergency;
