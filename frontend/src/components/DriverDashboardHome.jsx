import { useAuthContext } from "../hooks/useAuthContext";
import { useVehicleContext } from "../hooks/useVehicleContext";
import MapWithMarker from "./MapWithMarker";
import UserImage from "./UserImage";
import ProfileImage from "./ProfileImage";

const C = {
  bg: "#0A0E1A",
  card: "#111827",
  border: "#1F2937",
  primary: "#F9FAFB",
  secondary: "#9CA3AF",
  muted: "#4B5563",
  blue: "#3B82F6",
  green: "#00C853",
  orange: "#FF8C00",
};

function InfoRow({ label, value, accent }) {
  return (
    <div style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "8px 0",
      borderBottom: `1px solid ${C.border}`,
    }}>
      <span style={{ fontSize: 11, letterSpacing: "0.12em", color: C.muted, textTransform: "uppercase" }}>
        {label}
      </span>
      <span style={{
        fontSize: 13,
        fontWeight: 600,
        color: accent || C.primary,
        fontFamily: "monospace",
      }}>
        {value || "—"}
      </span>
    </div>
  );
}

function Card({ title, children, style }) {
  return (
    <div style={{
      background: C.card,
      borderRadius: 12,
      border: `1px solid ${C.border}`,
      padding: "14px 16px",
      ...style,
    }}>
      <div style={{
        fontSize: 10,
        letterSpacing: "0.18em",
        color: C.muted,
        textTransform: "uppercase",
        marginBottom: 10,
        fontFamily: "monospace",
      }}>
        {title}
      </div>
      {children}
    </div>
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
      fontFamily: "'DM Mono', 'Courier New', monospace",
      overflow: "hidden",
    }}>
      {/* Map — 50% viewport height */}
      <div style={{ height: "50vh", flexShrink: 0, position: "relative" }}>
        <MapWithMarker location={location} isVehicle="true" />
        {/* Location overlay */}
        {location && (
          <div style={{
            position: "absolute",
            bottom: 12,
            left: 12,
            background: "rgba(10,14,26,0.85)",
            border: `1px solid ${C.border}`,
            borderRadius: 8,
            padding: "6px 10px",
            fontSize: 11,
            fontFamily: "monospace",
            color: C.secondary,
            backdropFilter: "blur(4px)",
            zIndex: 400,
          }}>
            {location.lat?.toFixed(5)}, {location.lng?.toFixed(5)}
          </div>
        )}
      </div>

      {/* Info cards — scrollable */}
      <div style={{
        flex: 1,
        overflowY: "auto",
        padding: "12px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}>
        {/* Current emergency banner */}
        {currentEmergency && (
          <div style={{
            background: "rgba(255,140,0,0.1)",
            border: `1px solid ${C.orange}`,
            borderRadius: 12,
            padding: "12px 16px",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}>
            <span style={{ fontSize: 20 }}>🚨</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.orange, letterSpacing: "0.1em" }}>
                ON EMERGENCY
              </div>
              <div style={{ fontSize: 13, color: C.primary, marginTop: 2 }}>
                {currentEmergency.emergencyType || currentEmergency.type || "Active emergency"}
              </div>
            </div>
          </div>
        )}

        {/* Hospital en-route */}
        {hospital && (
          <div style={{
            background: "rgba(59,130,246,0.08)",
            border: `1px solid ${C.blue}`,
            borderRadius: 12,
            padding: "12px 16px",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}>
            <span style={{ fontSize: 20 }}>🏥</span>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.blue, letterSpacing: "0.1em" }}>
                EN ROUTE TO HOSPITAL
              </div>
              <div style={{ fontSize: 13, color: C.primary, marginTop: 2 }}>
                {hospital.name} — {hospital.city}
              </div>
            </div>
          </div>
        )}

        {/* Vehicle + Driver row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Card title="Vehicle">
            <InfoRow label="VIN" value={vin?.toUpperCase()} />
            <InfoRow
              label="Socket"
              value={isConnected ? "LIVE" : "OFFLINE"}
              accent={isConnected ? C.green : C.muted}
            />
          </Card>

          <Card title="Driver">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: `1px solid ${C.border}` }}>
                <UserImage user_img={user.profileImage} rounded="true" />
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: C.primary }}>
                  {user.firstName} {user.lastName}
                </div>
                <div style={{ fontSize: 10, color: C.muted, marginTop: 1 }}>
                  {user.email}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Paramedic */}
        <Card title="Paramedic">
          {paramedic ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: `1px solid ${C.border}` }}>
                <ProfileImage user_img={paramedic.profileImage} rounded={true} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.primary }}>
                  {paramedic.firstName} {paramedic.lastName}
                </div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                  {paramedic.email}
                </div>
              </div>
              <span style={{
                fontSize: 10,
                fontWeight: 700,
                color: C.green,
                background: C.green + "18",
                padding: "3px 8px",
                borderRadius: 20,
                letterSpacing: "0.1em",
              }}>
                ONLINE
              </span>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: C.muted, textAlign: "center", padding: "8px 0" }}>
              No paramedic connected
            </div>
          )}
        </Card>

        {/* Patient (if active) */}
        {patient && (
          <Card title="Patient">
            <InfoRow label="Name" value={patient.name} />
            <InfoRow label="Status" value={patient.status?.toUpperCase()} accent={C.orange} />
            {patient.emergencyType && <InfoRow label="Emergency" value={patient.emergencyType} />}
          </Card>
        )}
      </div>
    </div>
  );
};

export default DriverDashboardHome;
