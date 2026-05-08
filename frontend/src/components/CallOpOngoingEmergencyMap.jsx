import { useEffect, useRef, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";
import "leaflet-routing-machine";
import { useCallopContext } from "../hooks/useCallopContext";
import { mapTiles } from "../styles/designTokens";
import ambulanceImage from "/assets/ambulance_icon.png";

const vehicleIcon = new L.Icon({
    iconUrl: ambulanceImage,
    iconSize: [40, 28],
    iconAnchor: [20, 14],
    popupAnchor: [0, -20],
});

const patientIcon = L.divIcon({
    className: "",
    html: `<div style="
        width:18px;height:18px;border-radius:50%;
        background:#FF3B3B;border:2px solid #fff;
        box-shadow:0 0 0 0 rgba(255,59,59,0.6);
        animation:callop-ping 1.5s ease-out infinite;
    "></div>
    <style>
        @keyframes callop-ping {
            0%  { box-shadow: 0 0 0 0 rgba(255,59,59,0.6); }
            70% { box-shadow: 0 0 0 10px rgba(255,59,59,0); }
            100%{ box-shadow: 0 0 0 0 rgba(255,59,59,0); }
        }
    </style>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
});

function FitBounds({ vehiclePos, patientPos }) {
    const map = useMap();
    const fittedRef = useRef(false);

    useEffect(() => {
        if (!vehiclePos || !patientPos) return;
        if (fittedRef.current) return;
        fittedRef.current = true;
        const bounds = L.latLngBounds(
            [vehiclePos.lat, vehiclePos.lng],
            [patientPos.lat, patientPos.lng]
        );
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 16, animate: true });
    }, [vehiclePos, patientPos, map]);

    return null;
}

function FollowVehicle({ vehiclePos }) {
    const map = useMap();
    const prevPos = useRef(null);

    useEffect(() => {
        if (!vehiclePos) return;
        // Only pan after first position is established
        if (prevPos.current) {
            map.panTo([vehiclePos.lat, vehiclePos.lng], { animate: true, duration: 0.8 });
        }
        prevPos.current = vehiclePos;
    }, [vehiclePos?.lat, vehiclePos?.lng, map]);

    return null;
}

function FlyToPatient({ patientPos }) {
    const map = useMap();
    const didFly = useRef(false);

    useEffect(() => {
        if (!patientPos || didFly.current) return;
        didFly.current = true;
        map.flyTo([patientPos.lat, patientPos.lng], 14, { duration: 1.2 });
    }, [patientPos, map]);

    return null;
}

function RoutingControl({ from, to }) {
    const map = useMap();
    const controlRef = useRef(null);

    useEffect(() => {
        if (!from || !to) return;

        if (controlRef.current) {
            map.removeControl(controlRef.current);
            controlRef.current = null;
        }

        try {
            controlRef.current = L.Routing.control({
                waypoints: [
                    L.latLng(from.lat, from.lng),
                    L.latLng(to.lat, to.lng),
                ],
                router: L.Routing.osrmv1({
                    serviceUrl: "http://localhost:5000/route/v1",
                }),
                lineOptions: {
                    styles: [{ color: "#3B82F6", weight: 3, opacity: 0.85 }],
                    extendToWaypoints: false,
                    missingRouteTolerance: 0,
                },
                addWaypoints: false,
                routeWhileDragging: false,
                show: false,
                createMarker: () => null,
                fitSelectedRoutes: false,
            }).addTo(map);
        } catch (e) {
            void e;
        }

        return () => {
            if (controlRef.current) {
                try { map.removeControl(controlRef.current); } catch (e) { void e; }
                controlRef.current = null;
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, from?.lat, from?.lng, to?.lat, to?.lng]);

    return null;
}

const DEFAULT_CENTER = [7.8731, 80.7718];
const DEFAULT_ZOOM = 12;

const CallOpOngoingEmergencyMap = () => {
    const { currentEmergency, vehicleLocations } = useCallopContext();
    const [followVehicle, setFollowVehicle] = useState(false);

    const coords = currentEmergency?.location?.coordinates;
    const patientPos = coords ? { lat: coords[1], lng: coords[0] } : null;

    const assignedVehicleId = currentEmergency?.patients
        ?.find((p) => p.vehicle?._id)
        ?.vehicle?._id;

    const vehiclePos = assignedVehicleId ? vehicleLocations[assignedVehicleId] ?? null : null;
    const noVehicleLocation = assignedVehicleId && !vehiclePos;

    // Once we get the first vehicle position, fit bounds; subsequent updates can follow
    const hadVehicle = useRef(false);
    useEffect(() => {
        if (vehiclePos && !hadVehicle.current) {
            hadVehicle.current = true;
        }
    }, [vehiclePos]);

    const center = patientPos
        ? [patientPos.lat, patientPos.lng]
        : DEFAULT_CENTER;

    return (
        <div className="relative h-full w-full" style={{ fontFamily: "'DM Mono', monospace" }}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&display=swap');
                .leaflet-routing-container { display: none !important; }
                .leaflet-routing-alt { display: none !important; }
                .leaflet-control-zoom {
                    border: 1px solid rgba(255,255,255,0.08) !important;
                    background: rgba(10,14,26,0.85) !important;
                    backdrop-filter: blur(8px);
                    border-radius: 6px !important;
                    overflow: hidden;
                }
                .leaflet-control-zoom a {
                    background: transparent !important;
                    color: #9CA3AF !important;
                    border-bottom: 1px solid rgba(255,255,255,0.06) !important;
                    transition: background 0.15s, color 0.15s;
                    font-size: 16px !important;
                    line-height: 26px !important;
                }
                .leaflet-control-zoom a:hover {
                    background: rgba(59,130,246,0.15) !important;
                    color: #3B82F6 !important;
                }
                .leaflet-control-zoom-in { border-radius: 6px 6px 0 0 !important; }
                .leaflet-control-zoom-out { border-radius: 0 0 6px 6px !important; border-bottom: none !important; }
            `}</style>

            <MapContainer
                center={center}
                zoom={DEFAULT_ZOOM}
                style={{ height: "100%", width: "100%" }}
                zoomControl={true}
            >
                <TileLayer
                    url={mapTiles.dark}
                    attribution='&copy; <a href="https://carto.com">CARTO</a>'
                />

                {/* Initial fly to patient */}
                {patientPos && !vehiclePos && (
                    <FlyToPatient patientPos={patientPos} />
                )}

                {/* Fit bounds to show both markers when vehicle first appears */}
                {vehiclePos && patientPos && (
                    <FitBounds vehiclePos={vehiclePos} patientPos={patientPos} />
                )}

                {/* Follow vehicle when toggle is on */}
                {followVehicle && vehiclePos && (
                    <FollowVehicle vehiclePos={vehiclePos} />
                )}

                {patientPos && (
                    <Marker position={[patientPos.lat, patientPos.lng]} icon={patientIcon} />
                )}

                {vehiclePos && (
                    <Marker
                        position={[vehiclePos.lat, vehiclePos.lng]}
                        icon={vehicleIcon}
                    />
                )}

                {patientPos && vehiclePos && (
                    <RoutingControl from={vehiclePos} to={patientPos} />
                )}
            </MapContainer>

            {/* Awaiting GPS overlay */}
            {noVehicleLocation && (
                <div
                    className="absolute inset-0 z-[1000] flex flex-col items-center justify-center"
                    style={{ background: "rgba(10,14,26,0.8)", backdropFilter: "blur(4px)" }}
                >
                    <div style={{
                        width: 40, height: 40,
                        borderRadius: "50%",
                        border: "2px solid #3B82F6",
                        borderTopColor: "transparent",
                        animation: "callop-spin 0.8s linear infinite",
                        marginBottom: 14,
                    }} />
                    <style>{`@keyframes callop-spin { to { transform: rotate(360deg); } }`}</style>
                    <p style={{ fontSize: 11, color: "#9CA3AF", letterSpacing: "0.12em", textTransform: "uppercase" }}>
                        Awaiting vehicle GPS…
                    </p>
                </div>
            )}

            {/* HUD overlay — top-left */}
            <div
                className="absolute top-3 left-3 z-[1000] flex flex-col gap-1.5"
                style={{ pointerEvents: "none" }}
            >
                <div style={{
                    background: "rgba(10,14,26,0.88)",
                    border: "1px solid rgba(255,255,255,0.07)",
                    borderRadius: 6,
                    padding: "6px 10px",
                    backdropFilter: "blur(8px)",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                }}>
                    <span style={{
                        width: 6, height: 6, borderRadius: "50%",
                        background: "#FF3B3B",
                        boxShadow: "0 0 6px #FF3B3B",
                        flexShrink: 0,
                        animation: "callop-ping 1.5s ease-out infinite",
                    }} />
                    <span style={{ fontSize: 10, color: "#9CA3AF", fontWeight: 600, letterSpacing: "0.1em" }}>
                        SCENE
                    </span>
                </div>

                {vehiclePos && (
                    <div style={{
                        background: "rgba(10,14,26,0.88)",
                        border: "1px solid rgba(59,130,246,0.3)",
                        borderRadius: 6,
                        padding: "6px 10px",
                        backdropFilter: "blur(8px)",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                    }}>
                        <span style={{
                            width: 6, height: 6, borderRadius: "50%",
                            background: "#00C853",
                            boxShadow: "0 0 6px #00C853",
                            flexShrink: 0,
                        }} />
                        <span style={{ fontSize: 10, color: "#9CA3AF", fontWeight: 600, letterSpacing: "0.1em" }}>
                            VEHICLE LIVE
                        </span>
                    </div>
                )}
            </div>

            {/* Follow vehicle toggle */}
            {vehiclePos && (
                <button
                    onClick={() => setFollowVehicle((v) => !v)}
                    style={{
                        position: "absolute",
                        bottom: 40,
                        right: 12,
                        zIndex: 1000,
                        background: followVehicle ? "rgba(59,130,246,0.85)" : "rgba(10,14,26,0.88)",
                        border: `1px solid ${followVehicle ? "rgba(59,130,246,0.6)" : "rgba(255,255,255,0.08)"}`,
                        borderRadius: 6,
                        padding: "7px 12px",
                        fontSize: 10,
                        fontWeight: 600,
                        letterSpacing: "0.1em",
                        color: followVehicle ? "#fff" : "#9CA3AF",
                        cursor: "pointer",
                        backdropFilter: "blur(8px)",
                        textTransform: "uppercase",
                        transition: "all 0.18s",
                        fontFamily: "'DM Mono', monospace",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                    }}
                >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/>
                        <circle cx="12" cy="12" r="3" fill="currentColor"/>
                    </svg>
                    {followVehicle ? "Tracking ON" : "Track Vehicle"}
                </button>
            )}

            {/* Status bar */}
            <div
                className="absolute bottom-0 left-0 right-0 z-[1000] flex items-center gap-4 px-3 py-1.5 text-xs"
                style={{
                    background: "rgba(10,14,26,0.9)",
                    borderTop: "1px solid rgba(255,255,255,0.05)",
                    backdropFilter: "blur(6px)",
                    fontFamily: "'DM Mono', monospace",
                }}
            >
                <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full inline-block" style={{ background: patientPos ? "#FF3B3B" : "#374151" }} />
                    <span style={{ color: "#6B7280", fontSize: 10, letterSpacing: "0.08em" }}>Patient</span>
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full inline-block" style={{
                        background: vehiclePos ? "#00C853" : "#374151",
                        boxShadow: vehiclePos ? "0 0 4px #00C853" : "none",
                    }} />
                    <span style={{ color: "#6B7280", fontSize: 10, letterSpacing: "0.08em" }}>
                        {vehiclePos ? "Vehicle live" : "Vehicle pending"}
                    </span>
                </span>
                {vehiclePos && (
                    <span style={{ marginLeft: "auto", color: "#4B5563", fontSize: 9, letterSpacing: "0.06em" }}>
                        {new Date(vehiclePos.updatedAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </span>
                )}
            </div>
        </div>
    );
};

export default CallOpOngoingEmergencyMap;
