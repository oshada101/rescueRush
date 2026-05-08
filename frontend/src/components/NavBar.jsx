import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuthContext } from "../hooks/useAuthContext";
import { useLogout } from "../hooks/useLogout";
import { useVehicleContext } from "../hooks/useVehicleContext";
import UserImage from "./UserImage";

const C = {
    bg:     "#060A10",
    border: "#182030",
    text:   "#C8D8EC",
    muted:  "#3E5570",
    card:   "#0A0F18",
    red:    "#F87171",
    blue:   "#60A5FA",
};

const ROLE_COLORS = {
    admin:           "#F87171",
    calloperator:    "#22D3EE",
    driver:          "#10B981",
    paramedic:       "#FBBF24",
    hospitalstaff:   "#A78BFA",
    patient:         "#60A5FA",
    resourcesmanager:"#FB923C",
};

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');

.nb-root * { box-sizing: border-box; }
.nb-root { font-family: 'Rajdhani', sans-serif; }

.nb-btn { transition: background 0.12s, border-color 0.12s; }
.nb-btn:hover { background: rgba(96,165,250,0.06) !important; border-color: #243048 !important; }

.nb-item { transition: background 0.1s; display: block; padding: 8px 12px; font-size: 13px; border-radius: 5px; text-decoration: none; }
.nb-item:hover { background: rgba(96,165,250,0.07) !important; }

.nb-logout { transition: background 0.1s; width: 100%; text-align: left; padding: 8px 12px; font-size: 13px; border-radius: 5px; background: none; border: none; cursor: pointer; }
.nb-logout:hover { background: rgba(248,113,113,0.1) !important; }

.nb-scan {
    position: absolute; bottom: 0; left: 0; right: 0; height: 1px;
    background: linear-gradient(90deg, transparent 0%, #60A5FA22 30%, #60A5FA55 50%, #60A5FA22 70%, transparent 100%);
}
`;

const NavBar = () => {
    const { user } = useAuthContext();
    const [open, setOpen] = useState(false);

    let vehicleContext = null;
    try {
        if (user?.role === "driver") vehicleContext = useVehicleContext();
    } catch (_) {}

    const { logout } = useLogout();

    const onLogout = async () => {
        if (user?.role === "driver" && vehicleContext?.socket) {
            vehicleContext.socket.disconnect();
            vehicleContext.setSocket(null);
        }
        await logout();
    };

    const initials = user
        ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
        : "";

    const roleColor = ROLE_COLORS[user?.role?.toLowerCase()] ?? C.blue;

    return (
        <nav className="nb-root" style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            height: "52px",
            padding: "0 20px",
            background: user ? C.bg : "transparent",
            borderBottom: user ? `1px solid ${C.border}` : "none",
            boxSizing: "border-box",
            zIndex: 20,
            flexShrink: 0,
        }}>
            <style>{STYLES}</style>

            {/* Scan line accent */}
            {user && <div className="nb-scan" />}

            {/* Logo */}
            <Link to="/" style={{ display: "flex", alignItems: "center", height: "100%", textDecoration: "none" }}>
                <img
                    src="/assets/rescueRushLogo.svg"
                    alt="RescueRush"
                    style={{ height: "58%", objectFit: "contain" }}
                />
            </Link>

            {/* User menu */}
            {user && (
                <div style={{ position: "relative" }}>
                    <button
                        className="nb-btn"
                        onClick={() => setOpen(v => !v)}
                        style={{
                            display: "flex", alignItems: "center", gap: 10,
                            background: open ? "rgba(96,165,250,0.06)" : "none",
                            border: `1px solid ${open ? "#243048" : "transparent"}`,
                            borderRadius: 8, padding: "5px 12px 5px 5px",
                            cursor: "pointer", color: C.text,
                        }}
                    >
                        {/* Avatar */}
                        <div style={{
                            width: 30, height: 30, borderRadius: "50%", overflow: "hidden", flexShrink: 0,
                            background: `${roleColor}18`,
                            border: `1.5px solid ${roleColor}40`,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 11, fontWeight: 700,
                            color: roleColor,
                            fontFamily: "'IBM Plex Mono', monospace",
                        }}>
                            {user.profileImage
                                ? <UserImage user_img={user.profileImage} rounded />
                                : (initials || "?")}
                        </div>

                        {/* Name + role */}
                        <div style={{ textAlign: "left" }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: C.text, lineHeight: 1.2, userSelect: "none" }}>
                                {user.firstName} {user.lastName}
                            </div>
                            <div style={{
                                fontSize: 9, fontWeight: 500, color: roleColor,
                                letterSpacing: "0.1em", textTransform: "uppercase",
                                fontFamily: "'IBM Plex Mono', monospace", lineHeight: 1.2,
                            }}>
                                {user.role}
                            </div>
                        </div>

                        {/* Chevron */}
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none"
                            stroke={C.muted} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                            style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s", marginLeft: 2 }}>
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>

                    {/* Dropdown */}
                    {open && (
                        <>
                            <div style={{ position: "fixed", inset: 0, zIndex: 30 }} onClick={() => setOpen(false)} />
                            <div style={{
                                position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 40,
                                minWidth: 180,
                                background: C.card,
                                border: `1px solid ${C.border}`,
                                borderRadius: 8, overflow: "hidden",
                                boxShadow: "0 12px 32px rgba(0,0,0,0.6)",
                            }}>
                                {/* Header */}
                                <div style={{
                                    padding: "10px 12px 8px",
                                    borderBottom: `1px solid ${C.border}`,
                                    display: "flex", alignItems: "center", gap: 9,
                                }}>
                                    <div style={{
                                        width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                                        background: `${roleColor}18`,
                                        border: `1.5px solid ${roleColor}40`,
                                        display: "flex", alignItems: "center", justifyContent: "center",
                                        fontSize: 11, fontWeight: 700, color: roleColor,
                                        fontFamily: "'IBM Plex Mono', monospace",
                                        overflow: "hidden",
                                    }}>
                                        {user.profileImage
                                            ? <UserImage user_img={user.profileImage} rounded />
                                            : (initials || "?")}
                                    </div>
                                    <div>
                                        <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>
                                            {user.firstName} {user.lastName}
                                        </div>
                                        <div style={{
                                            fontSize: 9, color: roleColor, letterSpacing: "0.1em",
                                            textTransform: "uppercase", fontFamily: "'IBM Plex Mono', monospace",
                                        }}>
                                            {user.role}
                                        </div>
                                    </div>
                                </div>

                                {/* Links */}
                                <div style={{ padding: "6px" }}>
                                    <Link
                                        to="/"
                                        className="nb-item"
                                        onClick={() => setOpen(false)}
                                        style={{ color: C.text }}
                                    >
                                        Profile
                                    </Link>
                                </div>

                                <div style={{ padding: "0 6px 6px", borderTop: `1px solid ${C.border}` }}>
                                    <div style={{ height: 6 }} />
                                    <button className="nb-logout" onClick={onLogout} style={{ color: C.red }}>
                                        Log out
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}
        </nav>
    );
};

export default NavBar;
