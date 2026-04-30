/**
 * CommandLiveMap — central live map panel for the command center.
 *
 * Features:
 * - Dark CartoDB tile layer
 * - Vehicle markers with colored status rings, real-time position updates via refs
 * - Emergency markers colored by status (red=pending, orange=dispatching, yellow=active)
 * - Hospital circle markers colored by bed availability
 * - GPS trail polylines for selected vehicles
 * - Heatmap layer toggle (leaflet.heat)
 * - Hotspot polygon overlay toggle
 * - Incident replay scrubber for completed emergencies
 */

import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { useCommand } from "../../context/CommandContext";
import { useAuthContext } from "../../hooks/useAuthContext";

// ─── Design tokens ───────────────────────────────────────────────────────────
const colors = {
    status: {
        active: "#00C853",
        working: "#FF8C00",
        offline: "#4B5563",
        broken: "#FF3B3B",
    },
    emergency: {
        pending: "#FF3B3B",
        dispatching: "#FF8C00",
        assigned: "#FFD700",
        active: "#FFD700",
        done: "#4B5563",
        cancelled: "#4B5563",
    },
};

const DARK_TILES =
    "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Build a custom DivIcon for a vehicle with a colored status ring */
function buildVehicleIcon(status) {
    const ring = colors.status[status] || "#4B5563";
    const html = `
    <div style="
      position:relative;
      width:36px;
      height:36px;
      display:flex;
      align-items:center;
      justify-content:center;
    ">
      <!-- outer pulse ring -->
      <div style="
        position:absolute;
        inset:0;
        border-radius:50%;
        border:2.5px solid ${ring};
        box-shadow:0 0 8px ${ring}88;
        ${status === "active" || status === "working" ? "animation:cmdRingPulse 2s ease-in-out infinite;" : ""}
      "></div>
      <!-- ambulance body -->
      <div style="
        width:24px;
        height:16px;
        background:#1E2736;
        border-radius:3px;
        border:1px solid ${ring};
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:11px;
        color:${ring};
        font-weight:700;
        letter-spacing:-0.5px;
        line-height:1;
        z-index:1;
      ">🚑</div>
    </div>`;

    return L.divIcon({
        html,
        className: "",
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -20],
    });
}

/** Color for hospital circle by bed availability ratio */
function hospitalColor(available, total) {
    if (!total || total === 0) return "#4B5563";
    const ratio = available / total;
    if (ratio > 0.5) return "#00C853";
    if (ratio > 0.2) return "#FFD700";
    return "#FF3B3B";
}

/** Format seconds into "Xm Ys" */
function fmtSeconds(s) {
    if (!s && s !== 0) return "—";
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
}

// ─── Main component ───────────────────────────────────────────────────────────

