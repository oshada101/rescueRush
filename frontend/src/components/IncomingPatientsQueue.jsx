import { useState, useEffect, useCallback } from "react";
import { Ambulance, Clock, Activity, CheckCheck, Hospital } from "lucide-react";
import TriageTag from "./ui/TriageTag";
import { useAuthContext } from "../hooks/useAuthContext";

const POLL_INTERVAL = 30_000;

const TRIAGE_COLORS = {
    RED:    "#FF3B3B",
    YELLOW: "#FFD700",
    GREEN:  "#00C853",
    BLACK:  "#6B7280",
};

const EMERGENCY_COLORS = {
    "Heart Attack":                           { bg: "rgba(255,59,59,0.1)",   text: "#FF6B6B" },
    "Stroke":                                 { bg: "rgba(255,140,0,0.1)",   text: "#FF8C00" },
    "Severe Allergic Reaction (Anaphylaxis)": { bg: "rgba(139,92,246,0.1)", text: "#8B5CF6" },
    "Choking":                                { bg: "rgba(255,215,0,0.1)",   text: "#FFD700" },
    "Unconsciousness":                        { bg: "rgba(59,130,246,0.1)",  text: "#3B82F6" },
    "Severe Bleeding":                        { bg: "rgba(255,59,59,0.15)",  text: "#FF3B3B" },
    "Respiratory Distress":                   { bg: "rgba(0,200,83,0.1)",    text: "#00C853" },
    "Trauma":                                 { bg: "rgba(255,140,0,0.12)",  text: "#FF8C00" },
    "Heat Stroke":                            { bg: "rgba(255,165,0,0.1)",   text: "#FFA500" },
    "Seizures":                               { bg: "rgba(139,92,246,0.12)", text: "#A78BFA" },
};

function Skeleton() {
    return (
        <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
                <div
                    key={i}
                    className="rounded-xl border p-4"
                    style={{
                        backgroundColor: "#0D1321",
                        borderColor: "#1F2937",
                        opacity: 1 - i * 0.3,
                    }}
                >
                    <div className="flex gap-3 items-start">
                        <div className="w-1 self-stretch rounded-full" style={{ backgroundColor: "#1F2937", minHeight: 72 }} />
                        <div className="flex-1 flex flex-col gap-2">
                            <div className="h-4 rounded w-1/3" style={{ backgroundColor: "#1F2937" }} />
                            <div className="h-3 rounded w-1/2" style={{ backgroundColor: "#1F2937" }} />
                            <div className="h-3 rounded w-2/3" style={{ backgroundColor: "#1F2937" }} />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

function VitalChip({ label, value }) {
    return (
        <div className="flex flex-col items-center gap-0.5">
            <span
                className="text-[9px] uppercase tracking-widest"
                style={{ color: "#4B5563", fontFamily: "'IBM Plex Mono', monospace" }}
            >
                {label}
            </span>
            <span
                className="text-xs tabular-nums font-semibold"
                style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    color: value != null ? "#F9FAFB" : "#4B5563",
                }}
            >
                {value ?? "—"}
            </span>
        </div>
    );
}

