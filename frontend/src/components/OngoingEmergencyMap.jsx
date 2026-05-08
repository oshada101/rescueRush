import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";
import "leaflet-routing-machine";
import { useEffect, useRef, useState } from "react";
import { useVehicleContext } from "../hooks/useVehicleContext";

const C = {
  panel: "rgba(11,14,23,0.92)",
  card: "#1A2035",
  border: "#252E45",
  primary: "#F0F4FF",
  secondary: "#8FA3C0",
  muted: "#4E6080",
  blue: "#3B82F6",
  green: "#10B981",
  amber: "#F59E0B",
};

function formatDist(meters) {
  if (meters >= 1000) return (meters / 1000).toFixed(1) + " km";
  return Math.round(meters) + " m";
}

function formatTime(seconds) {
  const m = Math.round(seconds / 60);
  if (m < 60) return m + " min";
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

const TURN_TYPES = {
  Straight:         "straight",
  SlightRight:      "slight-right",
  Right:            "right",
  SharpRight:       "sharp-right",
  TurnAround:       "u-turn",
  SharpLeft:        "sharp-left",
  Left:             "left",
  SlightLeft:       "slight-left",
  Roundabout:       "roundabout",
  WaypointReached:  "waypoint",
  StartAt:          "start",
  DestinationReached: "dest",
};

function TurnArrow({ type, size = 16 }) {
  const s = { width: size, height: size, display: "block" };
  const sw = 2.2;

  if (type === "straight") return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="19" x2="12" y2="5"/>
      <polyline points="5 12 12 5 19 12"/>
    </svg>
  );
  if (type === "right" || type === "slight-right") return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  );
  if (type === "left" || type === "slight-left") return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  );
  if (type === "sharp-right") return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 19V9h6M15 5l4 4-4 4"/>
    </svg>
  );
  if (type === "sharp-left") return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 19V9H9M9 5L5 9l4 4"/>
    </svg>
  );
  if (type === "u-turn") return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 7A5 5 0 007 7v10"/>
      <polyline points="4 14 7 17 10 14"/>
    </svg>
  );
  if (type === "roundabout") return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/>
      <polyline points="16 8 20 8 20 12"/>
    </svg>
  );
  if (type === "dest") return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>
  );
  if (type === "start") return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8"/>
      <polyline points="12 8 16 12 12 16"/>
      <line x1="8" y1="12" x2="16" y2="12"/>
    </svg>
  );
  return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  );
}

