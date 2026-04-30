import { useEffect, useMemo, useRef, useState } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const VEHICLE_COLORS = ["#FF3B3B", "#00C853", "#FFD700", "#3B82F6", "#8B5CF6"];

function closestIndex(timestamps, targetMs) {
  let best = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < timestamps.length; i++) {
    const diff = Math.abs(timestamps[i] - targetMs);
    if (diff < bestDiff) { bestDiff = diff; best = i; }
  }
  return best;
}

function fmt(ms) {
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function IncidentReplayPanel({ emergency, token }) {
  const [tracks, setTracks] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scrubMs, setScrubMs] = useState(0);
  const [playing, setPlaying] = useState(false);

  const playingRef = useRef(false);
  const animRef = useRef(null);
  const lastRafRef = useRef(null);

  useEffect(() => {
    if (!emergency?._id || !token) return;
    let cancelled = false;

    const vehicleIds = (emergency.assignedVehicles || []).map((v) =>
      typeof v === "string" ? v : v._id
    );

    const fetchTimeline = fetch(`/api/command/emergencies/${emergency._id}/timeline`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then((r) => (r.ok ? r.json() : []));

    const fetchTracks = vehicleIds.map((vid) =>
      fetch(
        `/api/command/gps/track/${vid}?emergencyId=${encodeURIComponent(emergency._id)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => (data ? { vehicleId: vid, ...data } : null))
        .catch(() => null)
    );

    Promise.all([fetchTimeline, ...fetchTracks])
      .then(([tl, ...trackData]) => {
        if (cancelled) return;
        setTimeline(tl || []);
        setTracks(trackData.filter(Boolean));
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [emergency?._id, token]);

  const { startMs, endMs, totalMs, tracksNorm } = useMemo(() => {
    const all = tracks.flatMap((t) =>
      (t.timestamps || []).map((ts) => new Date(ts).getTime())
    );
    if (!all.length) return { startMs: 0, endMs: 0, totalMs: 0, tracksNorm: [] };
    const start = Math.min(...all);
    const end = Math.max(...all);
    const total = end - start || 1;
    const norm = tracks.map((t) => ({
      vehicleId: t.vehicleId,
      coordinates: t.coordinates || [],
      timestamps: (t.timestamps || []).map((ts) => new Date(ts).getTime()),
    }));
    return { startMs: start, endMs: end, totalMs: total, tracksNorm: norm };
  }, [tracks]);

  const tickEvents = useMemo(() =>
    timeline
      .filter((e) => {
        const ts = new Date(e.timestamp).getTime();
        return ts >= startMs && ts <= endMs;
      })
      .map((e) => ({
        ...e,
        pct: ((new Date(e.timestamp).getTime() - startMs) / totalMs) * 100,
      })),
    [timeline, startMs, endMs, totalMs]
  );

  // Animation loop at 10x real speed
  useEffect(() => {
    if (!playing) {
      playingRef.current = false;
      if (animRef.current) cancelAnimationFrame(animRef.current);
      lastRafRef.current = null;
      return;
    }
    playingRef.current = true;
    const step = (now) => {
      if (!playingRef.current) return;
      if (lastRafRef.current !== null) {
        const elapsed = now - lastRafRef.current;
        setScrubMs((prev) => {
          const next = prev + elapsed * 10;
          if (next >= totalMs) {
            playingRef.current = false;
            setPlaying(false);
            return totalMs;
          }
          return next;
        });
      }
      lastRafRef.current = now;
      animRef.current = requestAnimationFrame(step);
    };
    lastRafRef.current = null;
    animRef.current = requestAnimationFrame(step);
    return () => {
      playingRef.current = false;
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [playing, totalMs]);

  const currentMs = startMs + scrubMs;

  const vehiclePositions = tracksNorm
    .map((t, i) => {
      if (!t.timestamps.length) return null;
      const idx = closestIndex(t.timestamps, currentMs);
      const [lng, lat] = t.coordinates[idx];
      return { vehicleId: t.vehicleId, lat, lng, color: VEHICLE_COLORS[i % VEHICLE_COLORS.length] };
    })
    .filter(Boolean);

  const currentEvent = [...timeline]
    .filter((e) => new Date(e.timestamp).getTime() <= currentMs)
    .at(-1);

  const mapCenter =
    tracksNorm[0]?.coordinates?.[0]
      ? [tracksNorm[0].coordinates[0][1], tracksNorm[0].coordinates[0][0]]
      : [7.8731, 80.7718];

  if (loading) {
    return (
      <div className="py-6 text-center text-xs" style={{ color: "#4B5563" }}>
        Loading replay data…
      </div>
    );
  }

  if (!tracksNorm.length || !totalMs) {
    return (
      <div className="py-6 text-center text-xs" style={{ color: "#4B5563" }}>
        No GPS history recorded for this emergency
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Replay map */}
      <div
        style={{
          height: "200px",
          borderRadius: "4px",
          overflow: "hidden",
          border: "1px solid #1F2937",
        }}
      >
        <MapContainer
          center={mapCenter}
          zoom={13}
          style={{ height: "100%", width: "100%" }}
          zoomControl={false}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
          {tracksNorm.map((t, i) => (
            <Polyline
              key={t.vehicleId}
              positions={t.coordinates.map(([lng, lat]) => [lat, lng])}
              pathOptions={{
                color: VEHICLE_COLORS[i % VEHICLE_COLORS.length],
                weight: 2,
                opacity: 0.4,
                dashArray: "4 4",
              }}
            />
          ))}
          {vehiclePositions.map((vp) => (
            <CircleMarker
              key={vp.vehicleId}
              center={[vp.lat, vp.lng]}
              radius={7}
              pathOptions={{ color: vp.color, fillColor: vp.color, fillOpacity: 1, weight: 2 }}
            />
          ))}
        </MapContainer>
      </div>

      {/* Current timeline event info */}
      <div
        style={{
          minHeight: "36px",
          backgroundColor: "rgba(59,130,246,0.08)",
          border: "1px solid rgba(59,130,246,0.2)",
          borderRadius: "4px",
          padding: "8px 12px",
        }}
      >
        {currentEvent ? (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold" style={{ color: "#3B82F6" }}>
              {currentEvent.event.replace(/_/g, " ")}
            </span>
            {currentEvent.note && (
              <span className="text-xs" style={{ color: "#6B7280" }}>
                — {currentEvent.note}
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs" style={{ color: "#4B5563" }}>
            No event at this point
          </span>
        )}
      </div>

      {/* Scrubber */}
      <div>
        {/* Event tick marks */}
        <div className="relative" style={{ height: "10px", marginBottom: "4px" }}>
          {tickEvents.map((e, i) => (
            <div
              key={i}
              title={e.event}
              style={{
                position: "absolute",
                left: `${e.pct}%`,
                top: 0,
                width: "2px",
                height: "100%",
                backgroundColor: "rgba(139,92,246,0.7)",
                transform: "translateX(-50%)",
                borderRadius: "1px",
              }}
            />
          ))}
        </div>

        <input
          type="range"
          min={0}
          max={totalMs}
          step={1000}
          value={Math.round(scrubMs)}
          onChange={(e) => {
            setPlaying(false);
            setScrubMs(Number(e.target.value));
          }}
          style={{ width: "100%", accentColor: "#3B82F6", cursor: "pointer" }}
        />

        <div
          className="flex justify-between mt-1"
          style={{ fontSize: "10px", color: "#4B5563" }}
        >
          <span>{fmt(startMs)}</span>
          <span style={{ color: "#9CA3AF" }}>{fmt(currentMs)}</span>
          <span>{fmt(endMs)}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-2">
        <button
          onClick={() => setPlaying((p) => !p)}
          style={{
            flex: 1,
            padding: "8px 0",
            fontSize: "13px",
            fontWeight: 600,
            backgroundColor: playing ? "#374151" : "#3B82F6",
            color: "#F9FAFB",
            borderRadius: "4px",
            border: "none",
            cursor: "pointer",
          }}
        >
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
        <button
          onClick={() => { setPlaying(false); setScrubMs(0); }}
          style={{
            padding: "8px 16px",
            fontSize: "13px",
            fontWeight: 600,
            backgroundColor: "#1F2937",
            color: "#9CA3AF",
            borderRadius: "4px",
            border: "1px solid #374151",
            cursor: "pointer",
          }}
        >
          ↺
        </button>
      </div>
    </div>
  );
}
