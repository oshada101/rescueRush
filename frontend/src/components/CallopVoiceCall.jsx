import ProfileImage from "./ProfileImage";

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500;600;700&display=swap');
@keyframes cvc-ring  { 0%,100%{opacity:0.8;transform:scale(0.85)} 50%{opacity:0;transform:scale(1.7)} }
@keyframes cvc-wave  { 0%,100%{transform:scale(1);opacity:0.55} 50%{transform:scale(1.55);opacity:0} }
@keyframes cvc-glow-green { 0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,0.55),0 2px 12px rgba(16,185,129,0.2)} 50%{box-shadow:0 0 0 5px rgba(16,185,129,0),0 2px 20px rgba(16,185,129,0.4)} }
@keyframes cvc-glow-red   { 0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,0.55),0 2px 12px rgba(239,68,68,0.2)} 50%{box-shadow:0 0 0 5px rgba(239,68,68,0),0 2px 20px rgba(239,68,68,0.4)} }
@keyframes cvc-glow-amber { 0%,100%{box-shadow:0 0 0 0 rgba(245,158,11,0.5),0 2px 10px rgba(245,158,11,0.18)} 50%{box-shadow:0 0 0 4px rgba(245,158,11,0),0 2px 18px rgba(245,158,11,0.38)} }
@keyframes cvc-ring-pulse { 0%{transform:scale(0.82);opacity:0.9} 100%{transform:scale(1.6);opacity:0} }
@keyframes cvc-slide-in { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
@keyframes cvc-dot { 0%,80%,100%{opacity:0.18;transform:scale(0.6)} 40%{opacity:1;transform:scale(1)} }
.cvc-btn { transition: filter 0.12s, transform 0.1s; }
.cvc-btn:hover { filter: brightness(1.14); }
.cvc-btn:active { transform: scale(0.94); }
`;

const C = {
    bg: "#0A0E1A",
    surface: "#111827",
    border: "#1F2937",
    muted: "#4B5563",
    secondary: "#6B7280",
    text: "#F9FAFB",
    green: "#10B981",
    red: "#EF4444",
    amber: "#F59E0B",
};

function PhoneIcon({ size = 14 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.7 13.5a19.79 19.79 0 01-3.07-8.67A2 2 0 012.61 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.91 9.91a16 16 0 006 6l.95-.95a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/>
        </svg>
    );
}

function PhoneOffIcon({ size = 14 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.68 13.31a16 16 0 003.41 2.6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7 2 2 0 012 1.72v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.42 19.42 0 01-3.33-2.67"/>
            <path d="M6.5 6.5a16 16 0 00-2.56 3 19.79 19.79 0 00-3.07 8.67A2 2 0 002.59 20H5.5"/>
            <line x1="1" y1="1" x2="23" y2="23"/>
        </svg>
    );
}

function PhoneIncoming({ size = 14 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="16 2 16 8 22 8"/>
            <line x1="23" y1="1" x2="16" y2="8"/>
            <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.7 13.5a19.79 19.79 0 01-3.07-8.67A2 2 0 012.61 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.91 9.91a16 16 0 006 6l.95-.95a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/>
        </svg>
    );
}

const CallopVoiceCall = ({ voiceCall }) => {
    const {
        isIncomingCall,
        rejectIncomingCall,
        acceptIncomingCall,
        participant,
        remoteAudioRef,
        isConnected,
        endCall,
    } = voiceCall;

    if (!participant) {
        return <audio ref={remoteAudioRef} style={{ display: "none" }} />;
    }

    return (
        <>
            <style>{STYLES}</style>
            <div style={{
                background: C.surface,
                border: `1px solid ${C.border}`,
                borderRadius: 6,
                overflow: "hidden",
                animation: "cvc-slide-in 0.22s ease-out",
                fontFamily: "'DM Mono', monospace",
            }}>
                {/* Status bar */}
                <div style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 12px",
                    borderBottom: `1px solid ${C.border}`,
                    background: C.bg,
                }}>
                    <div style={{
                        width: 6, height: 6,
                        borderRadius: "50%",
                        flexShrink: 0,
                        background: isConnected ? C.green : C.amber,
                        boxShadow: `0 0 6px ${isConnected ? C.green : C.amber}`,
                    }} />
                    <span style={{
                        fontSize: 9,
                        fontWeight: 700,
                        letterSpacing: "0.2em",
                        color: isConnected ? C.green : C.amber,
                        textTransform: "uppercase",
                    }}>
                        {isConnected ? "Live Call" : "Incoming Call"}
                    </span>
                </div>

                {/* Participant */}
                <div style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "12px 12px 10px",
                }}>
                    {/* Avatar with rings */}
                    <div style={{ position: "relative", flexShrink: 0 }}>
                        {isIncomingCall && (
                            <>
                                <div style={{
                                    position: "absolute", inset: -4,
                                    borderRadius: "50%",
                                    border: `1.5px solid ${C.amber}`,
                                    animation: "cvc-ring-pulse 1.3s ease-out infinite",
                                }} />
                                <div style={{
                                    position: "absolute", inset: -4,
                                    borderRadius: "50%",
                                    border: `1px solid ${C.amber}`,
                                    animation: "cvc-ring-pulse 1.3s ease-out infinite",
                                    animationDelay: "0.65s",
                                }} />
                            </>
                        )}
                        {isConnected && (
                            <>
                                <div style={{
                                    position: "absolute", inset: -3,
                                    borderRadius: "50%",
                                    border: `1.5px solid ${C.green}`,
                                    animation: "cvc-wave 1.9s ease-out infinite",
                                }} />
                                <div style={{
                                    position: "absolute", inset: -7,
                                    borderRadius: "50%",
                                    border: `1px solid ${C.green}`,
                                    animation: "cvc-wave 1.9s ease-out infinite",
                                    animationDelay: "0.55s",
                                }} />
                            </>
                        )}
                        <div style={{
                            width: 40, height: 40,
                            borderRadius: "50%",
                            overflow: "hidden",
                            border: `2px solid ${isConnected ? C.green : C.amber}`,
                            background: "#1C2740",
                            transition: "border-color 0.3s",
                        }}>
                            <ProfileImage user_img={participant.profileImage} rounded={true} />
                        </div>
                    </div>

                    {/* Name + role */}
                    <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: C.text,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            lineHeight: 1.2,
                        }}>
                            {participant.firstName} {participant.lastName}
                        </div>
                        <div style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                            marginTop: 3,
                        }}>
                            {isIncomingCall && (
                                <span style={{ color: C.amber }}>
                                    <PhoneIncoming size={9} />
                                </span>
                            )}
                            <span style={{
                                fontSize: 9,
                                fontWeight: 700,
                                letterSpacing: "0.14em",
                                color: C.muted,
                                textTransform: "uppercase",
                            }}>
                                {participant.role || "Driver"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Calling dots for incoming */}
                {isIncomingCall && (
                    <div style={{
                        display: "flex",
                        justifyContent: "center",
                        gap: 4,
                        padding: "0 12px 10px",
                    }}>
                        {[0, 0.2, 0.4].map((delay, i) => (
                            <div key={i} style={{
                                width: 5, height: 5,
                                borderRadius: "50%",
                                background: C.amber,
                                animation: "cvc-dot 1.3s ease-in-out infinite",
                                animationDelay: `${delay}s`,
                            }} />
                        ))}
                    </div>
                )}

                <div style={{ height: 1, background: C.border, margin: "0 12px" }} />

                {/* Action buttons */}
                <div style={{ padding: "10px 12px 12px" }}>
                    {isIncomingCall ? (
                        <div style={{ display: "flex", gap: 8 }}>
                            <button
                                className="cvc-btn"
                                onClick={acceptIncomingCall}
                                style={{
                                    flex: 1,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: 6,
                                    padding: "9px 0",
                                    background: "rgba(16,185,129,0.12)",
                                    border: `1.5px solid rgba(16,185,129,0.35)`,
                                    borderRadius: 5,
                                    color: C.green,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    letterSpacing: "0.14em",
                                    cursor: "pointer",
                                    fontFamily: "'DM Mono', monospace",
                                    textTransform: "uppercase",
                                    animation: "cvc-glow-green 1.8s ease-in-out infinite",
                                }}
                            >
                                <PhoneIcon size={12} />
                                Accept
                            </button>
                            <button
                                className="cvc-btn"
                                onClick={rejectIncomingCall}
                                style={{
                                    flex: 1,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: 6,
                                    padding: "9px 0",
                                    background: "rgba(239,68,68,0.1)",
                                    border: `1.5px solid rgba(239,68,68,0.3)`,
                                    borderRadius: 5,
                                    color: C.red,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    letterSpacing: "0.14em",
                                    cursor: "pointer",
                                    fontFamily: "'DM Mono', monospace",
                                    textTransform: "uppercase",
                                }}
                            >
                                <PhoneOffIcon size={12} />
                                Reject
                            </button>
                        </div>
                    ) : isConnected ? (
                        <button
                            className="cvc-btn"
                            onClick={endCall}
                            style={{
                                width: "100%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 7,
                                padding: "10px",
                                background: "rgba(239,68,68,0.1)",
                                border: `1.5px solid rgba(239,68,68,0.32)`,
                                borderRadius: 5,
                                color: C.red,
                                fontSize: 10,
                                fontWeight: 700,
                                letterSpacing: "0.16em",
                                cursor: "pointer",
                                fontFamily: "'DM Mono', monospace",
                                textTransform: "uppercase",
                                animation: "cvc-glow-red 2s ease-in-out infinite",
                            }}
                        >
                            <PhoneOffIcon size={13} />
                            End Call
                        </button>
                    ) : null}
                </div>
            </div>
            <audio ref={remoteAudioRef} style={{ display: "none" }} />
        </>
    );
};

export default CallopVoiceCall;
