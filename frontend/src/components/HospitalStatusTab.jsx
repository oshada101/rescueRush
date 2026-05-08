import { useEffect, useRef, useState } from "react";
import { useCallopContext } from "../hooks/useCallopContext";
import { useAuthContext } from "../hooks/useAuthContext";
import HospitalCapacityBar from "./ui/HospitalCapacityBar";
import { colors } from "../styles/designTokens";

const REFRESH_INTERVAL = 30;

function SkeletonCard() {
    return (
        <div
            className="rounded-lg p-4 flex flex-col gap-3"
            style={{ background: colors.surface.card, border: `1px solid ${colors.surface.border}` }}
        >
            <div className="h-4 w-2/3 rounded animate-pulse" style={{ background: colors.surface.border }} />
            <div className="h-3 w-1/3 rounded animate-pulse" style={{ background: colors.surface.border }} />
            <div className="h-2 w-full rounded animate-pulse mt-1" style={{ background: colors.surface.border }} />
            <div className="h-2 w-full rounded animate-pulse" style={{ background: colors.surface.border }} />
        </div>
    );
}

const HospitalStatusTab = () => {
    const { user } = useAuthContext();
    const { currentEmergency, selectedHospital, setSelectedHospital } = useCallopContext();

    const [hospitals, setHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [countdown, setCountdown] = useState(REFRESH_INTERVAL);
    const [recommendation, setRecommendation] = useState(null);
    const [recLoading, setRecLoading] = useState(false);

    const timerRef = useRef(null);
    const countdownRef = useRef(null);

    const fetchHospitals = async () => {
        try {
            const res = await fetch("/api/command/hospitals", {
                headers: { Authorization: `Bearer ${user?.token}` },
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setHospitals(data);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
            setCountdown(REFRESH_INTERVAL);
        }
    };

    const fetchRecommendation = async () => {
        const coords = currentEmergency?.location?.coordinates;
        if (!coords) return;
        const [lng, lat] = coords;
        setRecLoading(true);
        try {
            const res = await fetch("/api/triage/recommend-hospital", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${user?.token}`,
                },
                body: JSON.stringify({
                    patientLat: lat,
                    patientLng: lng,
                    emergencyType: currentEmergency?.emergencyType ?? null,
                    triageLevel: null,
                }),
            });
            if (!res.ok) return;
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) setRecommendation(data[0]);
        } catch {
            /* recommendation optional */
        } finally {
            setRecLoading(false);
        }
    };

    useEffect(() => {
        fetchHospitals();
        fetchRecommendation();

        timerRef.current = setInterval(() => {
            fetchHospitals();
        }, REFRESH_INTERVAL * 1000);

        return () => {
            clearInterval(timerRef.current);
            clearInterval(countdownRef.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        countdownRef.current = setInterval(() => {
            setCountdown((c) => (c <= 1 ? REFRESH_INTERVAL : c - 1));
        }, 1000);
        return () => clearInterval(countdownRef.current);
    }, []);

    useEffect(() => {
        fetchRecommendation();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentEmergency?._id]);

    const isRecommended = (h) => recommendation?.hospitalId === h._id;
    const isSelected = (h) => selectedHospital?._id === h._id;

    const cardStyle = (h) => {
        if (isSelected(h))
            return {
                background: "#0f1e35",
                border: `1px solid ${colors.accent.blue}`,
                boxShadow: `0 0 0 1px ${colors.accent.blue}`,
            };
        if (isRecommended(h))
            return {
                background: colors.surface.card,
                border: `1px solid ${colors.accent.blue}`,
                boxShadow: `0 0 20px rgba(59,130,246,0.12)`,
            };
        return {
            background: colors.surface.card,
            border: `1px solid ${colors.surface.border}`,
        };
    };

    return (
        <div
            className="h-full flex flex-col"
            style={{ background: colors.surface.dark, color: colors.text.primary }}
        >
            {/* header */}
            <div
                className="flex items-center justify-between px-5 py-3 border-b shrink-0"
                style={{ borderColor: colors.surface.border }}
            >
                <div className="flex items-center gap-3">
                    <h2 className="text-sm font-mono font-semibold tracking-widest uppercase"
                        style={{ color: colors.text.secondary }}>
                        Hospital Status
                    </h2>
                    {currentEmergency && (
                        <span
                            className="text-[10px] font-mono px-2 py-0.5 rounded"
                            style={{ background: "rgba(59,130,246,0.1)", color: colors.accent.blue, border: `1px solid rgba(59,130,246,0.3)` }}
                        >
                            EMERGENCY ACTIVE
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-3">
                    {recLoading && (
                        <span className="text-[10px] font-mono" style={{ color: colors.text.muted }}>
                            AI thinking…
                        </span>
                    )}
                    <span className="text-[10px] font-mono tabular-nums" style={{ color: colors.text.muted }}>
                        Refresh in {countdown}s
                    </span>
                    <button
                        onClick={fetchHospitals}
                        className="text-[10px] font-mono px-2 py-1 rounded transition-colors"
                        style={{ background: colors.surface.border, color: colors.text.secondary }}
                    >
                        ↻ Now
                    </button>
                </div>
            </div>

            {/* AI recommendation banner */}
            {recommendation && !recLoading && (
                <div
                    className="mx-4 mt-3 px-4 py-2.5 rounded-lg flex items-start gap-3 shrink-0"
                    style={{
                        background: "rgba(59,130,246,0.07)",
                        border: `1px solid rgba(59,130,246,0.25)`,
                    }}
                >
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded mt-0.5"
                        style={{ background: colors.accent.blue, color: "#fff" }}>
                        AI
                    </span>
                    <div className="min-w-0">
                        <p className="text-xs font-mono font-semibold" style={{ color: colors.text.primary }}>
                            {recommendation.hospitalName}
                        </p>
                        <p className="text-[11px] font-mono" style={{ color: colors.text.secondary }}>
                            ETA {recommendation.etaMinutes ?? "—"} min
                            {" · "}Beds {recommendation.availableBeds ?? "—"}
                            {" · "}ICU {recommendation.availableICU ?? "—"}
                            {recommendation.emergencyUnit && " · "}
                            {recommendation.emergencyUnit && (
                                <span style={{ color: colors.emergency.red }}>Emergency Unit</span>
                            )}
                        </p>
                    </div>
                    <button
                        className="ml-auto text-[10px] font-mono px-2 py-1 rounded shrink-0"
                        style={{ background: "rgba(59,130,246,0.15)", color: colors.accent.blue }}
                        onClick={() => {
                            const h = hospitals.find((h) => h._id === recommendation.hospitalId);
                            if (h) setSelectedHospital(h);
                        }}
                    >
                        Select
                    </button>
                </div>
            )}

            {/* grid */}
            <div className="flex-1 overflow-auto px-4 py-3">
                {error && (
                    <p className="text-xs font-mono text-center py-10" style={{ color: colors.emergency.red }}>
                        Error: {error}
                    </p>
                )}

                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {hospitals.map((h) => (
                            <button
                                key={h._id}
                                onClick={() =>
                                    setSelectedHospital(isSelected(h) ? null : h)
                                }
                                className="text-left rounded-lg p-4 flex flex-col gap-3 transition-all duration-200 hover:brightness-110 focus:outline-none"
                                style={cardStyle(h)}
                            >
                                {/* card header */}
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="text-sm font-mono font-semibold truncate"
                                            style={{ color: colors.text.primary }}>
                                            {h.name}
                                        </p>
                                        <p className="text-[11px] font-mono mt-0.5"
                                            style={{ color: colors.text.secondary }}>
                                            {h.city}
                                        </p>
                                    </div>
                                    <div className="flex flex-col items-end gap-1 shrink-0">
                                        {h.Emergency_Unit && (
                                            <span
                                                className="text-[9px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded"
                                                style={{
                                                    background: "rgba(255,59,59,0.1)",
                                                    color: colors.emergency.red,
                                                    border: `1px solid rgba(255,59,59,0.3)`,
                                                }}
                                            >
                                                ER
                                            </span>
                                        )}
                                        {isSelected(h) && (
                                            <span className="text-[10px]" style={{ color: colors.accent.blue }}>✓</span>
                                        )}
                                        {isRecommended(h) && !isSelected(h) && (
                                            <span
                                                className="text-[9px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded"
                                                style={{
                                                    background: "rgba(59,130,246,0.1)",
                                                    color: colors.accent.blue,
                                                    border: `1px solid rgba(59,130,246,0.3)`,
                                                }}
                                            >
                                                AI ★
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* capacity bars */}
                                <div className="flex flex-col gap-2">
                                    <HospitalCapacityBar
                                        label="Beds"
                                        available={h.availableBeds ?? 0}
                                        total={h.totalBeds ?? 0}
                                    />
                                    <HospitalCapacityBar
                                        label="ICU"
                                        available={h.availableICU ?? 0}
                                        total={h.totalICU ?? 0}
                                    />
                                </div>

                                {/* incoming patients */}
                                {(h.incomingPatients ?? 0) > 0 && (
                                    <div className="flex items-center gap-1.5">
                                        <span
                                            className="w-1.5 h-1.5 rounded-full animate-pulse"
                                            style={{ background: colors.emergency.orange }}
                                        />
                                        <span className="text-[11px] font-mono" style={{ color: colors.emergency.orange }}>
                                            {h.incomingPatients} incoming
                                        </span>
                                    </div>
                                )}
                            </button>
                        ))}

                        {!loading && hospitals.length === 0 && (
                            <p className="col-span-3 text-center text-xs font-mono py-12"
                                style={{ color: colors.text.muted }}>
                                No hospitals found
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* selected footer */}
            {selectedHospital && (
                <div
                    className="px-5 py-3 border-t flex items-center justify-between shrink-0"
                    style={{ borderColor: colors.surface.border, background: "rgba(59,130,246,0.05)" }}
                >
                    <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest mr-2"
                            style={{ color: colors.text.muted }}>
                            Selected
                        </span>
                        <span className="text-xs font-mono font-semibold" style={{ color: colors.accent.blue }}>
                            {selectedHospital.name}
                        </span>
                    </div>
                    <button
                        onClick={() => setSelectedHospital(null)}
                        className="text-[10px] font-mono px-2 py-1 rounded"
                        style={{ color: colors.text.muted, background: colors.surface.border }}
                    >
                        Clear
                    </button>
                </div>
            )}
        </div>
    );
};

export default HospitalStatusTab;
