import { useState, lazy, Suspense } from "react";
import { Users, UserPlus, Map, Truck, BarChart3, Settings } from "lucide-react";
import AdminCreateUser from "./AdminCreateUser";
import AdminUserDetails from "./AdminUserDetails";

const AdminFleetMap = lazy(() => import("./AdminFleetMap"));

const C = {
    bg:     "#060A10",
    surface:"#0A0F18",
    border: "#182030",
    primary:"#C8D8EC",
    muted:  "#3E5570",
    blue:   "#60A5FA",
};

const TABS = [
    { id: "users",       label: "Users",       Icon: Users },
    { id: "create_user", label: "Create User", Icon: UserPlus },
    { id: "fleet_map",   label: "Fleet Map",   Icon: Map },
    { id: "vehicles",    label: "Vehicles",    Icon: Truck },
    { id: "reports",     label: "Reports",     Icon: BarChart3 },
    { id: "settings",    label: "Settings",    Icon: Settings },
];

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');

.adm-root * { box-sizing: border-box; }
.adm-root { font-family: 'Rajdhani', sans-serif; }

.adm-tab {
    position: relative;
    display: flex; align-items: center; gap: 7px;
    padding: 10px 18px;
    font-family: 'Rajdhani', sans-serif;
    font-size: 13px; font-weight: 600; letter-spacing: 0.03em;
    background: none; border: none; cursor: pointer;
    transition: color 0.12s;
    white-space: nowrap;
}
.adm-tab::after {
    content: '';
    position: absolute; bottom: -1px; left: 0; right: 0;
    height: 2px;
    background: #60A5FA;
    opacity: 0;
    transform: scaleX(0.4);
    transition: opacity 0.15s, transform 0.15s;
    border-radius: 2px 2px 0 0;
}
.adm-tab:hover { color: #8DC4FA !important; }
.adm-tab:hover::after { opacity: 0.35; transform: scaleX(0.6); }
.adm-tab.active { color: #60A5FA !important; }
.adm-tab.active::after { opacity: 1; transform: scaleX(1); }
`;

const Placeholder = ({ title }) => (
    <div style={{
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        height: "100%", gap: 10,
        color: "#3E5570", fontFamily: "'IBM Plex Mono', monospace",
    }}>
        <span style={{ fontSize: 11, letterSpacing: "0.12em" }}>{title.toUpperCase()}</span>
        <span style={{ fontSize: 10, opacity: 0.5 }}>coming soon</span>
    </div>
);

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState("users");

    return (
        <div className="adm-root" style={{
            height: "100%", width: "100%",
            display: "flex", flexDirection: "column",
            background: C.bg, color: C.primary,
        }}>
            <style>{STYLES}</style>

            {/* ── HEADER + TABS ── */}
            <div style={{
                background: C.surface,
                borderBottom: `1px solid ${C.border}`,
                padding: "14px 24px 0",
                flexShrink: 0,
            }}>
                {/* Title row */}
                <div style={{
                    display: "flex", alignItems: "baseline", gap: 12, marginBottom: 14,
                }}>
                    <h1 style={{
                        margin: 0, fontSize: 20, fontWeight: 700,
                        color: C.primary, letterSpacing: "0.02em",
                    }}>
                        Admin Dashboard
                    </h1>
                    <span style={{
                        fontSize: 9, fontWeight: 500, letterSpacing: "0.12em",
                        color: "#F87171", fontFamily: "'IBM Plex Mono', monospace",
                        padding: "2px 7px", borderRadius: 3,
                        background: "rgba(248,113,113,0.1)",
                        border: "1px solid rgba(248,113,113,0.2)",
                    }}>
                        ADMIN
                    </span>
                </div>

                {/* Tab row */}
                <div style={{
                    display: "flex", gap: 0,
                    borderBottom: `1px solid ${C.border}`,
                }}>
                    {TABS.map(({ id, label, Icon }) => (
                        <button
                            key={id}
                            className={`adm-tab${activeTab === id ? " active" : ""}`}
                            onClick={() => setActiveTab(id)}
                            style={{ color: activeTab === id ? C.blue : C.muted }}
                        >
                            <Icon size={14} />
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {/* ── CONTENT ── */}
            <div style={{
                flex: 1,
                overflow: activeTab === "fleet_map" ? "hidden" : "auto",
                padding: activeTab === "fleet_map" ? 0 : "20px 24px",
            }}>
                {activeTab === "users"       && <AdminUserDetails />}
                {activeTab === "create_user" && <AdminCreateUser />}
                {activeTab === "fleet_map"   && (
                    <Suspense fallback={
                        <div style={{ padding: 20, color: C.muted, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11 }}>
                            Loading map...
                        </div>
                    }>
                        <AdminFleetMap />
                    </Suspense>
                )}
                {activeTab === "vehicles" && <Placeholder title="Vehicles" />}
                {activeTab === "reports"  && <Placeholder title="Reports" />}
                {activeTab === "settings" && <Placeholder title="Settings" />}
            </div>
        </div>
    );
};

export default AdminDashboard;
