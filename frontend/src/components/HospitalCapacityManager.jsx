import { useState, useEffect, useRef, useCallback } from "react";
import { Save, RefreshCw, CheckCircle2, AlertCircle, Minus, Plus } from "lucide-react";
import HospitalCapacityBar from "./ui/HospitalCapacityBar";
import { useAuthContext } from "../hooks/useAuthContext";

const SYNC_INTERVAL = 60_000;

const glowStyle = (color) => ({
    boxShadow: `0 0 0 1px ${color}40, 0 0 12px ${color}30`,
    borderColor: color,
});

function CounterControl({ label, value, total, onChange, changed }) {
    const atMin = value <= 0;
    const atMax = value >= (total || 0);

    return (
        <div
            className="rounded-xl border p-5 flex flex-col gap-3 transition-all duration-300"
            style={{
                backgroundColor: "#0D1321",
                borderColor: changed ? "#3B82F6" : "#1F2937",
                ...(changed ? glowStyle("#3B82F6") : {}),
            }}
        >
            <div className="flex items-center justify-between">
                <span
                    className="text-xs tracking-widest uppercase"
                    style={{ fontFamily: "'Syne', sans-serif", color: "#4B5563" }}
                >
                    {label}
                </span>
                {changed && (
                    <span
                        className="text-xs px-1.5 py-0.5 rounded"
                        style={{
                            backgroundColor: "rgba(59,130,246,0.12)",
                            color: "#3B82F6",
                            fontFamily: "'IBM Plex Mono', monospace",
                        }}
                    >
                        MODIFIED
                    </span>
                )}
            </div>

            <div className="flex items-center justify-between">
                <button
                    onClick={() => onChange(Math.max(0, value - 1))}
                    disabled={atMin}
                    className="w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150 disabled:opacity-20 hover:scale-110 active:scale-95"
                    style={{ backgroundColor: "#1F2937", color: "#9CA3AF" }}
                >
                    <Minus size={18} />
                </button>

                <div className="flex flex-col items-center gap-0.5">
                    <span
                        className="tabular-nums leading-none transition-all duration-300"
                        style={{
                            fontFamily: "'IBM Plex Mono', monospace",
                            fontSize: "3.5rem",
                            fontWeight: 700,
                            color: changed ? "#3B82F6" : "#F9FAFB",
                            textShadow: changed ? "0 0 20px rgba(59,130,246,0.5)" : "none",
                        }}
                    >
                        {value}
                    </span>
                    <span
                        className="text-xs tabular-nums"
                        style={{ fontFamily: "'IBM Plex Mono', monospace", color: "#4B5563" }}
                    >
                        / {total ?? 0} total
                    </span>
                </div>

                <button
                    onClick={() => onChange(Math.min(total || 0, value + 1))}
                    disabled={atMax}
                    className="w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150 disabled:opacity-20 hover:scale-110 active:scale-95"
                    style={{ backgroundColor: "#1F2937", color: "#9CA3AF" }}
                >
                    <Plus size={18} />
                </button>
            </div>

            <HospitalCapacityBar available={value} total={total ?? 0} label="Occupancy" />
        </div>
    );
}

