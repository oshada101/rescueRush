import { useEffect, useState } from "react";
import { useVehicleContext } from "../hooks/useVehicleContext";
import OngoingEmergencyMap from "./OngoingEmergencyMap";
import VehicleVoiceCall from "./VehicleVoiceCall";

const C = {
  bg: "#0B0E17",
  panel: "#0F1319EE",
  card: "#1A2035",
  cardHover: "#1E2640",
  border: "#252E45",
  borderAccent: "#2E3A55",
  primary: "#F0F4FF",
  secondary: "#8FA3C0",
  muted: "#4E6080",
  amber: "#F59E0B",
  green: "#10B981",
  blue: "#3B82F6",
  red: "#EF4444",
  cyan: "#06B6D4",
};

function PhoneIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.7 13.5a19.79 19.79 0 01-3.07-8.67A2 2 0 012.61 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.91 9.91a16 16 0 006 6l.95-.95a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/>
    </svg>
  );
}

function HospitalIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <line x1="12" y1="8" x2="12" y2="16"/>
      <line x1="8" y1="12" x2="16" y2="12"/>
    </svg>
  );
}

function RouteIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  );
}

function CheckIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  );
}

function SectionLabel({ children }) {
  return (
    <div style={{
      fontSize: 9,
      fontWeight: 700,
      letterSpacing: "0.18em",
      color: C.muted,
      textTransform: "uppercase",
      marginBottom: 8,
    }}>
      {children}
    </div>
  );
}

function Divider() {
  return <div style={{ height: 1, background: C.border, margin: "2px 0" }} />;
}