function DirectionsPanel({ steps, totalDist, totalTime, collapsed, onToggle }) {
  const listRef = useRef(null);

  return (
    <div style={{
      position: "absolute",
      top: 12,
      right: 12,
      zIndex: 500,
      width: 260,
      fontFamily: "'DM Mono', monospace",
      animation: "dir-slide-in 0.35s cubic-bezier(0.22,1,0.36,1) both",
      pointerEvents: "auto",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@700;800&display=swap');
        @keyframes dir-slide-in { from{opacity:0;transform:translateX(16px)} to{opacity:1;transform:translateX(0)} }
        .dir-step:not(:last-child) { border-bottom: 1px solid ${C.border}; }
        .dir-step { transition: background 0.12s; }
        .dir-step:hover { background: rgba(59,130,246,0.06) !important; }
        .dir-toggle:hover { background: rgba(59,130,246,0.1) !important; }
        ::-webkit-scrollbar { width: 0; }
      `}</style>

      {/* Header bar */}
      <div
        className="dir-toggle"
        onClick={onToggle}
        style={{
          background: C.panel,
          border: `1px solid ${C.border}`,
          borderRadius: collapsed ? 12 : "12px 12px 0 0",
          borderBottom: collapsed ? undefined : `1px solid ${C.border}`,
          padding: "10px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          cursor: "pointer",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          userSelect: "none",
          transition: "background 0.12s",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* ETA chip */}
          <div style={{
            background: `${C.blue}20`,
            border: `1px solid ${C.blue}40`,
            borderRadius: 8,
            padding: "3px 10px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: C.blue, lineHeight: 1.1 }}>
              {totalTime ?? "—"}
            </span>
            <span style={{ fontSize: 8, color: C.muted, letterSpacing: "0.1em", marginTop: 1 }}>ETA</span>
          </div>

          {/* Distance */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: C.primary, lineHeight: 1 }}>
              {totalDist ?? "—"}
            </div>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: "0.1em", marginTop: 2 }}>
              {steps.length} TURNS
            </div>
          </div>
        </div>

        {/* Chevron */}
        <svg
          width="14" height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke={C.muted}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transition: "transform 0.2s", transform: collapsed ? "rotate(0deg)" : "rotate(180deg)", flexShrink: 0 }}
        >
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </div>

      {/* Steps list */}
      {!collapsed && (
        <div
          ref={listRef}
          style={{
            background: C.panel,
            border: `1px solid ${C.border}`,
            borderTop: "none",
            borderRadius: "0 0 12px 12px",
            maxHeight: 320,
            overflowY: "auto",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
          }}
        >
          {steps.map((step, i) => {
            const turnType = TURN_TYPES[step.type] ?? "straight";
            const isFirst = i === 0;
            const isLast = i === steps.length - 1;
            const accent = isLast ? C.green : isFirst ? C.blue : C.secondary;

            return (
              <div
                key={i}
                className="dir-step"
                style={{
                  padding: "9px 12px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                }}
              >
                {/* Icon */}
                <div style={{
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  background: accent + "18",
                  border: `1px solid ${accent}30`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: accent,
                  flexShrink: 0,
                  marginTop: 1,
                }}>
                  <TurnArrow type={turnType} size={13} />
                </div>

                {/* Text */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 11,
                    color: isFirst || isLast ? C.primary : C.secondary,
                    lineHeight: 1.35,
                    fontWeight: isFirst || isLast ? 600 : 400,
                    wordBreak: "break-word",
                  }}>
                    {step.text}
                  </div>
                  {step.distance > 0 && (
                    <div style={{
                      fontSize: 9,
                      color: C.muted,
                      letterSpacing: "0.1em",
                      marginTop: 3,
                      fontWeight: 500,
                    }}>
                      {formatDist(step.distance)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const vehicleDivIcon = () => L.divIcon({
  className: "",
  iconSize: [52, 52],
  iconAnchor: [26, 26],
  html: `
    <div class="amb-marker">
      <div class="amb-ring amb-ring-1"></div>
      <div class="amb-ring amb-ring-2"></div>
      <div class="amb-shell">
        <img src="/assets/ambulance_icon.png" class="amb-img" />
      </div>
    </div>
  `,
});

const destDivIcon = () => L.divIcon({
  className: "",
  iconSize: [32, 40],
  iconAnchor: [16, 40],
  html: `
    <div class="dest-pin">
      <div class="dest-glow"></div>
      <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 0C7.163 0 0 7.163 0 16c0 10.5 16 24 16 24S32 26.5 32 16C32 7.163 24.837 0 16 0z" fill="#EF4444"/>
        <path d="M16 0C7.163 0 0 7.163 0 16c0 10.5 16 24 16 24S32 26.5 32 16C32 7.163 24.837 0 16 0z" fill="url(#pin-grad)"/>
        <circle cx="16" cy="16" r="7" fill="white" fill-opacity="0.95"/>
        <line x1="16" y1="12" x2="16" y2="20" stroke="#EF4444" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="12" y1="16" x2="20" y2="16" stroke="#EF4444" stroke-width="2.5" stroke-linecap="round"/>
        <defs>
          <linearGradient id="pin-grad" x1="0" y1="0" x2="32" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FF6B6B"/>
            <stop offset="100%" stop-color="#C0392B"/>
          </linearGradient>
        </defs>
      </svg>
    </div>
  `,
});

const OngoingEmergencyMap = ({
  destinationPosition,
  routeIndex,
  noOfRoutes,
  setNoOfRoutes,
}) => {
  const { location } = useVehicleContext();
  const mapRef = useRef(null);
  const routingRef = useRef(null);
  const lineOneRef = useRef(null);
  const lineTwoRef = useRef(null);
  const vehicleMarkerRef = useRef(null);
  const destMarkerRef = useRef(null);

  const [steps, setSteps] = useState([]);
  const [totalDist, setTotalDist] = useState(null);
  const [totalTime, setTotalTime] = useState(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (mapRef.current) return;

    mapRef.current = L.map("ongoing-map");

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="http://osm.org/copyright">OpenStreetMap</a>',
    }).addTo(mapRef.current);

    routingRef.current = L.Routing.control({
      show: false,
      collapsible: false,
      createMarker: () => null,
      lineOptions: { addWaypoints: false, styles: [] },
    }).addTo(mapRef.current);

    routingRef.current.on("routesfound", (e) => {
      const routes = e.routes;
      setNoOfRoutes(routes.length);
      removeRouteLines();

      lineOneRef.current = new L.Routing.Line(routes[0], {
        styles: [{ color: "#3B82F6", weight: 5, opacity: 0.85 }],
        addWaypoints: false,
        routeWhileDragging: false,
      });

      if (routes.length > 1) {
        lineTwoRef.current = new L.Routing.Line(routes[1], {
          styles: [{ color: "#3B82F6", weight: 5, opacity: 0.85 }],
          addWaypoints: false,
          routeWhileDragging: false,
        });
      }

      displayRoute();

      // Extract directions from active route
      const active = routes[routeIndex] ?? routes[0];
      if (active) {
        setTotalDist(formatDist(active.summary.totalDistance));
        setTotalTime(formatTime(active.summary.totalTime));
        setSteps(
          (active.instructions ?? []).map((ins) => ({
            text: ins.text,
            type: ins.type,
            distance: ins.distance ?? 0,
          }))
        );
      }
    });

    return () => {
      vehicleMarkerRef.current = null;
      destMarkerRef.current = null;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!location || !mapRef.current) return;

    const latlng = L.latLng(location.lat, location.lng);
    mapRef.current.setView(latlng, 18);

    if (vehicleMarkerRef.current) {
      vehicleMarkerRef.current.setLatLng(latlng);
    } else {
      vehicleMarkerRef.current = L.marker(latlng, { icon: vehicleDivIcon(), zIndexOffset: 1000 })
        .addTo(mapRef.current);
    }

    if (!destinationPosition) return;
    routingRef.current.setWaypoints([latlng, L.latLng(destinationPosition.lat, destinationPosition.lng)]);
  }, [location]);

  useEffect(() => {
    if (!routingRef.current || !destinationPosition || !location) return;

    const destLatLng = L.latLng(destinationPosition.lat, destinationPosition.lng);

    if (destMarkerRef.current) {
      destMarkerRef.current.setLatLng(destLatLng);
    } else {
      destMarkerRef.current = L.marker(destLatLng, { icon: destDivIcon(), zIndexOffset: 900 })
        .addTo(mapRef.current);
    }

    routingRef.current.setWaypoints([
      L.latLng(location.lat, location.lng),
      destLatLng,
    ]);
  }, [destinationPosition]);

  useEffect(() => {
    if (!routingRef.current) return;
    displayRoute();
  }, [routeIndex]);

  const displayRoute = () => {
    if (!mapRef.current) return;
    removeRouteLines();
    if (noOfRoutes === 1) {
      if (lineOneRef.current && !mapRef.current.hasLayer(lineOneRef.current))
        lineOneRef.current.addTo(mapRef.current);
      return;
    }
    if (routeIndex === 0) {
      if (lineOneRef.current && !mapRef.current.hasLayer(lineOneRef.current))
        lineOneRef.current.addTo(mapRef.current);
    } else {
      if (lineTwoRef.current && !mapRef.current.hasLayer(lineTwoRef.current))
        lineTwoRef.current.addTo(mapRef.current);
    }
  };

  const removeRouteLines = () => {
    if (lineOneRef.current && mapRef.current?.hasLayer(lineOneRef.current))
      lineOneRef.current.remove();
    if (lineTwoRef.current && mapRef.current?.hasLayer(lineTwoRef.current))
      lineTwoRef.current.remove();
  };

  return (
    <div style={{ position: "relative", height: "100%", width: "100%" }}>
      <style>{`
        .leaflet-routing-container { display: none !important; }
        .leaflet-routing-alt { display: none !important; }

        /* Vehicle marker */
        .amb-marker {
          position: relative;
          width: 52px;
          height: 52px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .amb-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 2px solid rgba(59,130,246,0.6);
          animation: amb-pulse 2s ease-out infinite;
        }
        .amb-ring-2 {
          animation-delay: 1s;
        }
        @keyframes amb-pulse {
          0%   { transform: scale(0.7); opacity: 0.8; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        .amb-shell {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: #1A2035;
          border: 2.5px solid #3B82F6;
          box-shadow: 0 0 12px rgba(59,130,246,0.5), 0 2px 8px rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          position: relative;
          z-index: 1;
        }
        .amb-img {
          width: 26px;
          height: auto;
          object-fit: contain;
          filter: brightness(1.1);
        }

        /* Destination pin */
        .dest-pin {
          position: relative;
          width: 32px;
          height: 40px;
          filter: drop-shadow(0 4px 8px rgba(239,68,68,0.5));
          animation: dest-bounce 2.4s ease-in-out infinite;
        }
        @keyframes dest-bounce {
          0%, 100% { transform: translateY(0); }
          50%       { transform: translateY(-4px); }
        }
        .dest-glow {
          position: absolute;
          bottom: -4px;
          left: 50%;
          transform: translateX(-50%);
          width: 14px;
          height: 5px;
          background: rgba(239,68,68,0.35);
          border-radius: 50%;
          filter: blur(3px);
          animation: dest-shadow 2.4s ease-in-out infinite;
        }
        @keyframes dest-shadow {
          0%, 100% { transform: translateX(-50%) scale(1);   opacity: 0.6; }
          50%       { transform: translateX(-50%) scale(0.7); opacity: 0.3; }
        }
      `}</style>

      <div id="ongoing-map" style={{ height: "100%", width: "100%" }} />

      <DirectionsPanel
        steps={steps}
        totalDist={totalDist}
        totalTime={totalTime}
        collapsed={collapsed}
        onToggle={() => setCollapsed((v) => !v)}
      />
    </div>
  );
};

export default OngoingEmergencyMap;