function PatientCard({ patient, preArrival, onMarkArrived, arriving }) {
    const triageLevel = preArrival?.patient?.triageLevel || patient.triageLevel || null;
    const etaMinutes = preArrival?.patient?.etaMinutes ?? null;
    const ambulanceVin = preArrival?.patient?.ambulanceVin ?? null;
    const emergencyColor = EMERGENCY_COLORS[patient.emergencyType] || { bg: "rgba(59,130,246,0.08)", text: "#3B82F6" };
    const triageColor = triageLevel ? (TRIAGE_COLORS[triageLevel] || "#4B5563") : "#1F2937";
    const hasPreArrival = !!preArrival;

    return (
        <div
            className="rounded-xl border overflow-hidden transition-all duration-500"
            style={{
                backgroundColor: hasPreArrival ? `${triageColor}08` : "#0D1321",
                borderColor: hasPreArrival ? `${triageColor}40` : "#1F2937",
            }}
        >
            <div className="flex">
                <div
                    className="w-1 flex-shrink-0 transition-all duration-500"
                    style={{
                        backgroundColor: triageColor,
                        boxShadow: hasPreArrival ? `0 0 12px ${triageColor}80` : "none",
                        animation: hasPreArrival ? "pre-arrival-bar-pulse 2s ease-in-out infinite" : "none",
                    }}
                />
                <div className="flex-1 p-4">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span
                                className="font-bold text-sm"
                                style={{ fontFamily: "'Syne', sans-serif", color: "#F9FAFB" }}
                            >
                                {patient.name || "Unknown"}
                            </span>
                            {patient.age && (
                                <span
                                    className="text-xs px-1.5 py-0.5 rounded"
                                    style={{
                                        backgroundColor: "#1F2937",
                                        color: "#9CA3AF",
                                        fontFamily: "'IBM Plex Mono', monospace",
                                    }}
                                >
                                    {patient.age}y
                                </span>
                            )}
                            {triageLevel && <TriageTag level={triageLevel} />}
                            {hasPreArrival && (
                                <span
                                    className="text-[9px] px-1.5 py-0.5 rounded font-bold tracking-widest uppercase"
                                    style={{
                                        backgroundColor: `${triageColor}20`,
                                        color: triageColor,
                                        fontFamily: "'IBM Plex Mono', monospace",
                                        border: `1px solid ${triageColor}40`,
                                    }}
                                >
                                    PRE-ARRIVAL
                                </span>
                            )}
                        </div>

                        <button
                            onClick={() => onMarkArrived(patient._id)}
                            disabled={arriving === patient._id}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 hover:scale-105 active:scale-95 disabled:opacity-50"
                            style={{
                                fontFamily: "'Syne', sans-serif",
                                backgroundColor: arriving === patient._id ? "#1F2937" : "rgba(0,200,83,0.12)",
                                color: arriving === patient._id ? "#4B5563" : "#00C853",
                                border: "1px solid rgba(0,200,83,0.25)",
                            }}
                        >
                            <CheckCheck size={12} />
                            {arriving === patient._id ? "…" : "Mark Arrived"}
                        </button>
                    </div>

                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span
                            className="px-2 py-0.5 rounded"
                            style={{
                                backgroundColor: emergencyColor.bg,
                                color: emergencyColor.text,
                                fontFamily: "'IBM Plex Mono', monospace",
                                fontSize: "0.65rem",
                                fontWeight: 600,
                            }}
                        >
                            {patient.emergencyType}
                        </span>

                        {etaMinutes != null && (
                            <div
                                className="flex items-center gap-1 text-xs"
                                style={{ color: "#FF8C00", fontFamily: "'IBM Plex Mono', monospace" }}
                            >
                                <Clock size={10} />~{etaMinutes} min
                            </div>
                        )}

                        {ambulanceVin && (
                            <div
                                className="flex items-center gap-1 text-xs"
                                style={{ color: "#4B5563", fontFamily: "'IBM Plex Mono', monospace" }}
                            >
                                <Ambulance size={10} />
                                {ambulanceVin}
                            </div>
                        )}
                    </div>

                    <div
                        className="flex items-center gap-4 mt-3 pt-3"
                        style={{ borderTop: "1px solid #1F2937" }}
                    >
                        <Activity size={10} style={{ color: "#4B5563", flexShrink: 0 }} />
                        <VitalChip label="BP" value={patient.bloodPressure ?? preArrival?.patient?.bloodPressure} />
                        <div style={{ width: 1, height: 20, backgroundColor: "#1F2937" }} />
                        <VitalChip label="Pulse" value={patient.pulse ?? preArrival?.patient?.pulse} />
                        <div style={{ width: 1, height: 20, backgroundColor: "#1F2937" }} />
                        <VitalChip label="Temp" value={patient.temperature ?? preArrival?.patient?.temperature} />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function IncomingPatientsQueue({ hospitalId, preArrivalMap = {} }) {
    const { user } = useAuthContext();
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [arriving, setArriving] = useState(null);

    const fetchPatients = useCallback(async () => {
        if (!hospitalId || !user?.token) return;
        try {
            const res = await fetch(
                `/api/patients?hospital=${hospitalId}&status=onway`,
                { headers: { Authorization: `Bearer ${user.token}` } }
            );
            if (res.ok) {
                const data = await res.json();
                setPatients(data);
            }
        } catch (err) {
            console.error("IncomingPatientsQueue fetch:", err);
        } finally {
            setLoading(false);
        }
    }, [hospitalId, user?.token]);

    useEffect(() => {
        fetchPatients();
        const id = setInterval(fetchPatients, POLL_INTERVAL);
        return () => clearInterval(id);
    }, [fetchPatients]);

    const preArrivalOnly = Object.entries(preArrivalMap).filter(
        ([name]) => !patients.find((p) => p.name === name)
    );

    const handleMarkArrived = async (patientId) => {
        setArriving(patientId);
        try {
            await fetch(`/api/patients/${patientId}/status`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${user.token}`,
                },
                body: JSON.stringify({ status: "done" }),
            });
            setPatients((prev) => prev.filter((p) => p._id !== patientId));
        } catch (err) {
            console.error("Mark arrived failed:", err);
        } finally {
            setArriving(null);
        }
    };

    const totalCards = patients.length + preArrivalOnly.length;

    return (
        <>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=Syne:wght@600;700&display=swap');
                @keyframes pre-arrival-bar-pulse {
                    0%, 100% { opacity: 1; }
                    50%       { opacity: 0.4; }
                }
            `}</style>

            <div
                className="rounded-2xl border flex flex-col"
                style={{ backgroundColor: "#111827", borderColor: "#1F2937", maxHeight: 520 }}
            >
                <div className="p-6 pb-4 flex items-center justify-between flex-shrink-0">
                    <div>
                        <h2
                            className="text-base font-bold tracking-wide"
                            style={{ fontFamily: "'Syne', sans-serif", color: "#F9FAFB" }}
                        >
                            INCOMING PATIENTS
                        </h2>
                        <p className="text-xs mt-0.5" style={{ color: "#4B5563" }}>
                            En-route ambulances · refreshes every 30s
                        </p>
                    </div>

                    <div
                        className="flex items-center gap-2 px-3 py-1.5 rounded-full"
                        style={{
                            backgroundColor: totalCards > 0 ? "rgba(255,140,0,0.1)" : "#1F2937",
                            border: `1px solid ${totalCards > 0 ? "rgba(255,140,0,0.3)" : "#1F2937"}`,
                        }}
                    >
                        <Ambulance size={12} style={{ color: totalCards > 0 ? "#FF8C00" : "#4B5563" }} />
                        <span
                            className="text-xs font-bold tabular-nums"
                            style={{
                                fontFamily: "'IBM Plex Mono', monospace",
                                color: totalCards > 0 ? "#FF8C00" : "#4B5563",
                            }}
                        >
                            {totalCards}
                        </span>
                    </div>
                </div>

                <div style={{ height: 1, backgroundColor: "#1F2937", flexShrink: 0 }} />

                <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3" style={{ minHeight: 0 }}>
                    {loading ? (
                        <Skeleton />
                    ) : totalCards === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 gap-4">
                            <div
                                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                                style={{ backgroundColor: "#1F2937" }}
                            >
                                <Hospital size={24} style={{ color: "#4B5563" }} />
                            </div>
                            <div className="text-center">
                                <p
                                    className="text-sm font-semibold"
                                    style={{ fontFamily: "'Syne', sans-serif", color: "#4B5563" }}
                                >
                                    No incoming patients
                                </p>
                                <p className="text-xs mt-1" style={{ color: "#374151" }}>
                                    Queue is clear
                                </p>
                            </div>
                        </div>
                    ) : (
                        <>
                            {preArrivalOnly.map(([name, data]) => (
                                <PatientCard
                                    key={`pre-${name}`}
                                    patient={{
                                        _id: `pre-${name}`,
                                        name: data.patient?.name ?? name,
                                        age: data.patient?.age,
                                        emergencyType: data.patient?.emergencyType ?? "Unknown",
                                        bloodPressure: data.patient?.bloodPressure,
                                        pulse: data.patient?.pulse,
                                        temperature: data.patient?.temperature,
                                    }}
                                    preArrival={data}
                                    onMarkArrived={() => {}}
                                    arriving={arriving}
                                />
                            ))}
                            {patients.map((p) => (
                                <PatientCard
                                    key={p._id}
                                    patient={p}
                                    preArrival={preArrivalMap[p.name] || null}
                                    onMarkArrived={handleMarkArrived}
                                    arriving={arriving}
                                />
                            ))}
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
