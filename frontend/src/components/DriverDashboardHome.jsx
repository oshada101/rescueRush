import { useAuthContext } from "../hooks/useAuthContext";
import { useVehicleContext } from "../hooks/useVehicleContext";
import MapWithMarker from "./MapWithMarker";
import UserImage from "./UserImage";
import ProfileImage from "./ProfileImage";

const C = {
  bg: "#0F1319",
  card: "#1A2035",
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

function Chip({ label, color }) {
  return (
    <span style={{
      fontSize: 10,
      fontWeight: 600,
      color,
      background: color + "22",
      border: `1px solid ${color}55`,
      padding: "2px 8px",
      borderRadius: 20,
      letterSpacing: "0.1em",
      whiteSpace: "nowrap",
    }}>
      {label}
    </span>
  );
}

const DriverDashboardHome = () => {
  const { user } = useAuthContext();
  const { vin, paramedic, location, isConnected, currentEmergency, patient, hospital } = useVehicleContext();

  return (
    <div style={{
      height: "100%",
      display: "flex",
      flexDirection: "column",
      background: C.bg,
      fontFamily: "'Inter', system-ui, sans-serif",
      overflow: "hidden",
    }}>
      {/* Map */}
      <div style={{ flex: 1, minHeight: 0, position: "relative", overflow: "hidden" }}>
        <MapWithMarker location={location} isVehicle="true" />
        {location && (
          <div style={{
            position: "absolute",
            bottom: 10,
            left: 10,
            background: "rgba(15,19,25,0.9)",
            border: `1px solid ${C.border}`,
            borderRadius: 6,
            padding: "4px 10px",
            fontSize: 11,
            fontFamily: "monospace",
            color: C.secondary,
            zIndex: 400,
            backdropFilter: "blur(4px)",
          }}>
            {location.lat?.toFixed(5)}, {location.lng?.toFixed(5)}
          </div>
        )}
      </div>

      {/* Cards panel — fixed height, no scroll */}
      <div style={{
        flexShrink: 0,
        padding: "10px 12px 12px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}>

        {/* Emergency banner */}
        {currentEmergency && (
          <div style={{
            background: "#EF444415",
            border: `1px solid #EF444455`,
            borderRadius: 10,
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: "#EF444420",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill={C.red}>
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: C.red, letterSpacing: "0.12em", marginBottom: 2 }}>
                ACTIVE EMERGENCY
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.primary }}>
                {currentEmergency.emergencyType || currentEmergency.type || "Emergency Response"}
              </div>
            </div>
          </div>
        )}

        {/* Hospital banner */}
        {hospital && (
          <div style={{
            background: "#3B82F615",
            border: `1px solid #3B82F655`,
            borderRadius: 10,
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: "#3B82F620",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.blue} strokeWidth="2.2" strokeLinecap="round">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <line x1="12" y1="8" x2="12" y2="16"/>
                <line x1="8" y1="12" x2="16" y2="12"/>
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: C.blue, letterSpacing: "0.12em", marginBottom: 2 }}>
                EN ROUTE TO HOSPITAL
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.primary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {hospital.name}
                <span style={{ fontSize: 12, fontWeight: 400, color: C.secondary, marginLeft: 8 }}>{hospital.city}</span>
              </div>
            </div>
          </div>
        )}

        {/* Vehicle card */}
        <div style={{
          background: C.card,
          borderRadius: 12,
          border: `1px solid ${C.border}`,
          padding: "14px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}>
          <div>
            <div style={{ fontSize: 11, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>
              Unit
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: C.primary, letterSpacing: "0.08em", fontFamily: "monospace", lineHeight: 1 }}>
              {vin?.toUpperCase() || "—"}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: isConnected ? C.green : C.muted,
              boxShadow: isConnected ? `0 0 8px ${C.green}` : "none",
              display: "inline-block",
              animation: isConnected ? "pulse 2s ease-in-out infinite" : "none",
              flexShrink: 0,
            }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: isConnected ? C.green : C.muted, letterSpacing: "0.06em" }}>
              {isConnected ? "Live" : "Offline"}
            </span>
          </div>
        </div>

        {/* Crew + Patient side by side */}
        <div style={{ display: "flex", gap: 10, alignItems: "stretch" }}>

          {/* Crew card */}
          <div style={{
            flex: 1,
            background: C.card,
            borderRadius: 12,
            border: `1px solid ${C.border}`,
            overflow: "hidden",
            minWidth: 0,
          }}>
            <div style={{
              padding: "8px 12px",
              fontSize: 11,
              fontWeight: 600,
              color: C.muted,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              borderBottom: `1px solid ${C.border}`,
            }}>
              Crew
            </div>

            {/* Driver */}
            <div style={{
              padding: "10px 12px",
              display: "flex",
              alignItems: "center",
              gap: 8,
              borderBottom: `1px solid ${C.border}`,
            }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: `2px solid ${C.blue}50` }}>
                <UserImage user_img={user?.profileImage} rounded="true" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.primary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {user?.firstName} {user?.lastName}
                </div>
                <Chip label="DRIVER" color={C.blue} />
              </div>
            </div>

            {/* Paramedic */}
            <div style={{ padding: "10px 12px", display: "flex", alignItems: "center", gap: 8 }}>
              {paramedic ? (
                <>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: `2px solid ${C.green}50` }}>
                    <ProfileImage user_img={paramedic.profileImage} rounded={true} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.primary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {paramedic.firstName} {paramedic.lastName}
                    </div>
                    <Chip label="MEDIC" color={C.green} />
                  </div>
                </>
              ) : (
                <div style={{ fontSize: 12, color: C.muted, fontStyle: "italic" }}>No paramedic</div>
              )}
            </div>
          </div>

          {/* Patient card */}
          <div style={{
            flex: 1,
            background: C.card,
            borderRadius: 12,
            border: patient ? `1px solid ${C.amber}55` : `1px solid ${C.border}`,
            overflow: "hidden",
            minWidth: 0,
          }}>
            <div style={{
              padding: "8px 12px",
              fontSize: 11,
              fontWeight: 600,
              color: patient ? C.amber : C.muted,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              borderBottom: `1px solid ${C.border}`,
            }}>
              Patient
            </div>
            {patient ? (
              <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  { label: "Name", value: patient.name },
                  { label: "Status", value: patient.status?.toUpperCase(), accent: C.amber },
                  ...(patient.emergencyType ? [{ label: "Type", value: patient.emergencyType }] : []),
                ].map(({ label, value, accent }) => (
                  <div key={label}>
                    <div style={{ fontSize: 10, color: C.muted, marginBottom: 2 }}>{label}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: accent || C.primary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {value || "—"}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: "10px 12px", fontSize: 12, color: C.muted, fontStyle: "italic" }}>
                No active patient
              </div>
            )}
          </div>

        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
      `}</style>
    </div>
  );
};

export default DriverDashboardHome;
