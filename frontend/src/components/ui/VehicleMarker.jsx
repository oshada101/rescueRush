import L from "leaflet";

const STATUS_COLORS = {
    active:   "#00C853",
    working:  "#FF8C00",
    offline:  "#4B5563",
    broken:   "#FF3B3B",
};

/**
 * Returns a Leaflet L.divIcon for a vehicle marker with a colored status ring.
 * @param {{ status: string, lat: number, lng: number, label?: string }} opts
 * @returns {L.DivIcon}
 */
export function VehicleMarker({ status, label }) {
    const ring = STATUS_COLORS[status] || "#4B5563";
    const pulse = status === "active" || status === "working";

    const html = `
        <div style="
            position:relative;
            width:38px;
            height:38px;
            display:flex;
            align-items:center;
            justify-content:center;
        ">
            <div style="
                position:absolute;
                inset:0;
                border-radius:50%;
                border:2.5px solid ${ring};
                box-shadow:0 0 10px ${ring}66;
                ${pulse ? "animation:vehicleRingPulse 1.8s ease-in-out infinite;" : ""}
            "></div>
            <div style="
                width:26px;
                height:18px;
                background:#111827;
                border-radius:3px;
                border:1px solid ${ring}99;
                display:flex;
                align-items:center;
                justify-content:center;
                font-size:12px;
                z-index:1;
            ">🚑</div>
            ${label ? `<div style="
                position:absolute;
                bottom:-18px;
                left:50%;
                transform:translateX(-50%);
                white-space:nowrap;
                font-size:10px;
                font-weight:600;
                color:${ring};
                background:#0A0E1A;
                border:1px solid ${ring}44;
                padding:1px 4px;
                border-radius:3px;
            ">${label}</div>` : ""}
        </div>
        <style>
            @keyframes vehicleRingPulse {
                0%,100% { opacity:1; transform:scale(1); }
                50%     { opacity:0.55; transform:scale(1.12); }
            }
        </style>
    `;

    return L.divIcon({
        html,
        className: "",
        iconSize:    [38, label ? 56 : 38],
        iconAnchor:  [19, 19],
        popupAnchor: [0, -22],
    });
}
