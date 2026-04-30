import { useState } from "react";
import CallOpNewEmergencyForm from "./CallOpNewEmergencyForm";
import { useCallopContext } from "../hooks/useCallopContext";
import CallopVoiceCall from "./CallopVoiceCall";
import CallOpOngoingEmergency from "./CallOpOngoingEmergency";
import HospitalStatusTab from "./HospitalStatusTab";

const NAV_ITEMS = [
    { id: "new_emergency",    label: "New Emergency",  icon: "＋" },
    { id: "ongoing_emergency", label: "Ongoing",        icon: "◉"  },
    { id: "hospital_status",  label: "Hospitals",      icon: "✚"  },
    { id: "settings",         label: "Settings",       icon: "⚙"  },
];

const CallOpDashboard = () => {
    const [activeTab, setActiveTab] = useState("new_emergency");
    const { isConnected } = useCallopContext();

    return (
        <div className="h-full w-full flex" style={{ backgroundColor: "#0A0E1A" }}>
            {/* ─── Sidebar nav ─── */}
            <div
                className="flex flex-col h-full shrink-0"
                style={{
                    width: "176px",
                    backgroundColor: "#0A0E1A",
                    borderRight: "1px solid #1F2937",
                }}
            >
                {/* Brand + connection */}
                <div
                    className="px-4 py-3 shrink-0"
                    style={{ borderBottom: "1px solid #1F2937" }}
                >
                    <div
                        className="text-xs font-bold uppercase tracking-widest"
                        style={{ color: "#4B5563", letterSpacing: "0.18em" }}
                    >
                        Call Operator
                    </div>
                    <div className="flex items-center gap-1.5 mt-1.5">
                        <span
                            className="w-1.5 h-1.5 rounded-full"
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

                {/* Navigation */}
                <nav className="flex flex-col pt-1 flex-1 overflow-hidden">
                    {NAV_ITEMS.map((item) => {
                        const active = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => setActiveTab(item.id)}
                                className="flex items-center gap-2.5 px-4 py-2.5 text-left transition-colors w-full"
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
                                    className="text-sm shrink-0"
                                    style={{
                                        width: "16px",
                                        textAlign: "center",
                                        color: active ? "#3B82F6" : "inherit",
                                    }}
                                >
                                    {item.icon}
                                </span>
                                <span
                                    className="text-xs font-semibold uppercase tracking-wide truncate"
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
                    <CallopVoiceCall />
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
                {activeTab === "ongoing_emergency" && <CallOpOngoingEmergency />}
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
