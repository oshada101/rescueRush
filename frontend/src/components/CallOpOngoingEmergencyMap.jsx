import { useEffect, useRef } from "react";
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

function FlyTo({ lat, lng }) {
    const map = useMap();
    useEffect(() => {
        if (lat != null && lng != null) map.flyTo([lat, lng], map.getZoom(), { duration: 1 });
    }, [lat, lng, map]);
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
            /* OSRM unavailable — silently skip routing line */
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

    // emergency location: GeoJSON [lng, lat]
    const coords = currentEmergency?.location?.coordinates;
    const patientPos = coords ? { lat: coords[1], lng: coords[0] } : null;

    // first assigned vehicle across patients
    const assignedVehicleId = currentEmergency?.patients
        ?.find((p) => p.vehicle?._id)
        ?.vehicle?._id;

    const vehiclePos = assignedVehicleId ? vehicleLocations[assignedVehicleId] ?? null : null;
    const noVehicleLocation = assignedVehicleId && !vehiclePos;

    const center = patientPos
        ? [patientPos.lat, patientPos.lng]
        : DEFAULT_CENTER;

    return (
        <div className="relative h-full w-full">
            <MapContainer
                center={center}
                zoom={DEFAULT_ZOOM}
                style={{ height: "100%", width: "100%" }}
                className="rounded-2xl"
                zoomControl={true}
            >
                <TileLayer
                    url={mapTiles.dark}
                    attribution='&copy; <a href="https://carto.com">CARTO</a>'
                />

                {patientPos && (
                    <>
                        <FlyTo lat={patientPos.lat} lng={patientPos.lng} />
                        <Marker position={[patientPos.lat, patientPos.lng]} icon={patientIcon} />
                    </>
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

            {/* loading overlay when vehicle assigned but location not yet received */}
            {noVehicleLocation && (
                <div
                    className="absolute inset-0 z-[1000] flex flex-col items-center justify-center rounded-2xl"
                    style={{ background: "rgba(10,14,26,0.75)", backdropFilter: "blur(4px)" }}
                >
                    <div
                        className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin mb-3"
                        style={{ borderColor: "#3B82F6 transparent #3B82F6 #3B82F6" }}
                    />
                    <p className="text-xs font-mono" style={{ color: "#9CA3AF" }}>
                        Awaiting vehicle GPS…
                    </p>
                </div>
            )}

            {/* status bar */}
            <div
                className="absolute bottom-0 left-0 right-0 z-[1000] flex items-center gap-4 px-3 py-1.5 rounded-b-2xl text-xs font-mono"
                style={{ background: "rgba(17,24,39,0.85)", backdropFilter: "blur(6px)" }}
            >
                <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full inline-block" style={{ background: patientPos ? "#FF3B3B" : "#4B5563" }} />
                    <span style={{ color: "#9CA3AF" }}>Patient</span>
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full inline-block" style={{ background: vehiclePos ? "#00C853" : "#4B5563" }} />
                    <span style={{ color: "#9CA3AF" }}>
                        {vehiclePos ? "Vehicle LIVE" : "Vehicle pending"}
                    </span>
                </span>
            </div>
        </div>
    );
};

export default CallOpOngoingEmergencyMap;
