import useVoiceCall from "../hooks/useVoiceCall";
import ProfileImage from "./ProfileImage";

const C = {
  bg: "rgba(11,14,23,0.96)",
  card: "#1A2035",
  border: "#252E45",
  primary: "#F0F4FF",
  secondary: "#8FA3C0",
  muted: "#4E6080",
  green: "#10B981",
  red: "#EF4444",
  blue: "#3B82F6",
};

function PhoneCallIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.7 13.5a19.79 19.79 0 01-3.07-8.67A2 2 0 012.61 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.91 9.91a16 16 0 006 6l.95-.95a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/>
    </svg>
  );
}

function PhoneOffIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.68 13.31a16 16 0 003.41 2.6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7 2 2 0 012 1.72v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.42 19.42 0 01-3.33-2.67"/>
      <path d="M6.5 6.5a16 16 0 00-2.56 3 19.79 19.79 0 00-3.07 8.67A2 2 0 002.59 20H5.5"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  );
}

function MicIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/>
      <path d="M19 10v2a7 7 0 01-14 0v-2"/>
      <line x1="12" y1="19" x2="12" y2="23"/>
      <line x1="8" y1="23" x2="16" y2="23"/>
    </svg>
  );
}

const VehicleVoiceCall = ({ user }) => {
  const {
    callRequest,
    cancelCall,
    isConnected,
    isCalling,
    isIncomingCall,
    acceptIncomingCall,
    rejectIncomingCall,
    remoteAudioRef,
    endCall,
  } = useVoiceCall();

  const handleCall = () => callRequest(user._id);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@700;800&display=swap');
        @keyframes vvc-in    { from{opacity:0;transform:scale(0.9) translateY(8px)} to{opacity:1;transform:scale(1) translateY(0)} }
        @keyframes vvc-ring  { 0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,0.7)} 50%{box-shadow:0 0 0 10px rgba(16,185,129,0)} }
        @keyframes vvc-wave  { 0%,100%{transform:scale(1);opacity:0.6} 50%{transform:scale(1.5);opacity:0} }
        @keyframes vvc-glow-green { 0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,0.5),0 2px 16px rgba(16,185,129,0.25)} 50%{box-shadow:0 0 0 5px rgba(16,185,129,0),0 2px 24px rgba(16,185,129,0.45)} }
        @keyframes vvc-glow-red   { 0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,0.5),0 2px 16px rgba(239,68,68,0.25)} 50%{box-shadow:0 0 0 5px rgba(239,68,68,0),0 2px 24px rgba(239,68,68,0.45)} }
        @keyframes vvc-glow-amber { 0%,100%{box-shadow:0 0 0 0 rgba(245,158,11,0.5),0 2px 16px rgba(245,158,11,0.2)} 50%{box-shadow:0 0 0 5px rgba(245,158,11,0),0 2px 20px rgba(245,158,11,0.4)} }
        @keyframes vvc-dot1 { 0%,80%,100%{opacity:0.2;transform:scale(0.7)} 40%{opacity:1;transform:scale(1)} }
        @keyframes vvc-dot2 { 0%,80%,100%{opacity:0.2;transform:scale(0.7)} 40%{opacity:1;transform:scale(1)} }
        @keyframes vvc-dot3 { 0%,80%,100%{opacity:0.2;transform:scale(0.7)} 40%{opacity:1;transform:scale(1)} }
        @keyframes vvc-calling-ring { 0%{transform:scale(0.85);opacity:0.8} 100%{transform:scale(1.5);opacity:0} }
        .vvc-btn:hover { filter: brightness(1.12); }
        .vvc-btn:active { transform: scale(0.96) !important; }
      `}</style>

      <div style={{
        width: "100%",
        background: "rgba(11,14,23,0.85)",
        fontFamily: "'DM Mono', monospace",
        overflow: "hidden",
      }}>

        {/* Header label */}
        <div style={{
          padding: "10px 16px 0",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}>
          <div style={{
            width: 5, height: 5, borderRadius: "50%",
            background: isConnected ? C.green : (isCalling || isIncomingCall) ? "#F59E0B" : C.blue,
            boxShadow: `0 0 6px ${isConnected ? C.green : (isCalling || isIncomingCall) ? "#F59E0B" : C.blue}`,
            animation: isConnected ? "vvc-ring 1.8s ease-in-out infinite" : "none",
            flexShrink: 0,
          }} />
          <span style={{
            fontSize: 8,
            fontWeight: 700,
            letterSpacing: "0.2em",
            color: isConnected ? C.green : (isCalling || isIncomingCall) ? "#F59E0B" : C.muted,
            textTransform: "uppercase",
          }}>
            {isConnected ? "Live Call" : isIncomingCall ? "Incoming Call" : isCalling ? "Calling..." : "Dispatcher"}
          </span>
        </div>

        {/* Avatar + name */}
        <div style={{
          padding: "14px 16px 12px",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}>
          {/* Avatar with state rings */}
          <div style={{ position: "relative", flexShrink: 0 }}>
            {isConnected && (
              <>
                <div style={{
                  position: "absolute", inset: -4,
                  borderRadius: "50%",
                  border: `1.5px solid ${C.green}`,
                  animation: "vvc-wave 1.8s ease-out infinite",
                }} />
                <div style={{
                  position: "absolute", inset: -8,
                  borderRadius: "50%",
                  border: `1px solid ${C.green}`,
                  animation: "vvc-wave 1.8s ease-out infinite",
                  animationDelay: "0.5s",
                }} />
              </>
            )}
            {(isCalling || isIncomingCall) && !isConnected && (
              <>
                <div style={{
                  position: "absolute", inset: -4,
                  borderRadius: "50%",
                  border: "1.5px solid #F59E0B",
                  animation: "vvc-calling-ring 1.4s ease-out infinite",
                }} />
                <div style={{
                  position: "absolute", inset: -4,
                  borderRadius: "50%",
                  border: "1px solid #F59E0B",
                  animation: "vvc-calling-ring 1.4s ease-out infinite",
                  animationDelay: "0.7s",
                }} />
              </>
            )}
            <div style={{
              width: 48, height: 48,
              borderRadius: "50%",
              overflow: "hidden",
              border: `2px solid ${isConnected ? C.green : (isCalling || isIncomingCall) ? "#F59E0B" : C.border}`,
              position: "relative",
              transition: "border-color 0.3s",
            }}>
              <ProfileImage user_img={user?.profileImage} rounded={true} />
            </div>
          </div>

          {/* Name + role */}
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 14,
              fontWeight: 700,
              color: C.primary,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              lineHeight: 1.2,
            }}>
              {user?.firstName} {user?.lastName}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 4 }}>
              <MicIcon size={10} />
              <span style={{
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: C.muted,
                textTransform: "uppercase",
              }}>
                Call Operator
              </span>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: C.border, margin: "0 16px" }} />

        {/* Action button */}
        <div style={{ padding: "12px 14px 14px" }}>
          {isIncomingCall ? (
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="vvc-btn"
                onClick={acceptIncomingCall}
                style={{
                  flex: 1,
                  padding: "11px",
                  background: "linear-gradient(135deg, #059669 0%, #10B981 100%)",
                  border: "none",
                  borderRadius: 12,
                  color: "#fff",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.16em",
                  cursor: "pointer",
                  fontFamily: "'DM Mono', monospace",
                  textTransform: "uppercase",
                  animation: "vvc-glow-green 1.8s ease-in-out infinite",
                  transition: "all 0.15s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <PhoneCallIcon size={13} />
                Accept
              </button>
              <button
                className="vvc-btn"
                onClick={rejectIncomingCall}
                style={{
                  flex: 1,
                  padding: "11px",
                  background: "rgba(239,68,68,0.1)",
                  border: "1.5px solid rgba(239,68,68,0.35)",
                  borderRadius: 12,
                  color: C.red,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.16em",
                  cursor: "pointer",
                  fontFamily: "'DM Mono', monospace",
                  textTransform: "uppercase",
                  transition: "all 0.15s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <PhoneOffIcon size={13} />
                Reject
              </button>
            </div>
          ) : isConnected ? (
            <button
              className="vvc-btn"
              onClick={endCall}
              style={{
                width: "100%",
                padding: "11px",
                background: "rgba(239,68,68,0.1)",
                border: `1.5px solid rgba(239,68,68,0.35)`,
                borderRadius: 12,
                color: C.red,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.16em",
                cursor: "pointer",
                fontFamily: "'DM Mono', monospace",
                textTransform: "uppercase",
                animation: "vvc-glow-red 2s ease-in-out infinite",
                transition: "all 0.15s",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <PhoneOffIcon size={15} />
              End Call
            </button>
          ) : isCalling ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {/* Calling indicator */}
              <div style={{
                padding: "11px",
                background: "rgba(245,158,11,0.08)",
                border: "1.5px solid rgba(245,158,11,0.3)",
                borderRadius: 12,
                animation: "vvc-glow-amber 1.6s ease-in-out infinite",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
              }}>
                <PhoneCallIcon size={15} />
                <span style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.16em",
                  color: "#F59E0B",
                  fontFamily: "'DM Mono', monospace",
                  textTransform: "uppercase",
                }}>
                  Calling
                </span>
                <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
                  {[0, 0.2, 0.4].map((delay, i) => (
                    <div key={i} style={{
                      width: 5, height: 5,
                      borderRadius: "50%",
                      background: "#F59E0B",
                      animation: `vvc-dot${i + 1} 1.2s ease-in-out infinite`,
                      animationDelay: `${delay}s`,
                    }} />
                  ))}
                </div>
              </div>
              {/* Cancel */}
              <button
                className="vvc-btn"
                onClick={cancelCall}
                style={{
                  width: "100%",
                  padding: "8px",
                  background: "transparent",
                  border: `1px solid ${C.border}`,
                  borderRadius: 10,
                  color: C.muted,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  cursor: "pointer",
                  fontFamily: "'DM Mono', monospace",
                  textTransform: "uppercase",
                  transition: "all 0.15s",
                }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              className="vvc-btn"
              onClick={handleCall}
              style={{
                width: "100%",
                padding: "11px",
                background: "linear-gradient(135deg, #059669 0%, #10B981 100%)",
                border: "none",
                borderRadius: 12,
                color: "#fff",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.16em",
                cursor: "pointer",
                fontFamily: "'DM Mono', monospace",
                textTransform: "uppercase",
                animation: "vvc-glow-green 1.8s ease-in-out infinite",
                transition: "all 0.15s",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <PhoneCallIcon size={15} />
              Call
            </button>
          )}
        </div>

      </div>

      <audio ref={remoteAudioRef} style={{ display: "none" }} />
    </>
  );
};

export default VehicleVoiceCall;