export default function HospitalCapacityManager({ hospital, hospitalId }) {
    const { user } = useAuthContext();
    const [beds, setBeds] = useState(hospital?.availableBeds ?? 0);
    const [icu, setIcu] = useState(hospital?.availableICU ?? 0);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState(null);
    const [lastSync, setLastSync] = useState(null);
    const [syncing, setSyncing] = useState(false);
    const toastTimer = useRef(null);

    const origBeds = hospital?.availableBeds ?? 0;
    const origIcu = hospital?.availableICU ?? 0;
    const totalBeds = hospital?.totalBeds ?? 0;
    const totalIcu = hospital?.totalICU ?? 0;
    const bedsChanged = beds !== origBeds;
    const icuChanged = icu !== origIcu;
    const hasChanges = bedsChanged || icuChanged;

    useEffect(() => {
        setBeds(hospital?.availableBeds ?? 0);
        setIcu(hospital?.availableICU ?? 0);
    }, [hospital]);

    const showToast = (type, msg) => {
        if (toastTimer.current) clearTimeout(toastTimer.current);
        setToast({ type, msg });
        toastTimer.current = setTimeout(() => setToast(null), 3500);
    };

    const handleSave = async () => {
        if (!hasChanges || saving || !hospitalId) return;
        setSaving(true);
        try {
            const res = await fetch(`/api/hospital/${hospitalId}/capacity`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${user.token}`,
                },
                body: JSON.stringify({ availableBeds: beds, availableICU: icu }),
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || "Save failed");
            }
            setLastSync(new Date());
            showToast("success", "Capacity updated and broadcast to command");
        } catch (err) {
            showToast("error", err.message);
        } finally {
            setSaving(false);
        }
    };

    const syncFromServer = useCallback(async () => {
        if (!hospitalId || !user?.token) return;
        setSyncing(true);
        try {
            const res = await fetch(`/api/hospital/${hospitalId}`, {
                headers: { Authorization: `Bearer ${user.token}` },
            });
            if (res.ok) {
                const h = await res.json();
                setBeds(h.availableBeds ?? 0);
                setIcu(h.availableICU ?? 0);
                setLastSync(new Date());
            }
        } catch {
            // silent
        } finally {
            setSyncing(false);
        }
    }, [hospitalId, user?.token]);

    useEffect(() => {
        const id = setInterval(syncFromServer, SYNC_INTERVAL);
        return () => clearInterval(id);
    }, [syncFromServer]);

    return (
        <>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=Syne:wght@600;700&display=swap');

                @keyframes capacity-save-pulse {
                    0%, 100% { box-shadow: 0 0 0 0 rgba(0,200,83,0); }
                    50%       { box-shadow: 0 0 0 8px rgba(0,200,83,0.25); }
                }
                .cap-save-pulse { animation: capacity-save-pulse 0.6s ease 2; }

                @keyframes cap-toast-in {
                    from { opacity: 0; transform: translateY(8px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                .cap-toast-in { animation: cap-toast-in 0.2s ease forwards; }

                @keyframes cap-spin {
                    to { transform: rotate(360deg); }
                }
                .cap-spin { animation: cap-spin 2s linear infinite; }
            `}</style>

            <div
                className="rounded-2xl border p-6 flex flex-col gap-5"
                style={{ backgroundColor: "#111827", borderColor: "#1F2937" }}
            >
                <div className="flex items-start justify-between">
                    <div>
                        <h2
                            className="text-base font-bold tracking-wide"
                            style={{ fontFamily: "'Syne', sans-serif", color: "#F9FAFB" }}
                        >
                            BED CAPACITY
                        </h2>
                        <p className="text-xs mt-0.5" style={{ color: "#4B5563" }}>
                            Live availability — updates broadcast to command
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs"
                            style={{
                                backgroundColor: "rgba(59,130,246,0.08)",
                                border: "1px solid rgba(59,130,246,0.2)",
                                color: "#3B82F6",
                                fontFamily: "'IBM Plex Mono', monospace",
                            }}
                        >
                            <RefreshCw size={10} className={syncing ? "cap-spin" : ""} />
                            60s sync
                        </div>
                        {lastSync && (
                            <span
                                className="text-xs"
                                style={{ fontFamily: "'IBM Plex Mono', monospace", color: "#4B5563" }}
                            >
                                {lastSync.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                        )}
                    </div>
                </div>

                <div style={{ height: 1, backgroundColor: "#1F2937" }} />

                <div className="grid grid-cols-2 gap-4">
                    <CounterControl
                        label="General Beds"
                        value={beds}
                        total={totalBeds}
                        onChange={setBeds}
                        changed={bedsChanged}
                    />
                    <CounterControl
                        label="ICU Slots"
                        value={icu}
                        total={totalIcu}
                        onChange={setIcu}
                        changed={icuChanged}
                    />
                </div>

                <button
                    onClick={handleSave}
                    disabled={!hasChanges || saving}
                    className={`w-full py-3 rounded-xl font-semibold text-sm tracking-wide transition-all duration-200 flex items-center justify-center gap-2 ${
                        toast?.type === "success" ? "cap-save-pulse" : ""
                    }`}
                    style={{
                        fontFamily: "'Syne', sans-serif",
                        backgroundColor: hasChanges ? "#00C853" : "#1F2937",
                        color: hasChanges ? "#0A0E1A" : "#4B5563",
                        cursor: hasChanges && !saving ? "pointer" : "not-allowed",
                        opacity: saving ? 0.7 : 1,
                    }}
                >
                    {saving ? (
                        <>
                            <RefreshCw size={15} className="cap-spin" /> Saving…
                        </>
                    ) : (
                        <>
                            <Save size={15} /> Save Changes
                        </>
                    )}
                </button>

                {toast && (
                    <div
                        className="cap-toast-in flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs"
                        style={{
                            backgroundColor:
                                toast.type === "success" ? "rgba(0,200,83,0.1)" : "rgba(255,59,59,0.1)",
                            border: `1px solid ${toast.type === "success" ? "rgba(0,200,83,0.3)" : "rgba(255,59,59,0.3)"}`,
                            color: toast.type === "success" ? "#00C853" : "#FF3B3B",
                            fontFamily: "'IBM Plex Mono', monospace",
                        }}
                    >
                        {toast.type === "success" ? (
                            <CheckCircle2 size={14} />
                        ) : (
                            <AlertCircle size={14} />
                        )}
                        {toast.msg}
                    </div>
                )}
            </div>
        </>
    );
}
