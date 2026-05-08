import { useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useCommand } from "../context/CommandContext";
import ambulanceIcon from "/assets/ambulance_icon.png";

const C = {
    bg:        "#060A10",
    surface:   "#0A0F18",
    card:      "#0E1520",
    border:    "#182030",
    borderHi:  "#243048",
    primary:   "#D8E8F8",
    secondary: "#7A9BC0",
    muted:     "#3E5570",
    green:     "#10B981",
    red:       "#F87171",
    orange:    "#FBBF24",
    cyan:      "#22D3EE",
    blue:      "#60A5FA",
};

const STATUS_MAP = {
    active:  { label: "AVAILABLE",   color: "#10B981" },
    working: { label: "DISPATCHED",  color: "#F87171" },
    offline: { label: "OFFLINE",     color: "#3E5570" },
    broken:  { label: "MAINTENANCE", color: "#FBBF24" },
};

const getStatus = (status, hasEmergency) => {
    if (hasEmergency) return STATUS_MAP.working;
    return STATUS_MAP[status] || STATUS_MAP.offline;
};

const vehicleIcon = new L.Icon({
    iconUrl: ambulanceIcon,
    iconSize: [38, 26],
    iconAnchor: [19, 38],
    popupAnchor: [0, -38],
});

const createSelectedIcon = (color) => L.divIcon({
    className: "",
    html: `<div style="position:relative;width:46px;height:32px;">
        <div style="
            position:absolute;top:-7px;left:-7px;right:-7px;bottom:-7px;
            border-radius:8px;
            border:2px solid ${color};
            box-shadow:0 0 10px ${color}99,0 0 22px ${color}44;
            animation:sel-pulse 1.6s ease-in-out infinite;
        "></div>
        <img src="${ambulanceIcon}" style="width:100%;height:100%;object-fit:contain;position:relative;z-index:1;" />
    </div>`,
    iconSize: [46, 32],
    iconAnchor: [23, 39],
    popupAnchor: [0, -39],
});

const getName = (person) => {
    if (!person) return "Unassigned";
    return person.name || person.firstName || person.email || "Unknown";
};

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');

