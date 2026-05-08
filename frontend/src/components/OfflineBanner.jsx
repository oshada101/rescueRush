import { useVehicleContext } from "../hooks/useVehicleContext";

const OfflineBanner = () => {
    let ctx = null;
    try {
        ctx = useVehicleContext();
    } catch (_) {}

    const isOffline = ctx?.isOffline ?? false;
    const pendingLocationCount = ctx?.pendingLocationCount ?? 0;

    if (!isOffline) return null;

    return (
        <div style={{
            width: "100%",
            padding: "8px 16px",
            background: "#78350f",
            borderBottom: "2px solid #FFD700",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            flexShrink: 0,
            zIndex: 40,
        }}>
            <span style={{ fontSize: 14 }}>⚠</span>
            <span style={{
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.1em",
                color: "#FFD700",
            }}>
                OFFLINE MODE — Navigation data cached. Location updates queued ({pendingLocationCount} pending).
            </span>
        </div>
    );
};

export default OfflineBanner;
