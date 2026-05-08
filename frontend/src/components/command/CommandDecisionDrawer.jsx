import { useCallback, useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useCommand } from "../../context/CommandContext";
import { useAuthContext } from "../../hooks/useAuthContext";
import StatusBadge from "../ui/StatusBadge";
import TimelineEvent from "../ui/TimelineEvent";
import HospitalCapacityBar from "../ui/HospitalCapacityBar";
import { VideoObserverPanel } from "../VideoCallPanel";
import IncidentReplayPanel from "./IncidentReplayPanel";

// ─── helpers ──────────────────────────────────────────────────────────────────

function formatEta(seconds) {
    if (seconds == null) return "—";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function fmtDate(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return isNaN(d) ? "" : d.toLocaleString([], { dateStyle: "short", timeStyle: "short" });
}

/** Small confidence bar — 0-1 range */
function ConfidenceBar({ value, color = "#8B5CF6" }) {
    const pct = Math.round((value || 0) * 100);
    return (
        <div className="flex items-center gap-2">
            <div
                className="flex-1 h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: "#1F2937" }}
            >
                <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                />
            </div>
            <span className="text-xs tabular-nums font-semibold" style={{ color }}>
                {pct}%
            </span>
        </div>
    );
}

/** Score bar (0–1) with label */
function ScoreBar({ label, value }) {
    const color = value >= 0.7 ? "#00C853" : value >= 0.4 ? "#FFD700" : "#FF3B3B";
    return (
        <div className="flex flex-col gap-1">
            <div className="flex justify-between">
                <span className="text-xs" style={{ color: "#9CA3AF" }}>
                    {label}
                </span>
                <span className="text-xs font-bold tabular-nums" style={{ color }}>
                    {Math.round((value || 0) * 100)}
                </span>
            </div>
            <div
                className="h-1 rounded-full overflow-hidden"
                style={{ backgroundColor: "#1F2937" }}
            >
                <div
                    className="h-full rounded-full"
                    style={{ width: `${(value || 0) * 100}%`, backgroundColor: color }}
                />
            </div>
        </div>
    );
}

/** SVG sparkline from capacityHistory data points */
function CapacitySparkline({ history, field = "beds" }) {
    if (!history || history.length < 2) {
        return (
            <div
                className="flex items-center justify-center h-12 rounded-lg text-xs"
                style={{ backgroundColor: "#0A0E1A", color: "#4B5563" }}
            >
                Insufficient history
            </div>
        );
    }

    const recent = history.slice(-10);
    const values = recent.map((r) => (field === "beds" ? r.beds : r.icu) || 0);
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const range = max - min || 1;

    const W = 200;
    const H = 40;
    const stepX = W / (values.length - 1);

    const points = values
        .map((v, i) => {
            const x = i * stepX;
            const y = H - ((v - min) / range) * (H - 4) - 2;
            return `${x},${y}`;
        })
        .join(" ");

    const areaPoints = `0,${H} ${points} ${(values.length - 1) * stepX},${H}`;

    return (
        <div
            className="rounded-lg overflow-hidden"
            style={{ backgroundColor: "#0A0E1A", padding: "8px" }}
        >
            <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full"
                style={{ height: "40px" }}
                preserveAspectRatio="none"
            >
                <defs>
                    <linearGradient id={`grad-${field}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <polygon
                    points={areaPoints}
                    fill={`url(#grad-${field})`}
                />
                <polyline
                    points={points}
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
            </svg>
        </div>
    );
}

// ─── Section components ───────────────────────────────────────────────────────

function SectionLabel({ children }) {
    return (
        <div className="flex items-center gap-2 mb-3">
            <div
                className="h-px flex-1"
                style={{ backgroundColor: "#1F2937" }}
            />
            <span
                className="text-xs font-semibold uppercase tracking-wider flex-shrink-0"
                style={{ color: "#4B5563" }}
            >
                {children}
            </span>
            <div
                className="h-px flex-1"
                style={{ backgroundColor: "#1F2937" }}
            />
        </div>
    );
}

function InfoRow({ label, value, mono = false }) {
    return (
        <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs flex-shrink-0" style={{ color: "#4B5563" }}>
                {label}
            </span>
            <span
                className={`text-xs font-medium text-right truncate max-w-[60%] ${mono ? "font-mono" : ""}`}
                style={{ color: "#9CA3AF" }}
            >
                {value || "—"}
            </span>
        </div>
    );
}

// ─── Emergency drawer ─────────────────────────────────────────────────────────

function EmergencyDrawer({ emergency, recommendation, vehicles, token }) {
    const isDone = emergency.status === "done";
    const [overrideVehicleId, setOverrideVehicleId] = useState("");
    const [accepting, setAccepting] = useState(false);
    const [overriding, setOverriding] = useState(false);
    const [feedback, setFeedback] = useState(null); // { ok: bool, msg: string }

    const doAcceptRecommendation = async () => {
        if (!recommendation?.recommendedVehicleId) return;
        setAccepting(true);
        setFeedback(null);
        try {
            const res = await fetch(
                `/api/command/emergency/${emergency._id}/override`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        vehicleId: recommendation.recommendedVehicleId,
                    }),
                }
            );
            const data = await res.json();
            if (res.ok && data.ok) {
                setFeedback({ ok: true, msg: "Dispatch accepted" });
            } else {
                setFeedback({ ok: false, msg: data.error || "Override failed" });
            }
        } catch (err) {
            setFeedback({ ok: false, msg: "Network error: " + err.message });
        } finally {
            setAccepting(false);
        }
    };

    const doManualOverride = async () => {
        if (!overrideVehicleId) return;
        setOverriding(true);
        setFeedback(null);
        try {
            const res = await fetch(
                `/api/command/emergency/${emergency._id}/override`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ vehicleId: overrideVehicleId }),
                }
            );
            const data = await res.json();
            if (res.ok && data.ok) {
                setFeedback({ ok: true, msg: "Manual override dispatched" });
            } else {
                setFeedback({ ok: false, msg: data.error || "Override failed" });
            }
        } catch (err) {
            setFeedback({ ok: false, msg: "Network error: " + err.message });
        } finally {
            setOverriding(false);
        }
    };

    const timeline = emergency.timeline || [];
    const patients = emergency.patients || [];

    // Active vehicles for manual override dropdown
    const activeVehicles = (vehicles || []).filter(
        (v) => v.status === "active" || v.status === "working"
    );

    return (
        <div className="flex flex-col gap-5 pb-6">
            {/* Emergency overview */}
            <div
                className="p-4"
                style={{ backgroundColor: "#0A0E1A", border: "1px solid #1F2937", borderRadius: "4px" }}
            >
                <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                        <div
                            className="text-base font-bold capitalize"
                            style={{ color: "#F9FAFB" }}
                        >
                            {emergency.emergencyType || "Unknown Emergency"}
                        </div>
                        {emergency.callerName && (
                            <div className="text-xs mt-0.5" style={{ color: "#4B5563" }}>
                                Caller: {emergency.callerName}
                            </div>
                        )}
                    </div>
                    <StatusBadge status={emergency.status || "pending"} />
                </div>

                <div className="flex flex-col gap-1.5">
                    <InfoRow label="Emergency ID" value={emergency._id} mono />
                    {emergency.location && (
                        <InfoRow
                            label="Location"
                            value={
                                emergency.location.lat != null
                                    ? `${emergency.location.lat?.toFixed(4)}, ${emergency.location.lng?.toFixed(4)}`
                                    : null
                            }
                        />
                    )}
                    <InfoRow label="Created" value={fmtDate(emergency.createdAt)} />
                </div>
            </div>

            {/* Patients */}
            {patients.length > 0 && (
                <div>
                    <SectionLabel>Patients ({patients.length})</SectionLabel>
                    <div className="flex flex-col gap-2">
                        {patients.map((p, i) => (
                            <div
                                key={p._id || i}
                                className="flex items-center justify-between px-3 py-2 rounded-lg"
                                style={{
                                    backgroundColor: "#0A0E1A",
                                    border: "1px solid #1F2937",
                                }}
                            >
                                <span className="text-xs font-medium" style={{ color: "#F9FAFB" }}>
                                    {p.name || `Patient ${i + 1}`}
                                </span>
                                <StatusBadge status={p.status || "pending"} />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* AI Recommendation */}
            {recommendation ? (
                <div>
                    <SectionLabel>AI Recommendation</SectionLabel>
                    <div
                        className="overflow-hidden"
                        style={{ border: "1px solid rgba(139,92,246,0.3)", borderRadius: "4px" }}
                    >
                        {/* Header */}
                        <div
                            className="flex items-center gap-2 px-4 py-2.5"
                            style={{ backgroundColor: "rgba(139,92,246,0.1)" }}
                        >
                            <span
                                className="text-xs font-bold tracking-wider uppercase"
                                style={{ color: "#8B5CF6" }}
                            >
                                ✦ AI Engine
                            </span>
                            <div className="flex-1" />
                            <span className="text-xs" style={{ color: "#6B7280" }}>
                                Confidence
                            </span>
                            <div style={{ width: "80px" }}>
                                <ConfidenceBar value={recommendation.confidence} />
                            </div>
                        </div>

                        <div
                            className="p-4 flex flex-col gap-4"
                            style={{ backgroundColor: "#0D1220" }}
                        >
                            {/* Recommended Vehicle */}
                            <div>
                                <div
                                    className="text-xs font-semibold uppercase tracking-wider mb-2"
                                    style={{ color: "#4B5563" }}
                                >
                                    Vehicle
                                </div>
                                <div className="flex items-baseline justify-between mb-1">
                                    <span
                                        className="text-sm font-bold font-mono"
                                        style={{ color: "#F9FAFB" }}
                                    >
                                        {recommendation.recommendedVehicleId
                                            ? `...${recommendation.recommendedVehicleId.slice(-6)}`
                                            : "—"}
                                    </span>
                                    <span
                                        className="text-xs font-semibold"
                                        style={{ color: "#3B82F6" }}
                                    >
                                        ETA {formatEta(recommendation.vehicleEtaSeconds)}
                                    </span>
                                </div>
                                <ScoreBar
                                    label="Vehicle score"
                                    value={recommendation.vehicleScore}
                                />
                                {recommendation.vehicleReasoning && (
                                    <p
                                        className="text-xs mt-2 leading-relaxed"
                                        style={{ color: "#6B7280" }}
                                    >
                                        {recommendation.vehicleReasoning}
                                    </p>
                                )}
                            </div>

                            {/* Recommended Hospital */}
                            <div>
                                <div
                                    className="text-xs font-semibold uppercase tracking-wider mb-2"
                                    style={{ color: "#4B5563" }}
                                >
                                    Hospital
                                </div>
                                <div className="flex items-baseline justify-between mb-1">
                                    <span
                                        className="text-sm font-bold"
                                        style={{ color: "#F9FAFB" }}
                                    >
                                        {recommendation.recommendedHospitalId
                                            ? `...${recommendation.recommendedHospitalId.slice(-6)}`
                                            : "—"}
                                    </span>
                                    <span
                                        className="text-xs font-semibold"
                                        style={{ color: "#3B82F6" }}
                                    >
                                        ETA {formatEta(recommendation.hospitalEtaSeconds)}
                                    </span>
                                </div>
                                <ScoreBar
                                    label="Hospital score"
                                    value={recommendation.hospitalScore}
                                />
                                {recommendation.hospitalReasoning && (
                                    <p
                                        className="text-xs mt-2 leading-relaxed"
                                        style={{ color: "#6B7280" }}
                                    >
                                        {recommendation.hospitalReasoning}
                                    </p>
                                )}
                            </div>

                            {/* Actions */}
                            {feedback && (
                                <div
                                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold"
                                    style={{
                                        backgroundColor: feedback.ok
                                            ? "rgba(0,200,83,0.12)"
                                            : "rgba(255,59,59,0.12)",
                                        color: feedback.ok ? "#00C853" : "#FF3B3B",
                                        border: `1px solid ${feedback.ok ? "rgba(0,200,83,0.25)" : "rgba(255,59,59,0.25)"}`,
                                    }}
                                >
                                    {feedback.ok ? "✓" : "✗"} {feedback.msg}
                                </div>
                            )}

                            <button
                                onClick={doAcceptRecommendation}
                                disabled={accepting || !recommendation.recommendedVehicleId}
                                className="w-full py-2.5 text-sm font-bold transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                                style={{ borderRadius: "4px" }}
                                style={{
                                    backgroundColor: "#8B5CF6",
                                    color: "#F9FAFB",
                                }}
                                onMouseEnter={(e) => {
                                    if (!e.currentTarget.disabled)
                                        e.currentTarget.style.backgroundColor = "#7C3AED";
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = "#8B5CF6";
                                }}
                            >
                                {accepting ? "Dispatching…" : "Accept Recommendation"}
                            </button>
                        </div>
                    </div>

                    {/* Manual Override */}
                    <div className="mt-3">
                        <div
                            className="text-xs font-semibold mb-2"
                            style={{ color: "#4B5563" }}
                        >
                            Override Manually
                        </div>
                        <div className="flex gap-2">
                            <select
                                value={overrideVehicleId}
                                onChange={(e) => setOverrideVehicleId(e.target.value)}
                                className="flex-1 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                style={{
                                    backgroundColor: "#0A0E1A",
                                    border: "1px solid #1F2937",
                                    color: "#F9FAFB",
                                }}
                            >
                                <option value="">Select vehicle…</option>
                                {activeVehicles.map((v) => (
                                    <option key={v._id} value={v._id}>
                                        {v.vin || v.VIN || v._id.slice(-6)} — {v.status}
                                    </option>
                                ))}
                            </select>
                            <button
                                onClick={doManualOverride}
                                disabled={overriding || !overrideVehicleId}
                                className="px-4 py-2 rounded-lg text-xs font-bold transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
                                style={{
                                    backgroundColor: "#1F2937",
                                    color: "#F9FAFB",
                                    border: "1px solid #374151",
                                }}
                            >
                                {overriding ? "…" : "Override"}
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div>
                    <SectionLabel>AI Recommendation</SectionLabel>
                    <div
                        className="flex flex-col items-center justify-center py-6 gap-2"
                        style={{ borderRadius: "4px" }}
                        style={{
                            backgroundColor: "#0A0E1A",
                            border: "1px solid #1F2937",
                        }}
                    >
                        <span style={{ color: "#4B5563", fontSize: "24px" }}>✦</span>
                        <span className="text-xs" style={{ color: "#4B5563" }}>
                            No AI recommendation yet
                        </span>
                    </div>
                    {/* Manual override without AI */}
                    <div className="mt-3">
                        <div className="text-xs font-semibold mb-2" style={{ color: "#4B5563" }}>
                            Dispatch Manually
                        </div>
                        <div className="flex gap-2">
                            <select
                                value={overrideVehicleId}
                                onChange={(e) => setOverrideVehicleId(e.target.value)}
                                className="flex-1 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                style={{
                                    backgroundColor: "#0A0E1A",
                                    border: "1px solid #1F2937",
                                    color: "#F9FAFB",
                                }}
                            >
                                <option value="">Select vehicle…</option>
                                {activeVehicles.map((v) => (
                                    <option key={v._id} value={v._id}>
                                        {v.vin || v.VIN || v._id.slice(-6)} — {v.status}
                                    </option>
                                ))}
                            </select>
                            <button
                                onClick={doManualOverride}
                                disabled={overriding || !overrideVehicleId}
                                className="px-4 py-2 rounded-lg text-xs font-bold disabled:opacity-40"
                                style={{
                                    backgroundColor: "#3B82F6",
                                    color: "#F9FAFB",
                                }}
                            >
                                {overriding ? "…" : "Dispatch"}
                            </button>
                        </div>
                        {feedback && (
                            <div
                                className="mt-2 text-xs px-3 py-2 rounded-lg font-semibold"
                                style={{
                                    backgroundColor: feedback.ok
                                        ? "rgba(0,200,83,0.12)"
                                        : "rgba(255,59,59,0.12)",
                                    color: feedback.ok ? "#00C853" : "#FF3B3B",
                                }}
                            >
                                {feedback.ok ? "✓" : "✗"} {feedback.msg}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Timeline */}
            {timeline.length > 0 && (
                <div>
                    <SectionLabel>Timeline</SectionLabel>
                    <div className="flex flex-col">
                        {timeline.map((evt, i) => (
                            <TimelineEvent
                                key={i}
                                event={evt.event}
                                actor={evt.actor}
                                actorRole={evt.actorRole}
                                note={evt.note}
                                timestamp={evt.timestamp}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Incident Replay — only for completed emergencies */}
            {isDone && (
                <div>
                    <SectionLabel>Incident Replay</SectionLabel>
                    <IncidentReplayPanel emergency={emergency} token={token} />
                </div>
            )}
        </div>
    );
}

// ─── Vehicle drawer ───────────────────────────────────────────────────────────

function VehicleDrawer({ vehicle, token, activeVideoCall, onDismissVideo }) {
    const [gpsTrack, setGpsTrack] = useState(null);
    const [trackLoading, setTrackLoading] = useState(false);

    useEffect(() => {
        if (!vehicle?._id || !token) return;
        let cancelled = false;
        setTrackLoading(true);

        const end = new Date().toISOString();
        const start = new Date(Date.now() - 30 * 60 * 1000).toISOString();

        fetch(
            `/api/command/gps/track/${vehicle._id}?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`,
            { headers: { Authorization: `Bearer ${token}` } }
        )
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
                if (!cancelled) setGpsTrack(data);
            })
            .catch(() => {
                if (!cancelled) setGpsTrack(null);
            })
            .finally(() => {
                if (!cancelled) setTrackLoading(false);
            });

        return () => { cancelled = true; };
    }, [vehicle?._id, token]);

    const inventory = vehicle.inventory || [];
    const lowItems = inventory.filter(
        (item) =>
            typeof item.quantity === "number" &&
            typeof item.minRequired === "number" &&
            item.quantity < item.minRequired
    );

    // Build track polyline from LineString coordinates [[lng,lat], ...]
    const trackPositions =
        gpsTrack?.coordinates?.map(([lng, lat]) => [lat, lng]) || [];

    // Center on latest position or vehicle location
    const mapCenter =
        trackPositions.length > 0
            ? trackPositions[trackPositions.length - 1]
            : vehicle.location?.lat != null
            ? [vehicle.location.lat, vehicle.location.lng]
            : [7.8731, 80.7718];

    const showVideo =
        activeVideoCall &&
        activeVideoCall.vehicleId === vehicle._id;

    return (
        <div className="flex flex-col gap-5 pb-6">
            {/* Live video feed from paramedic */}
            {showVideo && (
                <div>
                    <SectionLabel>Live Video Feed</SectionLabel>
                    <VideoObserverPanel
                        remotePeerId={activeVideoCall.peerId}
                        onClose={onDismissVideo}
                    />
                </div>
            )}

            {/* Vehicle overview */}
            <div
                className="p-4"
                style={{ backgroundColor: "#0A0E1A", border: "1px solid #1F2937", borderRadius: "4px" }}
            >
                <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                        <div
                            className="text-base font-bold font-mono"
                            style={{ color: "#F9FAFB" }}
                        >
                            {vehicle.vin || vehicle.VIN || "No VIN"}
                        </div>
                        {vehicle.depot && (
                            <div className="text-xs mt-0.5" style={{ color: "#4B5563" }}>
                                Depot: {vehicle.depot?.name || vehicle.depot}
                            </div>
                        )}
                    </div>
                    <StatusBadge status={vehicle.status || "offline"} />
                </div>

                <div className="flex flex-col gap-1.5">
                    <InfoRow
                        label="Driver"
                        value={vehicle.driverName || vehicle.driver?.name}
                    />
                    <InfoRow
                        label="Paramedic"
                        value={vehicle.paramedicName || vehicle.paramedic?.name}
                    />
                    <InfoRow
                        label="Last seen"
                        value={vehicle.lastSeen ? fmtDate(vehicle.lastSeen) : null}
                    />
                    {vehicle.location?.lat != null && (
                        <InfoRow
                            label="GPS"
                            value={`${vehicle.location.lat?.toFixed(4)}, ${vehicle.location.lng?.toFixed(4)}`}
                        />
                    )}
                </div>
            </div>

            {/* Inventory checklist */}
            <div>
                <SectionLabel>Inventory</SectionLabel>
                {inventory.length === 0 ? (
                    <div
                        className="flex items-center justify-center py-4 rounded-lg text-xs"
                        style={{
                            backgroundColor: "#0A0E1A",
                            border: "1px solid #1F2937",
                            color: "#4B5563",
                        }}
                    >
                        No inventory data
                    </div>
                ) : (
                    <div className="flex flex-col gap-1.5">
                        {inventory.map((item, i) => {
                            const isLow =
                                typeof item.quantity === "number" &&
                                typeof item.minRequired === "number" &&
                                item.quantity < item.minRequired;
                            return (
                                <div
                                    key={i}
                                    className="flex items-center justify-between px-3 py-2 rounded-lg"
                                    style={{
                                        backgroundColor: isLow
                                            ? "rgba(255,59,59,0.06)"
                                            : "#0A0E1A",
                                        border: isLow
                                            ? "1px solid rgba(255,59,59,0.25)"
                                            : "1px solid #1F2937",
                                    }}
                                >
                                    <div className="flex items-center gap-2 min-w-0">
                                        {isLow ? (
                                            <span style={{ color: "#FF3B3B", fontSize: "10px" }}>
                                                ▲
                                            </span>
                                        ) : (
                                            <span style={{ color: "#00C853", fontSize: "10px" }}>
                                                ✓
                                            </span>
                                        )}
                                        <span
                                            className="text-xs font-medium truncate"
                                            style={{
                                                color: isLow ? "#F9FAFB" : "#9CA3AF",
                                            }}
                                        >
                                            {item.itemName}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        <span
                                            className="text-xs tabular-nums font-semibold"
                                            style={{
                                                color: isLow ? "#FF3B3B" : "#6B7280",
                                            }}
                                        >
                                            {item.quantity}/{item.minRequired}{" "}
                                            <span style={{ color: "#4B5563", fontWeight: 400 }}>
                                                {item.unit}
                                            </span>
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                {lowItems.length > 0 && (
                    <div
                        className="mt-2 flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold"
                        style={{
                            backgroundColor: "rgba(255,59,59,0.08)",
                            color: "#FF3B3B",
                            border: "1px solid rgba(255,59,59,0.2)",
                        }}
                    >
                        ▲ {lowItems.length} item{lowItems.length !== 1 ? "s" : ""} below minimum
                    </div>
                )}
            </div>

            {/* GPS track mini-map */}
            <div>
                <SectionLabel>GPS Track (last 30 min)</SectionLabel>
                <div
                    className="overflow-hidden"
                    style={{ borderRadius: "4px" }}
                    style={{
                        height: "180px",
                        border: "1px solid #1F2937",
                    }}
                >
                    {trackLoading ? (
                        <div
                            className="flex items-center justify-center h-full text-xs"
                            style={{ backgroundColor: "#0A0E1A", color: "#4B5563" }}
                        >
                            Loading track…
                        </div>
                    ) : (
                        <MapContainer
                            center={mapCenter}
                            zoom={13}
                            style={{ height: "100%", width: "100%" }}
                            zoomControl={false}
                            attributionControl={false}
                        >
                            <TileLayer
                                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                            />
                            {trackPositions.length > 1 && (
                                <Polyline
                                    positions={trackPositions}
                                    pathOptions={{ color: "#3B82F6", weight: 2.5, opacity: 0.8 }}
                                />
                            )}
                        </MapContainer>
                    )}
                </div>
                {!trackLoading && trackPositions.length === 0 && (
                    <div className="mt-1 text-xs text-center" style={{ color: "#4B5563" }}>
                        No GPS history in last 30 minutes
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Hospital drawer ──────────────────────────────────────────────────────────

function HospitalDrawer({ hospital }) {
    return (
        <div className="flex flex-col gap-5 pb-6">
            {/* Overview */}
            <div
                className="p-4"
                style={{ backgroundColor: "#0A0E1A", border: "1px solid #1F2937", borderRadius: "4px" }}
            >
                <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                        <div className="text-base font-bold" style={{ color: "#F9FAFB" }}>
                            {hospital.name || "Hospital"}
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: "#4B5563" }}>
                            {hospital.city || ""}
                        </div>
                    </div>
                    {hospital.Emergency_Unit && (
                        <span
                            className="px-2 py-0.5 rounded text-xs font-bold"
                            style={{
                                backgroundColor: "rgba(255,59,59,0.15)",
                                color: "#FF3B3B",
                                border: "1px solid rgba(255,59,59,0.3)",
                            }}
                        >
                            Emergency Unit
                        </span>
                    )}
                </div>

                {/* Capacity bars */}
                <div className="flex flex-col gap-3">
                    <HospitalCapacityBar
                        available={hospital.availableBeds}
                        total={hospital.totalBeds}
                        label="General Beds"
                    />
                    <HospitalCapacityBar
                        available={hospital.availableICU}
                        total={hospital.totalICU}
                        label="ICU Beds"
                    />
                </div>

                {/* Detailed numbers */}
                <div
                    className="mt-4 pt-4 flex flex-col gap-1.5"
                    style={{ borderTop: "1px solid #1F2937" }}
                >
                    <InfoRow label="Total Beds" value={hospital.totalBeds} />
                    <InfoRow label="Available Beds" value={hospital.availableBeds} />
                    <InfoRow label="Total ICU" value={hospital.totalICU} />
                    <InfoRow label="Available ICU" value={hospital.availableICU} />
                    <InfoRow
                        label="Incoming Patients"
                        value={
                            hospital.incomingPatients > 0
                                ? `${hospital.incomingPatients} queued`
                                : "None"
                        }
                    />
                </div>
            </div>

            {/* Capacity trend sparklines */}
            {hospital.capacityHistory && hospital.capacityHistory.length > 0 && (
                <div>
                    <SectionLabel>Capacity Trend (last 10)</SectionLabel>
                    <div className="flex flex-col gap-3">
                        <div>
                            <div
                                className="text-xs mb-1.5"
                                style={{ color: "#4B5563" }}
                            >
                                Bed availability
                            </div>
                            <CapacitySparkline
                                history={hospital.capacityHistory}
                                field="beds"
                            />
                        </div>
                        <div>
                            <div
                                className="text-xs mb-1.5"
                                style={{ color: "#4B5563" }}
                            >
                                ICU availability
                            </div>
                            <CapacitySparkline
                                history={hospital.capacityHistory}
                                field="icu"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Main drawer ──────────────────────────────────────────────────────────────

const DRAWER_WIDTH = 420;

/**
 * CommandDecisionDrawer — right-side slide-in panel.
 * Renders in emergency / vehicle / hospital mode based on selectedEntity.
 */
const CommandDecisionDrawer = () => {
    const {
        selectedEntity,
        setSelectedEntity,
        emergencies,
        vehicles,
        hospitals,
        recommendations,
        activeVideoCall,
        dismissVideoCall,
    } = useCommand();
    const { user } = useAuthContext();

    const drawerRef = useRef(null);
    const open = !!selectedEntity;

    // Close on Escape key
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape" && open) setSelectedEntity(null);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, setSelectedEntity]);

    // Resolve entity data
    const emergency =
        selectedEntity?.type === "emergency"
            ? emergencies.find((e) => e._id === selectedEntity.id)
            : null;

    const vehicle =
        selectedEntity?.type === "vehicle"
            ? vehicles.find((v) => v._id === selectedEntity.id)
            : null;

    const hospital =
        selectedEntity?.type === "hospital"
            ? hospitals.find((h) => h._id === selectedEntity.id)
            : null;

    // Get AI recommendation for this emergency
    const recommendation =
        emergency
            ? recommendations.find((r) => r.emergencyId === emergency._id) || null
            : null;

    // Drawer title
    let drawerTitle = "";
    if (selectedEntity?.type === "emergency") drawerTitle = "Emergency Details";
    else if (selectedEntity?.type === "vehicle") drawerTitle = "Vehicle Details";
    else if (selectedEntity?.type === "hospital") drawerTitle = "Hospital Details";

    return (
        <>
            {/* Backdrop overlay (subtle, doesn't block map) */}
            {open && (
                <div
                    className="absolute inset-0 pointer-events-none z-40"
                    style={{
                        background:
                            "linear-gradient(to left, rgba(0,0,0,0.35) 0%, transparent 40%)",
                    }}
                />
            )}

            {/* Drawer panel */}
            <div
                ref={drawerRef}
                className="absolute top-0 right-0 h-full z-50 flex flex-col"
                style={{
                    width: `${DRAWER_WIDTH}px`,
                    backgroundColor: "#111827",
                    borderLeft: "1px solid #1F2937",
                    transform: open ? "translateX(0)" : `translateX(${DRAWER_WIDTH}px)`,
                    transition: "transform 250ms ease-out",
                    boxShadow: open ? "-8px 0 32px rgba(0,0,0,0.5)" : "none",
                }}
            >
                {/* Drawer header */}
                <div
                    className="flex items-center justify-between px-5 py-4 flex-shrink-0"
                    style={{ borderBottom: "1px solid #1F2937" }}
                >
                    <div className="flex items-center gap-2.5">
                        {selectedEntity?.type === "emergency" && (
                            <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: "#FF3B3B" }}
                            />
                        )}
                        {selectedEntity?.type === "vehicle" && (
                            <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: "#00C853" }}
                            />
                        )}
                        {selectedEntity?.type === "hospital" && (
                            <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: "#3B82F6" }}
                            />
                        )}
                        <h2
                            className="text-sm font-semibold"
                            style={{ color: "#F9FAFB" }}
                        >
                            {drawerTitle}
                        </h2>
                    </div>

                    <button
                        onClick={() => setSelectedEntity(null)}
                        className="flex items-center justify-center w-7 h-7 rounded-lg text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        style={{
                            backgroundColor: "#1F2937",
                            color: "#9CA3AF",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = "#374151";
                            e.currentTarget.style.color = "#F9FAFB";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = "#1F2937";
                            e.currentTarget.style.color = "#9CA3AF";
                        }}
                        aria-label="Close drawer"
                    >
                        ✕
                    </button>
                </div>

                {/* Scrollable content */}
                <div
                    className="flex-1 overflow-y-auto min-h-0 px-5 pt-5"
                    style={{ scrollbarWidth: "thin", scrollbarColor: "#1F2937 transparent" }}
                >
                    {/* Emergency mode */}
                    {selectedEntity?.type === "emergency" &&
                        (emergency ? (
                            <EmergencyDrawer
                                emergency={emergency}
                                recommendation={recommendation}
                                vehicles={vehicles}
                                token={user?.token}
                            />
                        ) : (
                            <div className="text-xs py-8 text-center" style={{ color: "#4B5563" }}>
                                Emergency not found
                            </div>
                        ))}

                    {/* Vehicle mode */}
                    {selectedEntity?.type === "vehicle" &&
                        (vehicle ? (
                            <VehicleDrawer
                                vehicle={vehicle}
                                token={user?.token}
                                activeVideoCall={activeVideoCall}
                                onDismissVideo={dismissVideoCall}
                            />
                        ) : (
                            <div className="text-xs py-8 text-center" style={{ color: "#4B5563" }}>
                                Vehicle not found
                            </div>
                        ))}

                    {/* Hospital mode */}
                    {selectedEntity?.type === "hospital" &&
                        (hospital ? (
                            <HospitalDrawer hospital={hospital} />
                        ) : (
                            <div className="text-xs py-8 text-center" style={{ color: "#4B5563" }}>
                                Hospital not found
                            </div>
                        ))}
                </div>
            </div>
        </>
    );
};

export default CommandDecisionDrawer;