const VehicleOngoingEmergency = () => {
  const {
    socket,
    currentEmergency,
    patient,
    dispatch,
    location,
    hospital,
    status,
  } = useVehicleContext();

  const patientLocation = {
    lng: currentEmergency.location.coordinates[0],
    lat: currentEmergency.location.coordinates[1],
  };

  const [routeIndex, setRouteIndex] = useState(0);
  const [noOfRoutes, setNoOfRoutes] = useState(0);
  const [isDone, setIsDone] = useState(false);
  const [isContactPopupOpen, setIsContactPopupOpen] = useState(false);
  const [destinationLocation, setDestinationLocation] = useState(patientLocation);

  const handleReject = () => socket.emit("reject_request", currentEmergency._id);

  const handlePickedUp = () => {
    socket.emit("patient_picked", {
      emergencyId: currentEmergency._id,
      patientId: patient._id,
    });
  };

  const handleDrop = () => {
    socket.emit("patient_dropoff", {
      emergencyId: currentEmergency._id,
      patientId: patient._id,
    });
    setIsDone(true);
    setTimeout(() => setIsDone(false), 5000);
  };

  const handleDone = () => {
    dispatch({ type: "UNSET_CURRENT_EMERGENCY" });
    dispatch({ type: "UNSET_PATIENT" });
    dispatch({ type: "SET_STATUS", payload: { status: null } });
  };

  useEffect(() => {
    if (patient.status === "onway" && hospital) {
      setDestinationLocation({
        lng: hospital.location.long,
        lat: hospital.location.lat,
      });
    }
  }, [hospital]);

  const patientCount = currentEmergency.patients?.length ?? 1;

  const statusConfig = {
    assigned: { label: "EN ROUTE TO SCENE", color: C.amber },
    picked:   { label: "PATIENT ON BOARD",  color: C.cyan  },
    onway:    { label: "TO HOSPITAL",        color: C.blue  },
    done:     { label: "COMPLETED",          color: C.green },
  };
  const st = statusConfig[patient.status] ?? { label: patient.status?.toUpperCase(), color: C.muted };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@700;800&display=swap');
        @keyframes voe-pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes voe-glow-green { 0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,0.6),0 2px 16px rgba(16,185,129,0.3)} 50%{box-shadow:0 0 0 6px rgba(16,185,129,0),0 2px 24px rgba(16,185,129,0.5)} }
        @keyframes voe-glow-blue  { 0%,100%{box-shadow:0 0 0 0 rgba(59,130,246,0.6),0 2px 16px rgba(59,130,246,0.3)} 50%{box-shadow:0 0 0 6px rgba(59,130,246,0),0 2px 24px rgba(59,130,246,0.5)} }
        @keyframes voe-slide-in   { from{opacity:0;transform:translateX(-16px)} to{opacity:1;transform:translateX(0)} }
        @keyframes voe-scale-in   { from{opacity:0;transform:scale(0.92)} to{opacity:1;transform:scale(1)} }
        @keyframes voe-expand     { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }
        .voe-btn:hover { filter: brightness(1.12); }
        .voe-btn:active { transform: scale(0.97) !important; }
        .voe-route-btn:hover { background: #252E4599 !important; }
      `}</style>

      <div style={{
        position: "relative",
        width: "100%",
        height: "100%",
        background: C.bg,
        fontFamily: "'DM Mono', monospace",
        overflow: "hidden",
      }}>

        {/* Map — full screen */}
        <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
          <OngoingEmergencyMap
            destinationPosition={destinationLocation}
            routeIndex={routeIndex}
            noOfRoutes={noOfRoutes}
            setNoOfRoutes={setNoOfRoutes}
          />
        </div>

        {/* Left panel */}
        <div style={{
          position: "absolute",
          top: 0,
          left: 0,
          bottom: 0,
          width: 300,
          zIndex: 10,
          background: C.panel,
          borderRight: `1px solid ${C.border}`,
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          display: "flex",
          flexDirection: "column",
          animation: "voe-slide-in 0.4s cubic-bezier(0.22,1,0.36,1) both",
        }}>

          {/* Header */}
          <div style={{
            padding: "16px 18px 14px",
            borderBottom: `1px solid ${C.border}`,
            flexShrink: 0,
          }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 10,
            }}>
              <div style={{
                width: 8, height: 8, borderRadius: "50%",
                background: C.red,
                boxShadow: `0 0 8px ${C.red}`,
                animation: "voe-pulse 0.9s ease-in-out infinite",
                flexShrink: 0,
              }} />
              <span style={{
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "0.22em",
                color: C.red,
                textTransform: "uppercase",
              }}>
                Ongoing Emergency
              </span>
            </div>

            <div style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 28,
              fontWeight: 800,
              color: C.primary,
              lineHeight: 1.1,
              letterSpacing: "-0.01em",
              marginBottom: 10,
            }}>
              {currentEmergency.emergencyType || "Unknown"}
            </div>

            {/* Status + patient count row */}
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: st.color,
                background: st.color + "18",
                border: `1px solid ${st.color}40`,
                padding: "3px 9px",
                borderRadius: 20,
                whiteSpace: "nowrap",
              }}>
                {st.label}
              </span>
              <span style={{
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: C.secondary,
                background: C.card,
                border: `1px solid ${C.border}`,
                padding: "3px 9px",
                borderRadius: 20,
                whiteSpace: "nowrap",
              }}>
                {patientCount} PATIENT{patientCount !== 1 ? "S" : ""}
              </span>
            </div>
          </div>

          {/* Scrollable body */}
          <div style={{
            flex: 1,
            overflowY: "auto",
            overflowX: "hidden",
            padding: "14px 18px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
            scrollbarWidth: "none",
          }}>

            {/* Hospital card — when on way */}
            {(patient.status === "onway" || patient.status === "done") && hospital && (
              <div style={{
                background: `${C.blue}12`,
                border: `1px solid ${C.blue}35`,
                borderRadius: 10,
                padding: "12px 14px",
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                animation: "voe-scale-in 0.3s ease both",
              }}>
                <div style={{
                  width: 32, height: 32,
                  borderRadius: 8,
                  background: `${C.blue}20`,
                  border: `1px solid ${C.blue}30`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                  color: C.blue,
                }}>
                  <HospitalIcon size={15} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.16em", color: C.blue, marginBottom: 3 }}>
                    DESTINATION HOSPITAL
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: C.primary, lineHeight: 1.2, fontFamily: "'Syne', sans-serif" }}>
                    {hospital.name}
                  </div>
                  <div style={{ fontSize: 11, color: C.secondary, marginTop: 2 }}>{hospital.city}</div>
                </div>
              </div>
            )}

            {/* Routes */}
            {noOfRoutes > 0 && (
              <div>
                <SectionLabel>Routes</SectionLabel>
                <div style={{ display: "flex", gap: 6 }}>
                  {Array.from({ length: noOfRoutes }).map((_, i) => {
                    const active = routeIndex === i;
                    return (
                      <button
                        key={i}
                        className="voe-route-btn voe-btn"
                        onClick={() => setRouteIndex(i)}
                        style={{
                          flex: 1,
                          padding: "8px 0",
                          background: active ? `${C.blue}25` : "rgba(37,46,69,0.4)",
                          border: `1px solid ${active ? C.blue + "55" : C.border}`,
                          borderRadius: 8,
                          color: active ? C.blue : C.muted,
                          fontSize: 11,
                          fontWeight: 700,
                          letterSpacing: "0.1em",
                          cursor: "pointer",
                          fontFamily: "'DM Mono', monospace",
                          transition: "all 0.15s",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 4,
                        }}
                      >
                        {active && <RouteIcon />}
                        R{i + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Caller contact */}
            {(patient.status === "assigned" || patient.status === "picked") && currentEmergency.caller && (
              <div>
                <SectionLabel>Emergency Caller</SectionLabel>
                <div style={{
                  background: C.card,
                  border: `1px solid ${C.border}`,
                  borderRadius: 10,
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}>
                  <div style={{
                    width: 32, height: 32,
                    borderRadius: 8,
                    background: `${C.amber}15`,
                    border: `1px solid ${C.amber}25`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                    color: C.amber,
                  }}>
                    <PhoneIcon size={14} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.primary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {currentEmergency.caller.name}
                    </div>
                    <div style={{ fontSize: 11, color: C.secondary, letterSpacing: "0.06em" }}>
                      {currentEmergency.caller.number}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Contact dispatcher */}
            <div>
              <SectionLabel>Dispatch</SectionLabel>
              <button
                className="voe-btn"
                onClick={() => setIsContactPopupOpen(!isContactPopupOpen)}
                style={{
                  width: "100%",
                  padding: "11px 14px",
                  background: isContactPopupOpen ? `${C.cyan}20` : C.card,
                  border: `1px solid ${isContactPopupOpen ? C.cyan + "45" : C.border}`,
                  borderRadius: isContactPopupOpen ? "10px 10px 0 0" : 10,
                  color: isContactPopupOpen ? C.cyan : C.secondary,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  cursor: "pointer",
                  fontFamily: "'DM Mono', monospace",
                  textTransform: "uppercase",
                  transition: "all 0.18s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <PhoneIcon size={14} />
                {isContactPopupOpen ? "Close" : "Contact Dispatcher"}
              </button>

              {/* Inline call panel */}
              {isContactPopupOpen && (
                <div style={{
                  border: `1px solid ${C.cyan}45`,
                  borderTop: "none",
                  borderRadius: "0 0 10px 10px",
                  overflow: "hidden",
                  animation: "voe-expand 0.22s cubic-bezier(0.22,1,0.36,1) both",
                }}>
                  <VehicleVoiceCall user={currentEmergency.callOp} />
                </div>
              )}
            </div>

          </div>

          {/* Action buttons — pinned bottom */}
          <div style={{
            padding: "14px 18px 18px",
            borderTop: `1px solid ${C.border}`,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            flexShrink: 0,
          }}>
            {patient.status === "assigned" && (
              <>
                <button
                  className="voe-btn"
                  onClick={handlePickedUp}
                  style={{
                    width: "100%",
                    padding: "13px",
                    background: "linear-gradient(135deg, #059669 0%, #10B981 100%)",
                    border: "none",
                    borderRadius: 12,
                    color: "#fff",
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: "0.16em",
                    cursor: "pointer",
                    fontFamily: "'DM Mono', monospace",
                    textTransform: "uppercase",
                    animation: "voe-glow-green 1.8s ease-in-out infinite",
                    transition: "all 0.15s",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                  }}
                >
                  <CheckIcon size={16} />
                  Patient Picked Up
                </button>
                <button
                  className="voe-btn"
                  onClick={handleReject}
                  style={{
                    width: "100%",
                    padding: "11px",
                    background: "rgba(239,68,68,0.08)",
                    border: `1.5px solid rgba(239,68,68,0.3)`,
                    borderRadius: 12,
                    color: C.red,
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: "0.16em",
                    cursor: "pointer",
                    fontFamily: "'DM Mono', monospace",
                    textTransform: "uppercase",
                    transition: "all 0.15s",
                  }}
                >
                  Reject
                </button>
              </>
            )}

            {patient.status === "picked" && (
              <div style={{
                padding: "13px",
                background: `${C.cyan}10`,
                border: `1px solid ${C.cyan}30`,
                borderRadius: 12,
                color: C.cyan,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.16em",
                textAlign: "center",
                fontFamily: "'DM Mono', monospace",
                textTransform: "uppercase",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}>
                <div style={{
                  width: 6, height: 6, borderRadius: "50%",
                  background: C.cyan,
                  animation: "voe-pulse 1s ease-in-out infinite",
                  flexShrink: 0,
                }} />
                Waiting for Hospital
              </div>
            )}

            {patient.status === "onway" && (
              <button
                className="voe-btn"
                onClick={handleDrop}
                disabled={isDone}
                style={{
                  width: "100%",
                  padding: "13px",
                  background: isDone
                    ? "rgba(78,96,128,0.2)"
                    : "linear-gradient(135deg, #1D4ED8 0%, #3B82F6 100%)",
                  border: isDone ? `1px solid ${C.border}` : "none",
                  borderRadius: 12,
                  color: isDone ? C.muted : "#fff",
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  cursor: isDone ? "default" : "pointer",
                  fontFamily: "'DM Mono', monospace",
                  textTransform: "uppercase",
                  animation: isDone ? "none" : "voe-glow-blue 1.8s ease-in-out infinite",
                  transition: "all 0.15s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                {isDone ? (
                  <>
                    <div style={{
                      width: 6, height: 6, borderRadius: "50%",
                      background: C.muted,
                      animation: "voe-pulse 0.6s ease-in-out infinite",
                      flexShrink: 0,
                    }} />
                    Confirming...
                  </>
                ) : (
                  <>
                    <HospitalIcon size={16} />
                    Arrived at Hospital
                  </>
                )}
              </button>
            )}
          </div>
        </div>


        {/* Done overlay */}
        {status === "done" && (
          <div style={{
            position: "absolute",
            inset: 0,
            zIndex: 30,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(11,14,23,0.85)",
            backdropFilter: "blur(8px)",
            animation: "voe-scale-in 0.3s ease both",
          }}>
            <div style={{
              background: C.card,
              border: `1px solid ${C.border}`,
              borderRadius: 20,
              padding: "36px 40px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 20,
              maxWidth: 340,
              width: "90%",
              boxShadow: `0 24px 64px rgba(0,0,0,0.6), 0 0 0 1px ${C.borderAccent}`,
            }}>
              <div style={{
                width: 64, height: 64,
                borderRadius: "50%",
                background: `${C.green}18`,
                border: `2px solid ${C.green}50`,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: C.green,
                boxShadow: `0 0 24px ${C.green}40`,
              }}>
                <CheckIcon size={28} />
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{
                  fontFamily: "'Syne', sans-serif",
                  fontSize: 22,
                  fontWeight: 800,
                  color: C.primary,
                  marginBottom: 8,
                  lineHeight: 1.2,
                }}>
                  Patient Delivered
                </div>
                <div style={{ fontSize: 12, color: C.secondary, lineHeight: 1.5 }}>
                  Patient successfully arrived at the hospital.
                </div>
              </div>
              <button
                className="voe-btn"
                onClick={handleDone}
                style={{
                  width: "100%",
                  padding: "13px",
                  background: "linear-gradient(135deg, #059669 0%, #10B981 100%)",
                  border: "none",
                  borderRadius: 12,
                  color: "#fff",
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: "0.18em",
                  cursor: "pointer",
                  fontFamily: "'DM Mono', monospace",
                  textTransform: "uppercase",
                  animation: "voe-glow-green 1.8s ease-in-out infinite",
                  transition: "all 0.15s",
                }}
              >
                Done
              </button>
            </div>
          </div>
        )}

      </div>
    </>
  );
};

export default VehicleOngoingEmergency;
