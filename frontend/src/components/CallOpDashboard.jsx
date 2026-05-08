import { useState } from "react";
import CallOpNewEmergencyForm from "./CallOpNewEmergencyForm";
import { useCallopContext } from "../hooks/useCallopContext";
import CallopVoiceCall from "./CallopVoiceCall";
import CallOpOngoingEmergency from "./CallOpOngoingEmergency";
import HospitalStatusTab from "./HospitalStatusTab";
import { useAuthContext } from "../hooks/useAuthContext";
import { useLogout } from "../hooks/useLogout";
import UserImage from "./UserImage";
import useVoiceCall from "../hooks/useVoiceCall";

const NAV_ITEMS = [
    { id: "new_emergency",    label: "New Emergency",  icon: "＋" },
    { id: "ongoing_emergency", label: "Ongoing",        icon: "◉"  },
    { id: "hospital_status",  label: "Hospitals",      icon: "✚"  },
    { id: "settings",         label: "Settings",       icon: "⚙"  },
];

const CallOpDashboard = () => {
    const [activeTab, setActiveTab] = useState("new_emergency");
    const { isConnected } = useCallopContext();
    const { user } = useAuthContext();
    const { logout } = useLogout();
    const voiceCall = useVoiceCall();

    const initials = user
        ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
        : "";

    return (
        <div className="h-full w-full flex" style={{ backgroundColor: "#0A0E1A" }}>
            {/* ─── Sidebar nav ─── */}
            <div
                className="flex flex-col h-full shrink-0"
                style={{
                    width: "280px",
                    backgroundColor: "#0A0E1A",
                    borderRight: "1px solid #1F2937",
                }}
            >
                {/* User profile header */}
                <div
                    className="px-4 py-3 shrink-0 flex items-center gap-3"
                    style={{ borderBottom: "1px solid #1F2937" }}
                >
                    <div style={{
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        overflow: "hidden",
                        background: "#1C2740",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                        fontWeight: 700,
                        color: "#4B5A72",
                        flexShrink: 0,
                    }}>
                        {user?.profileImage ? (
                            <UserImage user_img={user.profileImage} rounded />
                        ) : (
                            initials || "?"
                        )}
                    </div>
                    <div className="flex flex-col min-w-0">
                        <span className="text-sm font-semibold truncate" style={{ color: "#F9FAFB" }}>
                            {user?.firstName} {user?.lastName}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{
                                    backgroundColor: isConnected ? "#00C853" : "#4B5563",
                                    boxShadow: isConnected ? "0 0 4px #00C853" : "none",
                                }}
                            />
                            <span
                                className="text-xs font-medium"
                                style={{ color: isConnected ? "#00C853" : "#4B5563" }}
                            >
                                {isConnected ? "Live" : "Offline"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex flex-col pt-1 flex-1 overflow-hidden">
                    {NAV_ITEMS.map((item) => {
                        const active = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => setActiveTab(item.id)}
                                className="flex items-center gap-3 px-5 py-3.5 text-left transition-colors w-full"
                                style={{
                                    backgroundColor: active ? "#111827" : "transparent",
                                    color: active ? "#F9FAFB" : "#4B5563",
                                    borderLeft: `2px solid ${active ? "#3B82F6" : "transparent"}`,
                                }}
                                onMouseEnter={(e) => {
                                    if (!active) {
                                        e.currentTarget.style.color = "#9CA3AF";
                                        e.currentTarget.style.backgroundColor = "rgba(31,41,55,0.4)";
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (!active) {
                                        e.currentTarget.style.color = "#4B5563";
                                        e.currentTarget.style.backgroundColor = "transparent";
                                    }
                                }}
                            >
                                <span
                                    className="text-base shrink-0"
                                    style={{
                                        width: "20px",
                                        textAlign: "center",
                                        color: active ? "#3B82F6" : "inherit",
                                    }}
                                >
                                    {item.icon}
                                </span>
                                <span
                                    className="text-sm font-semibold uppercase tracking-wide truncate"
                                    style={{ letterSpacing: "0.06em" }}
                                >
                                    {item.label}
                                </span>
                            </button>
                        );
                    })}
                </nav>

                {/* Voice call bottom panel */}
                <div
                    className="shrink-0 p-3"
                    style={{ borderTop: "1px solid #1F2937" }}
                >
                    <CallopVoiceCall voiceCall={voiceCall} />
                </div>

                {/* Logout */}
                <div
                    className="shrink-0 px-3 pb-3"
                >
                    <button
                        onClick={logout}
                        className="flex items-center gap-3 px-5 py-3 w-full rounded-md transition-colors"
                        style={{ color: "#EF4444", background: "transparent" }}
                        onMouseEnter={(e) => e.currentTarget.style.background = "rgba(239,68,68,0.08)"}
                        onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        <span className="text-sm font-semibold uppercase tracking-wide" style={{ letterSpacing: "0.06em" }}>
                            Log out
                        </span>
                    </button>
                </div>
            </div>

            {/* ─── Content area ─── */}
            <div
                className="flex-1 min-w-0 h-full overflow-hidden"
                style={{ backgroundColor: "#0D1220" }}
            >
                {activeTab === "new_emergency" && (
                    <CallOpNewEmergencyForm setActiveTab={setActiveTab} />
                )}
                {activeTab === "ongoing_emergency" && <CallOpOngoingEmergency voiceCall={voiceCall} />}
                {activeTab === "hospital_status" && <HospitalStatusTab />}
                {activeTab === "settings" && (
                    <div className="flex flex-col items-center justify-center h-full gap-2">
                        <span className="text-2xl" style={{ color: "#1F2937" }}>⚙</span>
                        <p
                            className="text-xs uppercase tracking-widest font-medium"
                            style={{ color: "#4B5563" }}
                        >
                            Settings
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CallOpDashboard;
