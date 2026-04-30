import { useState, useEffect, useRef } from "react";
import DriverDashboardHome from "./DriverDashboardHome";
import DriverInventoryTab from "./DriverInventoryTab";
import { useLogout } from "../hooks/useLogout";
import { useVehicleContext } from "../hooks/useVehicleContext";
import { useAuthContext } from "../hooks/useAuthContext";
import ScheduleMaintain from "./ScheduleMaintain";
import OfflineBanner from "./OfflineBanner";

const C = {
  bg: "#0A0E1A",
  card: "#111827",
  border: "#1F2937",
  primary: "#F9FAFB",
  muted: "#4B5563",
  active: "#00C853",
  working: "#FF8C00",
  offline: "#4B5563",
  blue: "#3B82F6",
  red: "#FF3B3B",
};

function getStatus(isConnected, currentEmergency) {
  if (!isConnected) return { label: "OFFLINE", color: C.offline };
  if (currentEmergency) return { label: "WORKING", color: C.working };
  return { label: "ACTIVE", color: C.active };
}

function HomeIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  );
}

function WrenchIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>
    </svg>
  );
}

function PackageIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/>
      <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/>
      <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
      <line x1="12" y1="22.08" x2="12" y2="12"/>
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
      <polyline points="16 17 21 12 16 7"/>
      <line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  );
}

const TABS = [
  { id: "home", label: "Home", Icon: HomeIcon },
  { id: "maintainance", label: "Service", Icon: WrenchIcon },
  { id: "inventory", label: "Inventory", Icon: PackageIcon },
];

const DriverDashboard = () => {
  const [activeTab, setActiveTab] = useState("home");
  const [isFlashing, setIsFlashing] = useState(false);
  const { user } = useAuthContext();
  const prevNewEmergency = useRef(null);

  let vehicleCtx = null;
  try {
    vehicleCtx = useVehicleContext();
  } catch (_) {}

  const socket = vehicleCtx?.socket;
  const setSocket = vehicleCtx?.setSocket;
  const isConnected = vehicleCtx?.isConnected ?? false;
  const newEmergency = vehicleCtx?.newEmergency ?? null;
  const currentEmergency = vehicleCtx?.currentEmergency ?? null;

  const { logout } = useLogout();

  // Screen flash when new emergency arrives
  useEffect(() => {
    if (newEmergency && !prevNewEmergency.current) {
      setIsFlashing(true);
      const t = setTimeout(() => setIsFlashing(false), 700);
      return () => clearTimeout(t);
    }
    prevNewEmergency.current = newEmergency;
  }, [newEmergency]);

  const onLogout = async () => {
    if (socket) { socket.disconnect(); setSocket?.(null); }
    await logout();
  };

  const { label: statusLabel, color: statusColor } = getStatus(isConnected, currentEmergency);

  return (
    <div style={{
      height: "100%",
      width: "100%",
      display: "flex",
      flexDirection: "column",
      background: C.bg,
      fontFamily: "'DM Mono', 'Courier New', monospace",
      color: C.primary,
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Screen flash overlay on new_request */}
      {isFlashing && (
        <div style={{
          position: "absolute",
          inset: 0,
          zIndex: 50,
          background: "rgba(255,59,59,0.25)",
          pointerEvents: "none",
          animation: "flashFade 0.7s ease-out forwards",
        }} />
      )}

      {/* Offline banner */}
      <OfflineBanner />

      {/* Status banner */}
      <div style={{
        width: "100%",
        padding: "10px 20px",
        background: statusColor + "18",
        borderBottom: `2px solid ${statusColor}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: statusColor,
            boxShadow: `0 0 8px ${statusColor}`,
            display: "inline-block",
            animation: isConnected ? "dotPulse 2s ease-in-out infinite" : "none",
          }} />
          <span style={{
            fontSize: 14,
            fontWeight: 800,
            letterSpacing: "0.2em",
            color: statusColor,
          }}>
            {statusLabel}
          </span>
        </div>
        <div style={{ fontSize: 11, color: C.muted, letterSpacing: "0.1em" }}>
          {user?.firstName} {user?.lastName}
        </div>
      </div>

      {/* Content area */}
      <div style={{ flex: 1, overflow: "hidden", position: "relative" }}>
        {activeTab === "home" && <DriverDashboardHome />}
        {activeTab === "maintainance" && <ScheduleMaintain />}
        {activeTab === "inventory" && <DriverInventoryTab />}
      </div>

      {/* Bottom navigation */}
      <div style={{
        display: "flex",
        borderTop: `1px solid ${C.border}`,
        background: C.card,
        flexShrink: 0,
        paddingBottom: "env(safe-area-inset-bottom)",
      }}>
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
                padding: "12px 8px",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: active ? C.blue : C.muted,
                borderTop: active ? `2px solid ${C.blue}` : "2px solid transparent",
                transition: "color 0.15s",
                marginTop: -1,
              }}
            >
              <Icon />
              <span style={{ fontSize: 11, fontWeight: active ? 700 : 400, letterSpacing: "0.08em" }}>
                {label.toUpperCase()}
              </span>
            </button>
          );
        })}
        {/* Logout */}
        <button
          onClick={onLogout}
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            padding: "12px 8px",
            background: "none",
            border: "none",
            cursor: "pointer",
            color: C.red,
            borderTop: "2px solid transparent",
            marginTop: -1,
          }}
        >
          <LogoutIcon />
          <span style={{ fontSize: 11, fontWeight: 400, letterSpacing: "0.08em" }}>LOGOUT</span>
        </button>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&display=swap');
        @keyframes flashFade { 0%{opacity:1} 100%{opacity:0} }
        @keyframes dotPulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
      `}</style>
    </div>
  );
};

export default DriverDashboard;