@keyframes pulse-dot  { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(.85)} }
@keyframes pulse-ring { 0%{transform:translate(-50%,-50%) scale(.8);opacity:.8} 100%{transform:translate(-50%,-50%) scale(2.4);opacity:0} }
@keyframes sel-pulse  { 0%,100%{opacity:1;box-shadow:0 0 10px var(--sc,#60A5FA)99,0 0 22px var(--sc,#60A5FA)44} 50%{opacity:.7;box-shadow:0 0 16px var(--sc,#60A5FA)bb,0 0 32px var(--sc,#60A5FA)66} }

.flm-root * { box-sizing: border-box; }
.flm-root { font-family: 'Rajdhani', sans-serif; }
.flm-mono { font-family: 'IBM Plex Mono', monospace !important; }

.flm-vrow { transition: background 0.12s; border-left: 3px solid transparent; }
.flm-vrow:hover { background: rgba(96,165,250,0.05) !important; }
.flm-vrow.sel { background: rgba(96,165,250,0.09) !important; }

.flm-stat { position: relative; overflow: hidden; }
.flm-stat::after {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--sc) 50%, transparent);
    opacity: .55;
}

.flm-ring {
    position: absolute; top: 50%; left: 50%;
    width: 10px; height: 10px; border-radius: 50%;
    background: #10B981;
    animation: pulse-ring 2s ease-out infinite;
}

.leaflet-container { font-family: 'Rajdhani', sans-serif !important; background: #060A10 !important; }

.flm-tip.leaflet-tooltip { background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; }
.flm-tip.leaflet-tooltip::before { display: none !important; }

::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #182030; border-radius: 2px; }
`;

const FILTERS = ["all", "active", "working", "offline", "broken"];
const FILTER_LABELS = { all: "ALL", active: "AVAIL", working: "DISP", offline: "OFFLINE", broken: "MAINT" };

const Section = ({ label, children }) => (
    <div style={{ marginBottom: 16 }}>
        <div style={{
            fontSize: 9, color: C.muted, letterSpacing: "0.12em",
            marginBottom: 8, fontFamily: "'IBM Plex Mono', monospace",
        }}>{label}</div>
        {children}
    </div>
);

const InfoBox = ({ children, style }) => (
    <div style={{
        padding: "10px 12px", borderRadius: 6,
        background: C.card, border: `1px solid ${C.border}`,
        ...style
    }}>
        {children}
    </div>
);

const AdminFleetMap = () => {
    const { vehicles, emergencies, connected } = useCommand();
    const [filter, setFilter]   = useState("all");
    const [search, setSearch]   = useState("");
    const [selected, setSelected] = useState(null);

    const activeEmergencyMap = useMemo(() => {
        const m = {};
        (emergencies || []).forEach(e => {
            if (["dispatching", "assigned", "active"].includes(e.status)) {
                (e.assignedVehicles || []).forEach(v => { m[String(v._id)] = e; });
            }
        });
        return m;
    }, [emergencies]);

    const counts = useMemo(() => {
        const c = { active: 0, working: 0, offline: 0, broken: 0 };
        (vehicles || []).forEach(v => { if (c[v.status] !== undefined) c[v.status]++; });
        return c;
    }, [vehicles]);

    const filtered = useMemo(() => {
        let list = vehicles || [];
        if (filter !== "all") list = list.filter(v => v.status === filter);
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            list = list.filter(v =>
                v.vin?.toLowerCase().includes(q) ||
                getName(v.driver).toLowerCase().includes(q)
            );
        }
        return list;
    }, [vehicles, filter, search]);

    const mapCenter = useMemo(() => {
        const valid = filtered.filter(v => v.location?.coordinates?.length === 2);
        if (!valid.length) return [7.8731, 80.7718];
        return [
            valid.reduce((s, v) => s + v.location.coordinates[1], 0) / valid.length,
            valid.reduce((s, v) => s + v.location.coordinates[0], 0) / valid.length,
        ];
    }, [filtered]);

    const STAT_CARDS = [
        { key: "active",  label: "AVAILABLE",   count: counts.active,  color: C.green },
        { key: "working", label: "DISPATCHED",  count: counts.working, color: C.red },
        { key: "offline", label: "OFFLINE",     count: counts.offline, color: C.muted },
        { key: "broken",  label: "MAINTENANCE", count: counts.broken,  color: C.orange },
    ];

    return (
        <div className="flm-root" style={{
            height: "100%", width: "100%",
            display: "flex", flexDirection: "column",
            background: C.bg, color: C.primary,
        }}>
            <style>{STYLES}</style>

            {/* ── STATS BAR ─────────────────────────── */}
            <div style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "10px 20px",
                background: C.surface,
                borderBottom: `1px solid ${C.border}`,
                flexShrink: 0,
            }}>
                {/* Live badge */}
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginRight: 6 }}>
                    <div style={{ position: "relative", width: 10, height: 10, flexShrink: 0 }}>
                        {connected && <div className="flm-ring" />}
                        <div style={{
                            width: 10, height: 10, borderRadius: "50%", position: "relative", zIndex: 1,
                            background: connected ? C.green : C.muted,
                            animation: connected ? "pulse-dot 2s ease-in-out infinite" : "none",
                        }} />
                    </div>
                    <span className="flm-mono" style={{
                        fontSize: 10, letterSpacing: "0.1em",
                        color: connected ? C.green : C.muted,
                    }}>
                        {connected ? "LIVE" : "OFFLINE"}
                    </span>
                </div>

                <div style={{ width: 1, height: 28, background: C.border, flexShrink: 0 }} />

                {STAT_CARDS.map(({ key, label, count, color }) => (
                    <div
                        key={key}
                        className="flm-stat"
                        onClick={() => setFilter(filter === key ? "all" : key)}
                        style={{
                            padding: "6px 14px", borderRadius: 6, cursor: "pointer",
                            background: `${color}12`,
                            border: `1px solid ${color}${filter === key ? "55" : "22"}`,
                            minWidth: 88, transition: "border-color 0.15s",
                            "--sc": color,
                        }}
                    >
                        <div className="flm-mono" style={{ fontSize: 9, color, letterSpacing: "0.1em", marginBottom: 2 }}>{label}</div>
                        <div style={{ fontSize: 24, fontWeight: 700, color, lineHeight: 1 }}>{count}</div>
                    </div>
                ))}

                <div style={{ flex: 1 }} />
                <div className="flm-mono" style={{ fontSize: 11, color: C.muted }}>
                    TOTAL <span style={{ color: C.secondary, marginLeft: 6 }}>{(vehicles || []).length}</span>
                </div>
            </div>

            {/* ── BODY ──────────────────────────────── */}
            <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

                {/* ── LEFT: VEHICLE LIST ── */}
                <div style={{
                    width: 268, flexShrink: 0,
                    display: "flex", flexDirection: "column",
                    background: C.surface, borderRight: `1px solid ${C.border}`,
                }}>
                    {/* Search */}
                    <div style={{ padding: "10px 12px", borderBottom: `1px solid ${C.border}` }}>
                        <input
                            placeholder="Search VIN or driver…"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            style={{
                                width: "100%", padding: "7px 10px",
                                background: C.card, border: `1px solid ${C.border}`,
                                borderRadius: 5, color: C.primary,
                                fontSize: 12, outline: "none",
                                fontFamily: "'Rajdhani', sans-serif",
                            }}
                        />
                    </div>

                    {/* Filter pills */}
                    <div style={{
                        display: "flex", flexWrap: "wrap", gap: 4,
                        padding: "8px 12px", borderBottom: `1px solid ${C.border}`,
                    }}>
                        {FILTERS.map(f => {
                            const active = filter === f;
                            const cnt = f === "all" ? (vehicles || []).length : counts[f] ?? 0;
                            return (
                                <button key={f} onClick={() => setFilter(f)} style={{
                                    padding: "3px 8px", borderRadius: 4, cursor: "pointer",
                                    fontSize: 9, fontWeight: 600, letterSpacing: "0.07em",
                                    fontFamily: "'IBM Plex Mono', monospace",
                                    background: active ? `${C.blue}22` : "transparent",
                                    border: `1px solid ${active ? `${C.blue}55` : C.border}`,
                                    color: active ? C.blue : C.muted,
                                    transition: "all 0.12s",
                                }}>
                                    {FILTER_LABELS[f]} <span style={{ opacity: .65 }}>{cnt}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Rows */}
                    <div style={{ flex: 1, overflowY: "auto" }}>
                        {filtered.length === 0 && (
                            <div style={{ padding: 24, textAlign: "center", color: C.muted, fontSize: 12 }}>No vehicles</div>
                        )}
                        {filtered.map(v => {
                            const emg = activeEmergencyMap[String(v._id)];
                            const st  = getStatus(v.status, !!emg);
                            const isSel = selected?._id === v._id;
                            return (
                                <div
                                    key={v._id}
                                    className={`flm-vrow${isSel ? " sel" : ""}`}
                                    onClick={() => setSelected(isSel ? null : { ...v, emergency: emg })}
                                    style={{
                                        padding: "10px 12px", cursor: "pointer",
                                        borderBottom: `1px solid ${C.border}18`,
                                        borderLeftColor: isSel ? st.color : "transparent",
                                    }}
                                >
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                                        <div style={{
                                            width: 7, height: 7, borderRadius: "50%", flexShrink: 0,
                                            background: st.color,
                                            animation: v.status === "working" ? "pulse-dot 1.4s infinite" : "none",
                                        }} />
                                        <span className="flm-mono" style={{ fontSize: 11, fontWeight: 500, color: C.primary, letterSpacing: "0.05em" }}>
                                            {v.vin?.toUpperCase().slice(-6) || "???"}
                                        </span>
                                        <div style={{ flex: 1 }} />
                                        <span style={{
                                            fontSize: 8, padding: "2px 6px", borderRadius: 3, letterSpacing: "0.06em",
                                            fontFamily: "'IBM Plex Mono', monospace",
                                            background: `${st.color}18`, color: st.color,
                                        }}>
                                            {st.label}
                                        </span>
                                    </div>
                                    <div style={{ fontSize: 11, color: C.muted, paddingLeft: 15 }}>
                                        {getName(v.driver)}
                                        {emg && (
                                            <span style={{ color: C.red, marginLeft: 6, fontSize: 10 }}>
                                                · {emg.emergencyType || "Emergency"}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* ── CENTER: MAP ── */}
                <div style={{ flex: 1, position: "relative" }}>
                    <MapContainer center={mapCenter} zoom={8} style={{ height: "100%", width: "100%" }}>
                        <TileLayer
                            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                            attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                        />
                        {filtered.map(v => {
                            const coords = v.location?.coordinates;
                            if (!coords || coords.length !== 2) return null;
                            const [lng, lat] = coords;
                            const emg = activeEmergencyMap[String(v._id)];
                            const st  = getStatus(v.status, !!emg);
                            const isSel = selected?._id === v._id;
                            return (
                                <Marker
                                    key={v._id}
                                    position={[lat, lng]}
                                    icon={isSel ? createSelectedIcon(st.color) : vehicleIcon}
                                    eventHandlers={{ click: () => setSelected({ ...v, emergency: emg }) }}
                                >
                                    <Tooltip direction="top" offset={[0, -30]} opacity={1} permanent={false} className="flm-tip">
                                        <div style={{
                                            background: `${st.color}E8`,
                                            padding: "4px 10px", borderRadius: 4,
                                            color: "#fff", fontSize: 10, fontWeight: 600,
                                            fontFamily: "'IBM Plex Mono', monospace",
                                            letterSpacing: "0.06em", whiteSpace: "nowrap",
                                            display: "flex", alignItems: "center", gap: 6,
                                            boxShadow: `0 4px 18px ${st.color}50`,
                                        }}>
                                            {v.vin?.toUpperCase().slice(-6)}
                                            <span style={{ opacity: 0.75, fontSize: 8 }}>{st.label}</span>
                                        </div>
                                    </Tooltip>
                                </Marker>
                            );
                        })}
                    </MapContainer>
                </div>

                {/* ── RIGHT: DETAIL PANEL ── */}
                {selected && (
                    <div style={{
                        width: 316, flexShrink: 0,
                        background: C.surface,
                        borderLeft: `1px solid ${C.border}`,
                        display: "flex", flexDirection: "column",
                        overflow: "hidden",
                    }}>
                        {/* Panel header */}
                        <div style={{
                            padding: "13px 16px",
                            borderBottom: `1px solid ${C.border}`,
                            display: "flex", alignItems: "center", justifyContent: "space-between",
                        }}>
                            <div>
                                <div className="flm-mono" style={{ fontSize: 9, color: C.muted, letterSpacing: "0.12em", marginBottom: 3 }}>
                                    VEHICLE DETAILS
                                </div>
                                <div className="flm-mono" style={{ fontSize: 15, fontWeight: 600, color: C.primary, letterSpacing: "0.07em" }}>
                                    {selected.vin?.toUpperCase()}
                                </div>
                            </div>
                            <button onClick={() => setSelected(null)} style={{
                                background: "none", border: `1px solid ${C.border}`,
                                borderRadius: 5, color: C.muted, cursor: "pointer",
                                width: 28, height: 28, fontSize: 16, lineHeight: 1,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                transition: "color 0.12s, border-color 0.12s",
                            }}>×</button>
                        </div>

                        <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px" }}>

                            {/* Status */}
                            {(() => {
                                const st = getStatus(selected.status, !!selected.emergency);
                                return (
                                    <div style={{
                                        padding: "11px 13px", borderRadius: 7, marginBottom: 14,
                                        background: `${st.color}12`, border: `1px solid ${st.color}30`,
                                        display: "flex", alignItems: "center", gap: 10,
                                    }}>
                                        <div style={{
                                            width: 9, height: 9, borderRadius: "50%", flexShrink: 0,
                                            background: st.color,
                                            animation: selected.status === "working" ? "pulse-dot 1.4s infinite" : "none",
                                        }} />
                                        <div>
                                            <div className="flm-mono" style={{ fontSize: 11, fontWeight: 600, color: st.color, letterSpacing: "0.07em" }}>
                                                {st.label}
                                            </div>
                                            <div style={{ fontSize: 11, color: C.muted, marginTop: 1, textTransform: "capitalize" }}>
                                                {selected.status}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Emergency */}
                            {selected.emergency && (
                                <Section label="ACTIVE EMERGENCY">
                                    <div style={{
                                        padding: "11px 13px", borderRadius: 7,
                                        background: "rgba(248,113,113,0.08)",
                                        border: "1px solid rgba(248,113,113,0.25)",
                                    }}>
                                        <div style={{ fontSize: 14, fontWeight: 700, color: C.red, marginBottom: 4 }}>
                                            {selected.emergency.emergencyType || "Unknown"}
                                        </div>
                                        <div className="flm-mono" style={{ fontSize: 10, color: C.muted, textTransform: "capitalize" }}>
                                            {selected.emergency.status}
                                        </div>
                                        {selected.emergency.details && (
                                            <div style={{ fontSize: 11, color: C.secondary, marginTop: 6 }}>
                                                {selected.emergency.details}
                                            </div>
                                        )}
                                    </div>
                                </Section>
                            )}

                            {/* Patient */}
                            {selected.emergency?.patients?.[0] && (() => {
                                const p = selected.emergency.patients[0];
                                return (
                                    <Section label="PATIENT">
                                        <InfoBox>
                                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                                                {[["NAME", p.name || "Unknown"], ["AGE", p.age || "N/A"]].map(([k, val]) => (
                                                    <div key={k}>
                                                        <div className="flm-mono" style={{ fontSize: 9, color: C.muted, marginBottom: 2 }}>{k}</div>
                                                        <div style={{ fontSize: 12, color: C.primary }}>{val}</div>
                                                    </div>
                                                ))}
                                            </div>
                                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                                                {[["BP", p.bloodPressure], ["PULSE", p.pulse], ["TEMP", p.temperature]].map(([k, val]) => (
                                                    <div key={k}>
                                                        <div className="flm-mono" style={{ fontSize: 9, color: C.muted, marginBottom: 2 }}>{k}</div>
                                                        <div className="flm-mono" style={{ fontSize: 12, color: C.cyan }}>{val || "—"}</div>
                                                    </div>
                                                ))}
                                            </div>
                                            {p.guardianContact && (
                                                <div style={{ marginTop: 8, fontSize: 10, color: C.muted }}>
                                                    Guardian: {p.guardianContact}
                                                </div>
                                            )}
                                        </InfoBox>
                                    </Section>
                                );
                            })()}

                            {/* Crew */}
                            <Section label="CREW">
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                                    {[["DRIVER", getName(selected.driver)], ["PARAMEDIC", getName(selected.paramedic)]].map(([role, name]) => (
                                        <InfoBox key={role}>
                                            <div className="flm-mono" style={{ fontSize: 9, color: C.muted, marginBottom: 3 }}>{role}</div>
                                            <div style={{ fontSize: 12, color: C.primary }}>{name}</div>
                                        </InfoBox>
                                    ))}
                                </div>
                            </Section>

                            {/* Caller */}
                            {selected.emergency?.caller && (
                                <Section label="CALLER">
                                    <InfoBox>
                                        <div style={{ fontSize: 12, color: C.primary }}>
                                            {selected.emergency.caller.name || "Unknown"}
                                        </div>
                                        <div className="flm-mono" style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                                            {selected.emergency.caller.number}
                                        </div>
                                    </InfoBox>
                                </Section>
                            )}

                            {/* Dispatched by */}
                            {selected.emergency?.callOp && (
                                <Section label="DISPATCHED BY">
                                    <InfoBox>
                                        <div style={{ fontSize: 12, color: C.primary }}>
                                            {selected.emergency.callOp.name || selected.emergency.callOp.email || "Unknown"}
                                        </div>
                                    </InfoBox>
                                </Section>
                            )}

                            {/* Vehicle info */}
                            <Section label="VEHICLE INFO">
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                                    {[["MODEL", selected.model || "N/A"], ["REG NO", selected.registrationNumber || "N/A"]].map(([k, val]) => (
                                        <InfoBox key={k}>
                                            <div className="flm-mono" style={{ fontSize: 9, color: C.muted, marginBottom: 3 }}>{k}</div>
                                            <div className="flm-mono" style={{ fontSize: 12, color: C.primary }}>{val}</div>
                                        </InfoBox>
                                    ))}
                                </div>
                            </Section>

                            {/* Incident location */}
                            {selected.emergency?.location?.coordinates && (
                                <Section label="INCIDENT LOCATION">
                                    <InfoBox>
                                        <div className="flm-mono" style={{ fontSize: 11, color: C.cyan }}>
                                            {selected.emergency.location.coordinates[1]?.toFixed(5)},&nbsp;
                                            {selected.emergency.location.coordinates[0]?.toFixed(5)}
                                        </div>
                                    </InfoBox>
                                </Section>
                            )}

                            {/* Vehicle coordinates */}
                            <Section label="VEHICLE COORDINATES">
                                <InfoBox>
                                    <div className="flm-mono" style={{ fontSize: 11, color: C.cyan }}>
                                        {selected.location?.coordinates?.[1]?.toFixed(5) || "—"},&nbsp;
                                        {selected.location?.coordinates?.[0]?.toFixed(5) || "—"}
                                    </div>
                                    {selected.lastSeen && (
                                        <div style={{ fontSize: 10, color: C.muted, marginTop: 5 }}>
                                            Updated {new Date(selected.lastSeen).toLocaleString()}
                                        </div>
                                    )}
                                </InfoBox>
                            </Section>

                            {/* Low inventory */}
                            {selected.inventoryGaps?.length > 0 && (
                                <Section label="LOW INVENTORY">
                                    <div style={{
                                        padding: "11px 13px", borderRadius: 7,
                                        background: "rgba(251,191,36,0.08)",
                                        border: "1px solid rgba(251,191,36,0.25)",
                                    }}>
                                        {selected.inventoryGaps.map((gap, i) => (
                                            <div key={i} style={{ fontSize: 12, color: C.orange, marginBottom: i < selected.inventoryGaps.length - 1 ? 4 : 0 }}>
                                                {gap.itemName}: −{gap.shortfall}
                                            </div>
                                        ))}
                                    </div>
                                </Section>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminFleetMap;
