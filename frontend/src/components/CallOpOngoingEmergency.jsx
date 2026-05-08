import { useCallopContext } from "../hooks/useCallopContext";
import CallOpOngoingEmergencyMap from "./CallOpOngoingEmergencyMap";
import { useState, useEffect } from "react";

function PhoneIcon({ size = 12 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.7 13.5a19.79 19.79 0 01-3.07-8.67A2 2 0 012.61 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.91 9.91a16 16 0 006 6l.95-.95a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/>
        </svg>
    );
}

function PhoneOffIcon({ size = 12 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.68 13.31a16 16 0 003.41 2.6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7 2 2 0 012 1.72v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.42 19.42 0 01-3.33-2.67"/>
            <path d="M6.5 6.5a16 16 0 00-2.56 3 19.79 19.79 0 00-3.07 8.67A2 2 0 002.59 20H5.5"/>
            <line x1="1" y1="1" x2="23" y2="23"/>
        </svg>
    );
}

const CALL_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500;600&display=swap');
@keyframes cop-ring  { 0%,100%{opacity:0.7;transform:scale(0.9)} 50%{opacity:0;transform:scale(1.6)} }
@keyframes cop-pulse { 0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,0.6)} 50%{box-shadow:0 0 0 6px rgba(16,185,129,0)} }
@keyframes cop-amber-glow { 0%,100%{box-shadow:0 0 0 0 rgba(245,158,11,0.5),0 1px 8px rgba(245,158,11,0.2)} 50%{box-shadow:0 0 0 3px rgba(245,158,11,0),0 1px 14px rgba(245,158,11,0.4)} }
@keyframes cop-green-glow { 0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,0.5),0 1px 8px rgba(16,185,129,0.2)} 50%{box-shadow:0 0 0 3px rgba(16,185,129,0),0 1px 14px rgba(16,185,129,0.4)} }
@keyframes cop-red-glow   { 0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,0.5),0 1px 8px rgba(239,68,68,0.2)} 50%{box-shadow:0 0 0 3px rgba(239,68,68,0),0 1px 14px rgba(239,68,68,0.4)} }
@keyframes cop-dot { 0%,80%,100%{opacity:0.2;transform:scale(0.65)} 40%{opacity:1;transform:scale(1)} }
.cop-btn:hover { filter: brightness(1.15); }
.cop-btn:active { transform: scale(0.95); }
`;

const CallOpOngoingEmergency = ({ voiceCall }) => {
    const { currentEmergency } = useCallopContext();
    const [expanded, setExpanded] = useState({});
    const [callingDriverId, setCallingDriverId] = useState(null);
    const [callDuration, setCallDuration] = useState(0);

    useEffect(() => {
        if (!voiceCall?.isCalling) setCallingDriverId(null);
    }, [voiceCall?.isCalling]);

    useEffect(() => {
        if (!voiceCall?.isConnected) { setCallDuration(0); return; }
        const t = setInterval(() => setCallDuration(d => d + 1), 1000);
        return () => clearInterval(t);
    }, [voiceCall?.isConnected]);

    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

    const handleCallDriver = (driverId) => {
        setCallingDriverId(driverId);
        voiceCall.callRequest(driverId);
    };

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
            <style>{CALL_STYLES}</style>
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
                                                {patient.vehicle ? (() => {
                                                    const driverId = patient.vehicle.driver?._id;
                                                    const isCallingThis = callingDriverId === driverId && voiceCall?.isCalling;
                                                    const isConnectedThis = voiceCall?.isConnected && driverId && voiceCall?.participant?._id === driverId;
                                                    return (
                                                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                                            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                                                                <div>
                                                                    <div className="text-xs font-mono font-medium" style={{ color: "#F9FAFB" }}>
                                                                        VIN: {patient.vehicle.vin || "—"}
                                                                    </div>
                                                                    <div className="text-xs mt-0.5" style={{ color: "#9CA3AF" }}>
                                                                        {patient.vehicle.driver?.firstName}{" "}{patient.vehicle.driver?.lastName}
                                                                    </div>
                                                                </div>
                                                                {!isCallingThis && !isConnectedThis && driverId && (
                                                                    <button
                                                                        className="cop-btn"
                                                                        onClick={() => handleCallDriver(driverId)}
                                                                        style={{
                                                                            display: "flex", alignItems: "center", gap: 5,
                                                                            padding: "5px 10px",
                                                                            background: "rgba(16,185,129,0.09)",
                                                                            border: "1px solid rgba(16,185,129,0.28)",
                                                                            borderRadius: 4, color: "#10B981",
                                                                            fontSize: 10, fontWeight: 700,
                                                                            fontFamily: "'DM Mono', monospace",
                                                                            letterSpacing: "0.12em", cursor: "pointer",
                                                                            flexShrink: 0,
                                                                            animation: "cop-green-glow 2.5s ease-in-out infinite",
                                                                        }}
                                                                    >
                                                                        <PhoneIcon size={11} />
                                                                        CALL
                                                                    </button>
                                                                )}
                                                            </div>

                                                            {isCallingThis && (
                                                                <div style={{
                                                                    display: "flex", alignItems: "center",
                                                                    justifyContent: "space-between",
                                                                    padding: "7px 10px",
                                                                    background: "rgba(245,158,11,0.07)",
                                                                    border: "1px solid rgba(245,158,11,0.22)",
                                                                    borderRadius: 4,
                                                                    animation: "cop-amber-glow 1.6s ease-in-out infinite",
                                                                }}>
                                                                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                                                        <div style={{ position: "relative", width: 8, height: 8, flexShrink: 0 }}>
                                                                            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#F59E0B" }} />
                                                                            <div style={{
                                                                                position: "absolute", inset: -4,
                                                                                borderRadius: "50%",
                                                                                border: "1.5px solid #F59E0B",
                                                                                animation: "cop-ring 1.3s ease-out infinite",
                                                                            }} />
                                                                        </div>
                                                                        <span style={{ fontSize: 10, fontWeight: 700, color: "#F59E0B", fontFamily: "'DM Mono', monospace", letterSpacing: "0.16em" }}>
                                                                            CALLING
                                                                        </span>
                                                                        <div style={{ display: "flex", gap: 2, alignItems: "center" }}>
                                                                            {[0, 0.2, 0.4].map((delay, i) => (
                                                                                <div key={i} style={{
                                                                                    width: 4, height: 4, borderRadius: "50%", background: "#F59E0B",
                                                                                    animation: "cop-dot 1.2s ease-in-out infinite",
                                                                                    animationDelay: `${delay}s`,
                                                                                }} />
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                    <button
                                                                        className="cop-btn"
                                                                        onClick={() => { voiceCall.cancelCall(); setCallingDriverId(null); }}
                                                                        style={{
                                                                            padding: "3px 8px", background: "transparent",
                                                                            border: "1px solid rgba(245,158,11,0.25)",
                                                                            borderRadius: 4, color: "#9CA3AF",
                                                                            fontSize: 11, fontWeight: 700, cursor: "pointer",
                                                                            fontFamily: "'DM Mono', monospace",
                                                                        }}
                                                                    >
                                                                        ×
                                                                    </button>
                                                                </div>
                                                            )}

                                                            {isConnectedThis && (
                                                                <div style={{
                                                                    display: "flex", alignItems: "center",
                                                                    justifyContent: "space-between",
                                                                    padding: "7px 10px",
                                                                    background: "rgba(16,185,129,0.07)",
                                                                    border: "1px solid rgba(16,185,129,0.22)",
                                                                    borderRadius: 4,
                                                                    animation: "cop-pulse 2s ease-in-out infinite",
                                                                }}>
                                                                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                                                        <div style={{
                                                                            width: 7, height: 7, borderRadius: "50%",
                                                                            background: "#10B981", flexShrink: 0,
                                                                            boxShadow: "0 0 7px rgba(16,185,129,0.9)",
                                                                        }} />
                                                                        <span style={{
                                                                            fontSize: 11, fontWeight: 600, color: "#10B981",
                                                                            fontFamily: "'DM Mono', monospace", letterSpacing: "0.12em",
                                                                        }}>
                                                                            {fmt(callDuration)}
                                                                        </span>
                                                                    </div>
                                                                    <button
                                                                        className="cop-btn"
                                                                        onClick={() => voiceCall.endCall()}
                                                                        style={{
                                                                            display: "flex", alignItems: "center", gap: 5,
                                                                            padding: "4px 9px",
                                                                            background: "rgba(239,68,68,0.1)",
                                                                            border: "1px solid rgba(239,68,68,0.28)",
                                                                            borderRadius: 4, color: "#EF4444",
                                                                            fontSize: 10, fontWeight: 700, cursor: "pointer",
                                                                            fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em",
                                                                            animation: "cop-red-glow 2s ease-in-out infinite",
                                                                        }}
                                                                    >
                                                                        <PhoneOffIcon size={10} />
                                                                        END
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })() : (
                                                    <div className="text-xs" style={{ color: "#4B5563" }}>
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