const CommandLiveMap = ({ onSelectEntity }) => {
    const { user } = useAuthContext();
    const { vehicles, emergencies, hospitals } = useCommand();

    const mapRef = useRef(null);
    const mapContainerRef = useRef(null);

    // Marker registries — keyed by id string
    const vehicleMarkersRef = useRef({});   // id → L.Marker
    const emergencyMarkersRef = useRef({});  // id → L.Marker
    const hospitalMarkersRef = useRef({});   // id → L.CircleMarker

    // GPS trail layers — keyed by vehicleId
    const trailLayersRef = useRef({});

    // Heatmap layer ref
    const heatLayerRef = useRef(null);

    // Hotspot layer group ref
    const hotspotLayerRef = useRef(null);

    // Replay state
    const replayIntervalRef = useRef(null);
    const replayMarkerRef = useRef(null);

    // UI state
    const [heatmapOn, setHeatmapOn] = useState(false);
    const [hotspotsOn, setHotspotsOn] = useState(false);
    const [selectedVehicleTrail, setSelectedVehicleTrail] = useState(null); // vehicleId being trailed

    // Incident replay state
    const [replayEmergency, setReplayEmergency] = useState(null);  // the selected emergency doc
    const [replayTrack, setReplayTrack] = useState(null);          // [{lat,lng,recordedAt}]
    const [replayTimeline, setReplayTimeline] = useState([]);       // timeline events
    const [replayIndex, setReplayIndex] = useState(0);
    const [replayPlaying, setReplayPlaying] = useState(false);
    const [replayPopup, setReplayPopup] = useState(null);          // {message, lat, lng}

    const authHeaders = user?.token
        ? { Authorization: `Bearer ${user.token}` }
        : {};

    // ── Map init ──────────────────────────────────────────────────────────────
    useEffect(() => {
        if (mapRef.current || !mapContainerRef.current) return;

        const map = L.map(mapContainerRef.current, {
            center: [7.8731, 80.7718], // Sri Lanka center
            zoom: 8,
            zoomControl: false,
        });

        L.tileLayer(DARK_TILES, {
            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
            subdomains: "abcd",
            maxZoom: 19,
        }).addTo(map);

        // Custom zoom control bottom-left
        L.control.zoom({ position: "bottomleft" }).addTo(map);

        mapRef.current = map;

        // Inject pulse animation keyframes
        if (!document.getElementById("cmd-map-styles")) {
            const style = document.createElement("style");
            style.id = "cmd-map-styles";
            style.textContent = `
        @keyframes cmdRingPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.6; transform: scale(1.15); }
        }
      `;
            document.head.appendChild(style);
        }

        return () => {
            map.remove();
            mapRef.current = null;
        };
    }, []);

    // ── Vehicle markers sync ──────────────────────────────────────────────────
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        const currentIds = new Set(vehicles.map((v) => v._id));

        // Remove stale markers
        Object.entries(vehicleMarkersRef.current).forEach(([id, marker]) => {
            if (!currentIds.has(id)) {
                marker.remove();
                delete vehicleMarkersRef.current[id];
            }
        });

        // Add / update markers
        vehicles.forEach((v) => {
            const lat = v.location?.lat ?? v.location?.coordinates?.[1];
            const lng = v.location?.lng ?? v.location?.coordinates?.[0];
            if (!lat || !lng) return;

            const icon = buildVehicleIcon(v.status);

            if (vehicleMarkersRef.current[v._id]) {
                const m = vehicleMarkersRef.current[v._id];
                m.setLatLng([lat, lng]);
                m.setIcon(icon);
            } else {
                const marker = L.marker([lat, lng], { icon })
                    .addTo(map)
                    .bindTooltip(
                        `<div style="background:#111827;color:#F9FAFB;border:1px solid #1F2937;padding:4px 8px;border-radius:6px;font-size:12px;">
              <strong>${v.vin || v._id}</strong><br/>
              <span style="color:${colors.status[v.status] || "#9CA3AF"}">${v.status || "unknown"}</span>
            </div>`,
                        { permanent: false, direction: "top", className: "cmd-tooltip" }
                    );

                marker.on("click", () => {
                    if (onSelectEntity) {
                        onSelectEntity({ type: "vehicle", data: v });
                    }
                    // Fetch and draw GPS trail
                    fetchAndDrawTrail(v._id);
                    setSelectedVehicleTrail(v._id);
                });

                vehicleMarkersRef.current[v._id] = marker;
            }
        });
    }, [vehicles]);

    // ── Emergency markers sync ────────────────────────────────────────────────
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        const currentIds = new Set(emergencies.map((e) => e._id));

        // Remove stale
        Object.entries(emergencyMarkersRef.current).forEach(([id, marker]) => {
            if (!currentIds.has(id)) {
                marker.remove();
                delete emergencyMarkersRef.current[id];
            }
        });

        emergencies.forEach((em) => {
            const lat = em.location?.lat ?? em.location?.coordinates?.[1];
            const lng = em.location?.lng ?? em.location?.coordinates?.[0];
            if (!lat || !lng) return;

            const statusColor =
                colors.emergency[em.status] || "#9CA3AF";

            // Custom pin icon
            const html = `
        <div style="
          position:relative;
          width:28px;
          height:36px;
        ">
          <div style="
            position:absolute;
            top:0; left:0; right:0;
            height:26px;
            background:${statusColor};
            border-radius:50% 50% 50% 0;
            transform:rotate(-45deg);
            box-shadow:0 0 10px ${statusColor}99;
          "></div>
          <div style="
            position:absolute;
            top:5px; left:5px;
            width:16px; height:16px;
            background:#0A0E1A;
            border-radius:50%;
            z-index:1;
          "></div>
        </div>`;

            const icon = L.divIcon({
                html,
                className: "",
                iconSize: [28, 36],
                iconAnchor: [14, 36],
                popupAnchor: [0, -38],
            });

            if (emergencyMarkersRef.current[em._id]) {
                const m = emergencyMarkersRef.current[em._id];
                m.setLatLng([lat, lng]);
                m.setIcon(icon);
            } else {
                const isCompleted =
                    em.status === "done" || em.status === "cancelled";

                const marker = L.marker([lat, lng], { icon })
                    .addTo(map)
                    .bindTooltip(
                        `<div style="background:#111827;color:#F9FAFB;border:1px solid #1F2937;padding:4px 8px;border-radius:6px;font-size:12px;">
              <strong>${em.emergencyType || "Emergency"}</strong><br/>
              <span style="color:${statusColor}">${em.status || "pending"}</span>
              ${em.callerName ? `<br/><span style="color:#9CA3AF">${em.callerName}</span>` : ""}
            </div>`,
                        { permanent: false, direction: "top", className: "cmd-tooltip" }
                    );

                marker.on("click", () => {
                    if (onSelectEntity) {
                        onSelectEntity({ type: "emergency", data: em });
                    }
                    // If completed emergency — enter replay mode
                    if (isCompleted) {
                        enterReplayMode(em);
                    }
                });

                emergencyMarkersRef.current[em._id] = marker;
            }
        });
    }, [emergencies]);

    // Update emergency marker status colors when emergencies list changes
    useEffect(() => {
        emergencies.forEach((em) => {
            const marker = emergencyMarkersRef.current[em._id];
            if (!marker) return;
            const lat = em.location?.lat ?? em.location?.coordinates?.[1];
            const lng = em.location?.lng ?? em.location?.coordinates?.[0];
            if (!lat || !lng) return;
            const statusColor = colors.emergency[em.status] || "#9CA3AF";
            const html = `
        <div style="position:relative;width:28px;height:36px;">
          <div style="
            position:absolute;top:0;left:0;right:0;height:26px;
            background:${statusColor};
            border-radius:50% 50% 50% 0;
            transform:rotate(-45deg);
            box-shadow:0 0 10px ${statusColor}99;
          "></div>
          <div style="
            position:absolute;top:5px;left:5px;
            width:16px;height:16px;
            background:#0A0E1A;border-radius:50%;z-index:1;
          "></div>
        </div>`;
            marker.setIcon(
                L.divIcon({
                    html,
                    className: "",
                    iconSize: [28, 36],
                    iconAnchor: [14, 36],
                    popupAnchor: [0, -38],
                })
            );
        });
    }, [emergencies]);

    // ── Hospital markers sync ─────────────────────────────────────────────────
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        const currentIds = new Set(hospitals.map((h) => h._id));

        // Remove stale
        Object.entries(hospitalMarkersRef.current).forEach(([id, marker]) => {
            if (!currentIds.has(id)) {
                marker.remove();
                delete hospitalMarkersRef.current[id];
            }
        });

        hospitals.forEach((h) => {
            const lat = h.location?.lat;
            const lng = h.location?.long ?? h.location?.lng;
            if (!lat || !lng) return;

            const col = hospitalColor(h.availableBeds, h.totalBeds);
            const pct =
                h.totalBeds > 0
                    ? Math.round((h.availableBeds / h.totalBeds) * 100)
                    : 0;

            if (hospitalMarkersRef.current[h._id]) {
                const m = hospitalMarkersRef.current[h._id];
                m.setLatLng([lat, lng]);
                m.setStyle({ color: col, fillColor: col });
            } else {
                const marker = L.circleMarker([lat, lng], {
                    radius: 10,
                    color: col,
                    fillColor: col,
                    fillOpacity: 0.3,
                    weight: 2,
                })
                    .addTo(map)
                    .bindTooltip(
                        `<div style="background:#111827;color:#F9FAFB;border:1px solid #1F2937;padding:4px 8px;border-radius:6px;font-size:12px;">
              <strong style="color:#F9FAFB">🏥 ${h.name || "Hospital"}</strong><br/>
              <span style="color:${col}">Beds: ${h.availableBeds ?? "?"} / ${h.totalBeds ?? "?"} (${pct}%)</span><br/>
              <span style="color:#9CA3AF">ICU: ${h.availableICU ?? "?"} / ${h.totalICU ?? "?"}</span>
            </div>`,
                        { permanent: false, direction: "top", className: "cmd-tooltip" }
                    );

                marker.on("click", () => {
                    if (onSelectEntity) {
                        onSelectEntity({ type: "hospital", data: h });
                    }
                });

                hospitalMarkersRef.current[h._id] = marker;
            }
        });
    }, [hospitals]);

    // ── GPS trail fetch & draw ────────────────────────────────────────────────
    const fetchAndDrawTrail = useCallback(
        async (vehicleId) => {
            const map = mapRef.current;
            if (!map) return;

            // Remove old trail for this vehicle
            if (trailLayersRef.current[vehicleId]) {
                trailLayersRef.current[vehicleId].remove();
                delete trailLayersRef.current[vehicleId];
            }

            try {
                const start = new Date(
                    Date.now() - 30 * 60 * 1000
                ).toISOString();
                const end = new Date().toISOString();
                const res = await fetch(
                    `/api/command/gps/track/${vehicleId}?start=${start}&end=${end}`,
                    { headers: authHeaders }
                );
                if (!res.ok) return;

                const geojson = await res.json(); // { type:"LineString", coordinates:[[lng,lat],...] }
                if (
                    !geojson?.coordinates ||
                    geojson.coordinates.length < 2
                )
                    return;

                // Convert [lng,lat] → [lat,lng] for Leaflet
                const latlngs = geojson.coordinates.map(([lng, lat]) => [
                    lat,
                    lng,
                ]);

                const polyline = L.polyline(latlngs, {
                    color: colors.status.working,
                    weight: 2.5,
                    opacity: 0.55,
                    dashArray: "6 4",
                }).addTo(map);

                // Add small dots at start and end
                L.circleMarker(latlngs[0], {
                    radius: 4,
                    color: "#9CA3AF",
                    fillColor: "#9CA3AF",
                    fillOpacity: 0.8,
                    weight: 1,
                }).addTo(map);

                trailLayersRef.current[vehicleId] = L.layerGroup([polyline]).addTo(map);
            } catch (err) {
                console.error("[CommandLiveMap] Trail fetch failed:", err);
            }
        },
        [authHeaders]
    );

    // ── Heatmap toggle ────────────────────────────────────────────────────────
    const toggleHeatmap = useCallback(async () => {
        const map = mapRef.current;
        if (!map) return;

        if (heatmapOn) {
            if (heatLayerRef.current) {
                heatLayerRef.current.remove();
                heatLayerRef.current = null;
            }
            setHeatmapOn(false);
            return;
        }

        try {
            const start = new Date(
                Date.now() - 30 * 24 * 60 * 60 * 1000
            ).toISOString();
            const end = new Date().toISOString();
            const res = await fetch(
                `/api/command/gps/heatmap?start=${start}&end=${end}`,
                { headers: authHeaders }
            );
            if (!res.ok) return;
            const data = await res.json(); // [[lat, lng, intensity], ...]

            // L.heatLayer patched onto L by leaflet.heat import
            heatLayerRef.current = L.heatLayer(data, {
                radius: 22,
                blur: 16,
                maxZoom: 14,
                gradient: {
                    0.1: "#3B82F6",
                    0.4: "#8B5CF6",
                    0.7: "#FF8C00",
                    1.0: "#FF3B3B",
                },
            }).addTo(map);

            setHeatmapOn(true);
        } catch (err) {
            console.error("[CommandLiveMap] Heatmap fetch failed:", err);
        }
    }, [heatmapOn, authHeaders]);

    // ── Hotspots toggle ───────────────────────────────────────────────────────
    const toggleHotspots = useCallback(async () => {
        const map = mapRef.current;
        if (!map) return;

        if (hotspotsOn) {
            if (hotspotLayerRef.current) {
                hotspotLayerRef.current.remove();
                hotspotLayerRef.current = null;
            }
            setHotspotsOn(false);
            return;
        }

        try {
            const res = await fetch("/api/command/hotspots", {
                headers: authHeaders,
            });
            if (!res.ok) return;
            const geojson = await res.json(); // GeoJSON FeatureCollection

            hotspotLayerRef.current = L.geoJSON(geojson, {
                style: () => ({
                    color: "#FF8C00",
                    weight: 1.5,
                    fillColor: "#FF8C00",
                    fillOpacity: 0.18,
                }),
                onEachFeature: (feature, layer) => {
                    if (feature.properties?.name) {
                        layer.bindTooltip(
                            `<span style="color:#FF8C00;font-size:12px;">${feature.properties.name}</span>`,
                            { className: "cmd-tooltip" }
                        );
                    }
                },
            }).addTo(map);

            setHotspotsOn(true);
        } catch (err) {
            console.error("[CommandLiveMap] Hotspots fetch failed:", err);
        }
    }, [hotspotsOn, authHeaders]);

    // ── Incident replay ───────────────────────────────────────────────────────
    const enterReplayMode = useCallback(
        async (emergency) => {
            const map = mapRef.current;
            if (!map) return;

            // Find the first assigned vehicle for this emergency
            const vehicleId = emergency.assignedVehicles?.[0];
            if (!vehicleId) {
                console.warn("[CommandLiveMap] No assigned vehicle for replay");
                return;
            }

            try {
                const start = emergency.createdAt
                    ? new Date(emergency.createdAt).toISOString()
                    : new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
                const end = new Date().toISOString();

                const res = await fetch(
                    `/api/command/gps/track/${vehicleId}?start=${start}&end=${end}&emergencyId=${emergency._id}`,
                    { headers: authHeaders }
                );
                if (!res.ok) return;

                const geojson = await res.json();
                if (!geojson?.coordinates?.length) return;

                // Convert to [{lat,lng}] with timestamps from recordedAt if present
                const points = geojson.coordinates.map(([lng, lat], i) => ({
                    lat,
                    lng,
                    t: i, // index as scrubber position
                }));

                setReplayEmergency(emergency);
                setReplayTrack(points);
                setReplayTimeline(emergency.timeline || []);
                setReplayIndex(0);
                setReplayPlaying(false);

                // Create/move replay marker to start
                const startPt = points[0];
                if (!startPt) return;

                if (replayMarkerRef.current) {
                    replayMarkerRef.current.setLatLng([startPt.lat, startPt.lng]);
                } else {
                    replayMarkerRef.current = L.marker(
                        [startPt.lat, startPt.lng],
                        {
                            icon: L.divIcon({
                                html: `<div style="
                  width:20px;height:20px;
                  background:#8B5CF6;
                  border:2px solid #fff;
                  border-radius:50%;
                  box-shadow:0 0 10px #8B5CF6;
                "></div>`,
                                className: "",
                                iconSize: [20, 20],
                                iconAnchor: [10, 10],
                            }),
                        }
                    ).addTo(map);
                }

                // Draw the replay track as a faded line
                if (trailLayersRef.current["__replay__"]) {
                    trailLayersRef.current["__replay__"].remove();
                }
                const latlngs = points.map((p) => [p.lat, p.lng]);
                const line = L.polyline(latlngs, {
                    color: "#8B5CF6",
                    weight: 2,
                    opacity: 0.4,
                    dashArray: "4 6",
                }).addTo(map);
                trailLayersRef.current["__replay__"] = line;

                // Fit map to track
                map.fitBounds(L.latLngBounds(latlngs), { padding: [40, 40] });
            } catch (err) {
                console.error("[CommandLiveMap] Replay fetch failed:", err);
            }
        },
        [authHeaders]
    );

    // ── Replay scrubber updates marker position ───────────────────────────────
    useEffect(() => {
        if (!replayTrack || !replayMarkerRef.current) return;
        const pt = replayTrack[replayIndex];
        if (!pt) return;
        replayMarkerRef.current.setLatLng([pt.lat, pt.lng]);

        // Check if any timeline event matches this scrub position roughly
        if (replayTimeline.length > 0 && replayTrack.length > 0) {
            const ratio = replayIndex / (replayTrack.length - 1);
            const tlIdx = Math.floor(ratio * replayTimeline.length);
            const ev = replayTimeline[tlIdx];
            if (ev) {
                setReplayPopup({
                    message: ev.event?.replace(/_/g, " ") || "",
                    lat: pt.lat,
                    lng: pt.lng,
                });
            }
        }
    }, [replayIndex, replayTrack, replayTimeline]);

    // ── Auto-play replay ──────────────────────────────────────────────────────
    useEffect(() => {
        if (!replayPlaying || !replayTrack) return;

        replayIntervalRef.current = setInterval(() => {
            setReplayIndex((prev) => {
                if (prev >= replayTrack.length - 1) {
                    setReplayPlaying(false);
                    return prev;
                }
                return prev + 1;
            });
        }, 200);

        return () => clearInterval(replayIntervalRef.current);
    }, [replayPlaying, replayTrack]);

    // ── Exit replay mode ──────────────────────────────────────────────────────
    const exitReplay = useCallback(() => {
        clearInterval(replayIntervalRef.current);
        if (replayMarkerRef.current) {
            replayMarkerRef.current.remove();
            replayMarkerRef.current = null;
        }
        if (trailLayersRef.current["__replay__"]) {
            trailLayersRef.current["__replay__"].remove();
            delete trailLayersRef.current["__replay__"];
        }
        setReplayEmergency(null);
        setReplayTrack(null);
        setReplayIndex(0);
        setReplayPlaying(false);
        setReplayPopup(null);
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            clearInterval(replayIntervalRef.current);
        };
    }, []);

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className="relative w-full h-full" style={{ background: "#0A0E1A" }}>
            {/* Map container */}
            <div ref={mapContainerRef} className="absolute inset-0 z-0" />

            {/* Tooltip style override */}
            <style>{`
        .cmd-tooltip { background:transparent !important; border:none !important; box-shadow:none !important; }
        .cmd-tooltip .leaflet-tooltip-content { padding:0; }
        .leaflet-tooltip.cmd-tooltip { background:transparent; border:none; }
      `}</style>

            {/* Map controls overlay — top-left */}
            <div
                className="absolute top-3 left-3 z-10 flex flex-col gap-2"
                style={{ pointerEvents: "all" }}
            >
                {/* Heatmap toggle */}
                <MapControlButton
                    label="Heatmap"
                    active={heatmapOn}
                    onClick={toggleHeatmap}
                    icon="🔥"
                />
                {/* Hotspots toggle */}
                <MapControlButton
                    label="Hotspots"
                    active={hotspotsOn}
                    onClick={toggleHotspots}
                    icon="⚠"
                />
            </div>

            {/* Legend overlay — bottom-right (above zoom) */}
            <div
                className="absolute bottom-10 right-3 z-10 rounded-lg p-3 text-xs"
                style={{
                    background: "rgba(17,24,39,0.92)",
                    border: "1px solid #1F2937",
                    color: "#9CA3AF",
                    backdropFilter: "blur(4px)",
                    minWidth: "130px",
                }}
            >
                <div className="font-semibold mb-2" style={{ color: "#F9FAFB" }}>
                    Legend
                </div>
                {Object.entries(colors.status).map(([k, c]) => (
                    <div key={k} className="flex items-center gap-2 mb-1">
                        <span
                            className="inline-block w-2.5 h-2.5 rounded-full"
                            style={{ background: c }}
                        />
                        <span className="capitalize">{k}</span>
                    </div>
                ))}
                <div className="mt-2 pt-2" style={{ borderTop: "1px solid #1F2937" }}>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="inline-block w-4 h-1 rounded" style={{ background: "#00C853" }} />
                        <span>Hospital &gt;50%</span>
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="inline-block w-4 h-1 rounded" style={{ background: "#FFD700" }} />
                        <span>Hospital 20-50%</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="inline-block w-4 h-1 rounded" style={{ background: "#FF3B3B" }} />
                        <span>Hospital &lt;20%</span>
                    </div>
                </div>
            </div>

            {/* Incident replay panel */}
            {replayEmergency && replayTrack && (
                <div
                    className="absolute bottom-0 left-0 right-0 z-20 px-4 py-3 flex flex-col gap-2"
                    style={{
                        background: "rgba(10,14,26,0.96)",
                        borderTop: "1px solid #1F2937",
                        backdropFilter: "blur(6px)",
                    }}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <span
                                className="text-xs font-bold uppercase tracking-widest"
                                style={{ color: "#8B5CF6" }}
                            >
                                Incident Replay
                            </span>
                            <span className="text-xs" style={{ color: "#9CA3AF" }}>
                                {replayEmergency.emergencyType || "Emergency"} —{" "}
                                {replayEmergency._id}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setReplayPlaying((p) => !p)}
                                className="px-3 py-1 rounded text-xs font-semibold"
                                style={{
                                    background: replayPlaying ? "#1F2937" : "#8B5CF6",
                                    color: "#F9FAFB",
                                    border: "none",
                                    cursor: "pointer",
                                }}
                            >
                                {replayPlaying ? "Pause" : "Play"}
                            </button>
                            <button
                                onClick={exitReplay}
                                className="px-3 py-1 rounded text-xs font-semibold"
                                style={{
                                    background: "#1F2937",
                                    color: "#9CA3AF",
                                    border: "none",
                                    cursor: "pointer",
                                }}
                            >
                                Close
                            </button>
                        </div>
                    </div>

                    {/* Scrubber */}
                    <div className="flex items-center gap-3">
                        <span className="text-xs" style={{ color: "#4B5563", minWidth: "28px" }}>
                            {replayIndex}
                        </span>
                        <input
                            type="range"
                            min={0}
                            max={replayTrack.length - 1}
                            value={replayIndex}
                            onChange={(e) => {
                                setReplayPlaying(false);
                                setReplayIndex(Number(e.target.value));
                            }}
                            className="flex-1"
                            style={{ accentColor: "#8B5CF6" }}
                        />
                        <span className="text-xs" style={{ color: "#4B5563", minWidth: "28px", textAlign: "right" }}>
                            {replayTrack.length - 1}
                        </span>
                    </div>

                    {/* Current event popup text */}
                    {replayPopup && (
                        <div
                            className="text-xs px-3 py-1 rounded"
                            style={{
                                background: "#1F2937",
                                color: "#8B5CF6",
                                fontWeight: 600,
                                display: "inline-block",
                                alignSelf: "flex-start",
                                textTransform: "capitalize",
                            }}
                        >
                            {replayPopup.message}
                        </div>
                    )}

                    {/* Timeline events strip */}
                    {replayTimeline.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto pb-1">
                            {replayTimeline.map((ev, i) => {
                                const isActive =
                                    Math.floor(
                                        (replayIndex / Math.max(replayTrack.length - 1, 1)) *
                                        replayTimeline.length
                                    ) === i;
                                return (
                                    <div
                                        key={i}
                                        className="flex-shrink-0 px-2 py-0.5 rounded text-xs"
                                        style={{
                                            background: isActive ? "#8B5CF6" : "#1F2937",
                                            color: isActive ? "#fff" : "#9CA3AF",
                                            border: `1px solid ${isActive ? "#8B5CF6" : "#1F2937"}`,
                                            cursor: "pointer",
                                            whiteSpace: "nowrap",
                                        }}
                                        onClick={() => {
                                            const idx = Math.floor(
                                                (i / replayTimeline.length) *
                                                (replayTrack.length - 1)
                                            );
                                            setReplayIndex(idx);
                                            setReplayPlaying(false);
                                        }}
                                    >
                                        {(ev.event || "").replace(/_/g, " ")}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

// ─── Map control button ───────────────────────────────────────────────────────
const MapControlButton = ({ label, active, onClick, icon }) => (
    <button
        onClick={onClick}
        style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "6px 10px",
            borderRadius: "8px",
            background: active ? "rgba(139,92,246,0.85)" : "rgba(17,24,39,0.88)",
            border: `1px solid ${active ? "#8B5CF6" : "#1F2937"}`,
            color: active ? "#F9FAFB" : "#9CA3AF",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
            backdropFilter: "blur(4px)",
            boxShadow: active ? "0 0 12px rgba(139,92,246,0.4)" : "none",
            transition: "all 0.15s ease",
            whiteSpace: "nowrap",
        }}
    >
        <span>{icon}</span>
        <span>{label}</span>
    </button>
);

export default CommandLiveMap;
