import { useVehicleContext } from "../hooks/useVehicleContext";
import MapWithMarker from "./MapWithMarker";

const VehicleNewEmergency = () => {
    const { newEmergency, socket, dispatch } = useVehicleContext();

    const handleAccept = () => {
        if (socket) socket.emit('accept_request', newEmergency._id);
    };

    const handleReject = () => {
        if (socket) {
            socket.emit('reject_request', newEmergency._id);
            dispatch({ type: 'UNSET_NEW_EMERGENCY' });
        }
    };

    const location = newEmergency?.location?.coordinates
        ? { lng: newEmergency.location.coordinates[0], lat: newEmergency.location.coordinates[1] }
        : null;

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(10,14,26,0.92)',
            backdropFilter: 'blur(6px)',
            padding: 16,
            fontFamily: "'DM Mono', 'Courier New', monospace",
        }}>
            {/* Pulsing border ring */}
            <div style={{
                position: 'absolute',
                inset: 0,
                border: '3px solid #FF3B3B',
                pointerEvents: 'none',
                animation: 'ringPulse 1s ease-in-out infinite',
            }} />

            <div style={{
                width: '100%',
                maxWidth: 600,
                maxHeight: '90vh',
                background: '#111827',
                borderRadius: 20,
                border: '2px solid #FF3B3B',
                boxShadow: '0 0 80px rgba(255,59,59,0.35)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                animation: 'slideUp 0.3s ease-out',
            }}>
                {/* Header strip */}
                <div style={{
                    background: '#FF3B3B',
                    padding: '12px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    flexShrink: 0,
                }}>
                    <span style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: '#fff',
                        animation: 'dotPulse 0.8s ease-in-out infinite',
                        display: 'inline-block',
                        flexShrink: 0,
                    }} />
                    <span style={{
                        fontSize: 11, fontWeight: 800, letterSpacing: '0.22em',
                        color: '#fff', textTransform: 'uppercase',
                    }}>
                        Emergency Dispatch Request
                    </span>
                </div>

                {/* Body */}
                <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
                    {/* Left — info */}
                    <div style={{
                        flex: 1,
                        padding: '24px 20px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 16,
                        justifyContent: 'space-between',
                    }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            {/* Emergency type */}
                            <div>
                                <div style={{ fontSize: 10, color: '#4B5563', letterSpacing: '0.14em', marginBottom: 4 }}>
                                    EMERGENCY TYPE
                                </div>
                                <div style={{
                                    fontSize: 28,
                                    fontWeight: 900,
                                    color: '#F9FAFB',
                                    textTransform: 'uppercase',
                                    letterSpacing: '-0.01em',
                                    fontFamily: "'Barlow Condensed', 'Impact', sans-serif",
                                    lineHeight: 1,
                                }}>
                                    {newEmergency.emergencyType}
                                </div>
                            </div>

                            {/* Patient count */}
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                background: '#0A0E1A',
                                border: '1px solid #1F2937',
                                borderRadius: 10,
                                padding: '10px 14px',
                            }}>
                                <span style={{ fontSize: 11, color: '#4B5563', letterSpacing: '0.12em' }}>PATIENTS</span>
                                <span style={{ fontSize: 20, fontWeight: 800, color: '#FF8C00', fontFamily: 'monospace' }}>
                                    {newEmergency.patients?.length ?? 1}
                                </span>
                            </div>

                            {/* Details */}
                            {newEmergency.details && (
                                <div style={{
                                    background: '#0A0E1A',
                                    border: '1px solid #1F2937',
                                    borderRadius: 10,
                                    padding: '10px 14px',
                                }}>
                                    <div style={{ fontSize: 10, color: '#4B5563', letterSpacing: '0.12em', marginBottom: 6 }}>
                                        DETAILS
                                    </div>
                                    <div style={{ fontSize: 13, color: '#9CA3AF', lineHeight: 1.5 }}>
                                        {newEmergency.details}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Accept / Reject */}
                        <div style={{ display: 'flex', gap: 12 }}>
                            <button
                                onClick={handleReject}
                                style={{
                                    flex: 1,
                                    minHeight: 64,
                                    background: 'transparent',
                                    border: '2px solid #FF3B3B',
                                    borderRadius: 14,
                                    color: '#FF3B3B',
                                    fontSize: 15,
                                    fontWeight: 800,
                                    letterSpacing: '0.12em',
                                    cursor: 'pointer',
                                    fontFamily: 'monospace',
                                    textTransform: 'uppercase',
                                    transition: 'background 0.15s',
                                }}
                                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,59,59,0.1)'}
                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                            >
                                REJECT
                            </button>
                            <button
                                onClick={handleAccept}
                                style={{
                                    flex: 2,
                                    minHeight: 64,
                                    background: '#00C853',
                                    border: 'none',
                                    borderRadius: 14,
                                    color: '#0A0E1A',
                                    fontSize: 18,
                                    fontWeight: 900,
                                    letterSpacing: '0.1em',
                                    cursor: 'pointer',
                                    fontFamily: 'monospace',
                                    textTransform: 'uppercase',
                                    boxShadow: '0 0 28px rgba(0,200,83,0.45)',
                                    transition: 'transform 0.1s, box-shadow 0.1s',
                                }}
                                onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.02)'; }}
                                onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                            >
                                ACCEPT
                            </button>
                        </div>
                    </div>

                    {/* Right — map */}
                    {location && (
                        <div style={{ flex: 1.2, background: '#0A0E1A', borderLeft: '1px solid #1F2937', minHeight: 280 }}>
                            <MapWithMarker location={location} />
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;900&family=DM+Mono:wght@400;500&display=swap');
                @keyframes ringPulse { 0%,100%{opacity:0.5} 50%{opacity:1} }
                @keyframes slideUp { from{transform:translateY(20px);opacity:0} to{transform:translateY(0);opacity:1} }
                @keyframes dotPulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
            `}</style>
        </div>
    );
};

export default VehicleNewEmergency;
