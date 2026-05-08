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

    const patientCount = newEmergency.patients?.length ?? 1;

    return (
        <>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=IBM+Plex+Mono:wght@500;700&display=swap');

                @keyframes vne-slide-up {
                    from { transform: translateY(100%); opacity: 0; }
                    to   { transform: translateY(0);    opacity: 1; }
                }
                @keyframes vne-border-flash {
                    0%, 100% { opacity: 0.6; }
                    50%       { opacity: 1; }
                }
                @keyframes vne-dot {
                    0%, 100% { opacity: 1; }
                    50%       { opacity: 0.1; }
                }
                @keyframes vne-accept-glow {
                    0%, 100% { box-shadow: 0 0 0 0 rgba(16,185,129,0.7), 0 4px 24px rgba(16,185,129,0.4); }
                    50%       { box-shadow: 0 0 0 10px rgba(16,185,129,0), 0 4px 32px rgba(16,185,129,0.6); }
                }
                @keyframes vne-fade-in {
                    from { opacity: 0; }
                    to   { opacity: 1; }
                }
                .vne-accept:active { transform: scale(0.97) !important; }
                .vne-reject:active { transform: scale(0.97) !important; }
            `}</style>

            {/* Full-screen container */}
            <div style={{
                position: 'fixed',
                inset: 0,
                zIndex: 1000,
                fontFamily: "'IBM Plex Mono', monospace",
            }}>

                {/* MAP — fills entire screen */}
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 0,
                }}>
                    {location
                        ? <MapWithMarker location={location} />
                        : (
                            <div style={{
                                width: '100%', height: '100%',
                                background: '#0B0F1C',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <span style={{ fontSize: 11, color: '#334155', letterSpacing: '0.2em' }}>NO LOCATION</span>
                            </div>
                        )
                    }
                </div>

                {/* Red border frame — pulsing */}
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 1,
                    border: '3px solid #EF4444',
                    pointerEvents: 'none',
                    animation: 'vne-border-flash 1s ease-in-out infinite',
                }} />

                {/* Top badge */}
                <div style={{
                    position: 'absolute',
                    top: 16,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 2,
                    background: '#EF4444',
                    borderRadius: 40,
                    padding: '7px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    animation: 'vne-fade-in 0.3s ease both',
                    boxShadow: '0 4px 24px rgba(239,68,68,0.6)',
                    whiteSpace: 'nowrap',
                }}>
                    <div style={{
                        width: 7, height: 7, borderRadius: '50%',
                        background: '#fff',
                        animation: 'vne-dot 0.7s ease-in-out infinite',
                        flexShrink: 0,
                    }} />
                    <span style={{
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.2em',
                        color: '#fff',
                        textTransform: 'uppercase',
                    }}>
                        Dispatch Request
                    </span>
                </div>

                {/* Bottom sheet */}
                <div style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    zIndex: 2,
                    background: 'linear-gradient(to top, rgba(7,9,18,0.98) 0%, rgba(7,9,18,0.96) 80%, rgba(7,9,18,0.0) 100%)',
                    padding: '48px 20px 28px',
                    animation: 'vne-slide-up 0.4s cubic-bezier(0.22,1,0.36,1) both',
                }}>

                    {/* Emergency type */}
                    <div style={{ marginBottom: 4 }}>
                        <div style={{
                            fontSize: 10,
                            color: '#EF4444',
                            letterSpacing: '0.22em',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            marginBottom: 2,
                        }}>
                            Emergency Type
                        </div>
                        <div style={{
                            fontFamily: "'Bebas Neue', Impact, sans-serif",
                            fontSize: 52,
                            color: '#F8FAFC',
                            lineHeight: 0.9,
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                        }}>
                            {newEmergency.emergencyType || 'UNKNOWN'}
                        </div>
                    </div>

                    {/* Stats row */}
                    <div style={{
                        display: 'flex',
                        gap: 10,
                        marginBottom: 16,
                        marginTop: 14,
                    }}>
                        <div style={{
                            background: 'rgba(239,68,68,0.12)',
                            border: '1px solid rgba(239,68,68,0.3)',
                            borderRadius: 8,
                            padding: '8px 14px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                        }}>
                            <span style={{ fontSize: 9, color: '#EF4444', letterSpacing: '0.16em', fontWeight: 700, textTransform: 'uppercase' }}>
                                Patients
                            </span>
                            <span style={{ fontSize: 22, fontWeight: 700, color: '#F8FAFC', lineHeight: 1 }}>
                                {patientCount}
                            </span>
                        </div>

                        {newEmergency.details && (
                            <div style={{
                                flex: 1,
                                background: 'rgba(255,255,255,0.04)',
                                border: '1px solid rgba(255,255,255,0.08)',
                                borderRadius: 8,
                                padding: '8px 14px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 2,
                            }}>
                                <span style={{ fontSize: 9, color: '#64748B', letterSpacing: '0.16em', fontWeight: 700, textTransform: 'uppercase' }}>
                                    Notes
                                </span>
                                <span style={{
                                    fontSize: 12,
                                    color: '#94A3B8',
                                    lineHeight: 1.4,
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                }}>
                                    {newEmergency.details}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Buttons */}
                    <div style={{ display: 'flex', gap: 10 }}>
                        <button
                            className="vne-reject"
                            onClick={handleReject}
                            style={{
                                width: 96,
                                height: 60,
                                flexShrink: 0,
                                background: 'rgba(255,255,255,0.05)',
                                border: '1.5px solid rgba(255,255,255,0.12)',
                                borderRadius: 14,
                                color: '#64748B',
                                fontSize: 11,
                                fontWeight: 700,
                                letterSpacing: '0.16em',
                                cursor: 'pointer',
                                fontFamily: "'IBM Plex Mono', monospace",
                                textTransform: 'uppercase',
                                transition: 'all 0.15s',
                            }}
                        >
                            REJECT
                        </button>

                        <button
                            className="vne-accept"
                            onClick={handleAccept}
                            style={{
                                flex: 1,
                                height: 60,
                                background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
                                border: 'none',
                                borderRadius: 14,
                                color: '#fff',
                                fontSize: 20,
                                fontWeight: 800,
                                letterSpacing: '0.18em',
                                cursor: 'pointer',
                                fontFamily: "'IBM Plex Mono', monospace",
                                textTransform: 'uppercase',
                                animation: 'vne-accept-glow 1.6s ease-in-out infinite',
                                transition: 'all 0.15s',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 10,
                            }}
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12"/>
                            </svg>
                            ACCEPT
                        </button>
                    </div>
                </div>

            </div>
        </>
    );
};

export default VehicleNewEmergency;
