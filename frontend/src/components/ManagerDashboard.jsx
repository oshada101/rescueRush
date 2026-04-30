import { useState, useEffect, useCallback } from "react";
import { useAuthContext } from "../hooks/useAuthContext";
import { colors } from "../styles/designTokens";
import StatusBadge from "./ui/StatusBadge";

// ─── Light theme ─────────────────────────────────────────────────────────────
const L = {
    bg:            '#F7F8FA',
    card:          '#FFFFFF',
    border:        '#E5E7EB',
    hover:         '#F3F4F6',
    textPrimary:   '#111827',
    textSecondary: '#6B7280',
    textMuted:     '#9CA3AF',
    accentBlue:    '#2563EB',
    accentBlueBg:  'rgba(37,99,235,0.07)',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function statusDot(status) {
    const colorMap = {
        active:  colors.status.active,
        working: colors.status.working,
        offline: colors.status.offline,
        broken:  colors.status.broken,
    };
    const color = colorMap[status] || colors.status.offline;
    const pulse = status === 'active' || status === 'working';
    return (
        <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 10, height: 10 }}>
            {pulse && (
                <span style={{ position: 'absolute', width: '100%', height: '100%', borderRadius: '50%', backgroundColor: color, opacity: 0.35, animation: 'mgr-ping 1.4s ease-in-out infinite' }} />
            )}
            <span style={{ position: 'relative', width: 7, height: 7, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
        </span>
    );
}

function timeAgo(date) {
    if (!date) return '—';
    const diff = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (diff < 60)    return `${diff}s ago`;
    if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
}

function formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ─── Fleet Panel ─────────────────────────────────────────────────────────────

function FleetPanel({ token }) {
    const [vehicles, setVehicles] = useState([]);
    const [loading,  setLoading]  = useState(true);
    const [error,    setError]    = useState(null);

    useEffect(() => {
        if (!token) return;
        setLoading(true);
        fetch('/api/command/vehicles', { headers: { Authorization: `Bearer ${token}` } })
            .then(r => r.json())
            .then(data => {
                if (data.error) throw new Error(data.error);
                setVehicles(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch(e => { setError(e.message); setLoading(false); });
    }, [token]);

    const counts = {
        active:  vehicles.filter(v => v.status === 'active').length,
        working: vehicles.filter(v => v.status === 'working').length,
        offline: vehicles.filter(v => v.status === 'offline').length,
        broken:  vehicles.filter(v => v.status === 'broken').length,
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            {/* Summary bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '10px 20px', borderBottom: `1px solid ${L.border}`, flexShrink: 0, flexWrap: 'wrap' }}>
                {Object.entries(counts).map(([s, n]) => (
                    <span key={s} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12 }}>
                        {statusDot(s)}
                        <span style={{ color: L.textSecondary }}>{n} {s}</span>
                    </span>
                ))}
                <span style={{ marginLeft: 'auto', fontSize: 11, color: L.textMuted }}>{vehicles.length} total</span>
            </div>

            {loading && <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: L.textMuted, fontSize: 13 }}>Loading fleet…</div>}
            {error   && <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: colors.emergency.red, fontSize: 13 }}>{error}</div>}

            {!loading && !error && (
                <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead>
                            <tr style={{ borderBottom: `1px solid ${L.border}`, backgroundColor: '#FAFAFA' }}>
                                {['VIN', 'Status', 'Driver', 'Paramedic', 'Last Seen'].map(h => (
                                    <th key={h} style={{ padding: '9px 18px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: L.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {vehicles.map((v, i) => (
                                <tr key={v._id} style={{ borderBottom: `1px solid ${L.border}`, backgroundColor: i % 2 === 1 ? '#FAFAFA' : '#FFFFFF', transition: 'background 0.1s' }}
                                    onMouseEnter={e => e.currentTarget.style.backgroundColor = '#EFF6FF'}
                                    onMouseLeave={e => e.currentTarget.style.backgroundColor = i % 2 === 1 ? '#FAFAFA' : '#FFFFFF'}>
                                    <td style={{ padding: '11px 18px' }}>
                                        <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700, color: L.textPrimary }}>{v.vin}</span>
                                    </td>
                                    <td style={{ padding: '11px 18px' }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            {statusDot(v.status)}
                                            <StatusBadge status={v.status} />
                                        </span>
                                    </td>
                                    <td style={{ padding: '11px 18px', fontSize: 12, color: L.textSecondary }}>
                                        {v.driverName || <span style={{ color: L.textMuted }}>—</span>}
                                    </td>
                                    <td style={{ padding: '11px 18px', fontSize: 12, color: L.textSecondary }}>
                                        {v.paramedicName || <span style={{ color: L.textMuted }}>—</span>}
                                    </td>
                                    <td style={{ padding: '11px 18px', fontSize: 11, fontFamily: 'monospace', color: L.textMuted }}>
                                        {timeAgo(v.lastSeen)}
                                    </td>
                                </tr>
                            ))}
                            {vehicles.length === 0 && (
                                <tr><td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: L.textMuted, fontSize: 13 }}>No vehicles found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

// ─── Depot Panel ─────────────────────────────────────────────────────────────

function DepotPanel({ token }) {
    const [depots,   setDepots]  = useState([]);
    const [loading,  setLoading] = useState(true);
    const [error,    setError]   = useState(null);
    const [expanded, setExpanded] = useState({});

    useEffect(() => {
        if (!token) return;
        setLoading(true);
        fetch('/api/depot', { headers: { Authorization: `Bearer ${token}` } })
            .then(r => r.json())
            .then(data => {
                if (data.error) throw new Error(data.error);
                setDepots(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch(e => { setError(e.message); setLoading(false); });
    }, [token]);

    const toggle = id => setExpanded(p => ({ ...p, [id]: !p[id] }));

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            {loading && <div style={{ textAlign: 'center', padding: 32, color: L.textMuted, fontSize: 13 }}>Loading depots…</div>}
            {error   && <div style={{ color: colors.emergency.red, fontSize: 13 }}>{error}</div>}
            {!loading && !error && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {depots.length === 0 && <p style={{ textAlign: 'center', color: L.textMuted, fontSize: 13, padding: 32 }}>No depots registered</p>}
                    {depots.map(depot => {
                        const warnings = depot.inventory?.filter(i => i.quantity <= i.minThreshold) || [];
                        const isOpen   = expanded[depot._id];
                        return (
                            <div key={depot._id} style={{ borderRadius: 10, overflow: 'hidden', backgroundColor: L.card, border: `1px solid ${warnings.length > 0 ? '#FCA5A5' : L.border}`, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                                <button onClick={() => toggle(depot._id)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 14px', background: isOpen ? L.hover : 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <div style={{ width: 3, height: 24, borderRadius: 4, backgroundColor: warnings.length > 0 ? colors.emergency.red : L.accentBlue, flexShrink: 0 }} />
                                        <div>
                                            <div style={{ fontSize: 13, fontWeight: 600, color: L.textPrimary, fontFamily: "'Outfit', sans-serif" }}>{depot.name}</div>
                                            <div style={{ fontSize: 11, color: L.textMuted }}>{depot.city} · {depot.vehicles?.length || 0} vehicles{depot.manager?.name ? ` · ${depot.manager.name}` : ''}</div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        {warnings.length > 0 && (
                                            <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 700, backgroundColor: '#FEE2E2', color: colors.emergency.red }}>
                                                {warnings.length} low
                                            </span>
                                        )}
                                        <span style={{ color: L.textMuted, fontSize: 11 }}>{isOpen ? '▲' : '▼'}</span>
                                    </div>
                                </button>

                                {isOpen && (
                                    <div style={{ borderTop: `1px solid ${L.border}` }}>
                                        {(!depot.inventory || depot.inventory.length === 0) && (
                                            <p style={{ padding: '10px 14px', fontSize: 12, color: L.textMuted }}>No inventory recorded</p>
                                        )}
                                        {depot.inventory?.map(item => {
                                            const pct   = item.minThreshold > 0 ? Math.min(100, Math.round((item.quantity / item.minThreshold) * 100)) : 100;
                                            const isLow = item.quantity <= item.minThreshold;
                                            return (
                                                <div key={item._id || item.itemName} style={{ padding: '10px 14px', borderBottom: `1px solid ${L.border}` }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                                        <span style={{ fontSize: 12, fontWeight: 500, color: isLow ? colors.emergency.red : L.textPrimary }}>{item.itemName}</span>
                                                        <span style={{ fontSize: 11, fontFamily: 'monospace', color: isLow ? colors.emergency.red : L.textSecondary }}>
                                                            {item.quantity}/{item.minThreshold} {item.unit}
                                                        </span>
                                                    </div>
                                                    <div style={{ height: 5, borderRadius: 99, backgroundColor: L.border, overflow: 'hidden' }}>
                                                        <div style={{ height: '100%', borderRadius: 99, width: `${pct}%`, backgroundColor: isLow ? colors.emergency.red : L.accentBlue, transition: 'width 0.4s ease' }} />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// ─── Schedule Panel (weekly calendar) ───────────────────────────────────────

const DAY_SHORT   = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SHIFT_STYLE = {
    day:   { bg: '#FEF9C3', color: '#92400E', border: '#FDE68A' },
    night: { bg: '#EFF6FF', color: '#1E40AF', border: '#BFDBFE' },
};

function getWeekDays() {
    const today  = new Date();
    const dow    = today.getDay(); // 0=Sun
    const offset = dow === 0 ? -6 : 1 - dow; // Monday = 0
    return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today);
        d.setDate(today.getDate() + offset + i);
        return d;
    });
}

function SchedulePanel({ token }) {
    const [shifts,  setShifts]  = useState([]);
    const [loading, setLoading] = useState(true);
    const [error,   setError]   = useState(null);

    useEffect(() => {
        if (!token) return;
        setLoading(true);
        fetch('/api/resources/schedule', { headers: { Authorization: `Bearer ${token}` } })
            .then(r => r.json())
            .then(data => {
                if (data.error) throw new Error(data.error);
                setShifts(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch(e => { setError(e.message); setLoading(false); });
    }, [token]);

    const weekDays   = getWeekDays();
    const todayStr   = new Date().toDateString();

    const shiftsByDay = weekDays.map(day =>
        shifts.filter(s => new Date(s.date).toDateString() === day.toDateString())
    );

    return (
        <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
            {loading && <div style={{ textAlign: 'center', padding: 32, color: L.textMuted, fontSize: 13 }}>Loading schedule…</div>}
            {error   && <div style={{ color: colors.emergency.red, fontSize: 13 }}>{error}</div>}
            {!loading && !error && (
                <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <span style={{ fontSize: 12, color: L.textMuted, fontFamily: 'monospace' }}>
                            Week of {weekDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {weekDays[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <div style={{ display: 'flex', gap: 10, fontSize: 11 }}>
                            {Object.entries(SHIFT_STYLE).map(([k, s]) => (
                                <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <span style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: s.bg, border: `1px solid ${s.border}` }} />
                                    <span style={{ color: L.textMuted, textTransform: 'capitalize' }}>{k}</span>
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* 7-column grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1, border: `1px solid ${L.border}`, borderRadius: 10, overflow: 'hidden', backgroundColor: L.border }}>
                        {weekDays.map((day, i) => {
                            const isToday = day.toDateString() === todayStr;
                            const dayShifts = shiftsByDay[i];
                            return (
                                <div key={i} style={{ backgroundColor: isToday ? '#EFF6FF' : L.card, display: 'flex', flexDirection: 'column', minHeight: 140 }}>
                                    {/* Day header */}
                                    <div style={{ padding: '8px 6px', borderBottom: `1px solid ${L.border}`, textAlign: 'center', backgroundColor: isToday ? '#DBEAFE' : '#F9FAFB' }}>
                                        <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: isToday ? L.accentBlue : L.textMuted }}>
                                            {DAY_SHORT[i]}
                                        </div>
                                        <div style={{ fontSize: 17, fontWeight: 700, fontFamily: "'Outfit', sans-serif", color: isToday ? L.accentBlue : L.textPrimary, lineHeight: 1.2, marginTop: 1 }}>
                                            {day.getDate()}
                                        </div>
                                        {isToday && <div style={{ width: 4, height: 4, borderRadius: '50%', backgroundColor: L.accentBlue, margin: '3px auto 0' }} />}
                                    </div>

                                    {/* Shift blocks */}
                                    <div style={{ flex: 1, padding: '5px 3px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                                        {dayShifts.length === 0 && (
                                            <div style={{ color: '#D1D5DB', fontSize: 10, textAlign: 'center', marginTop: 14 }}>—</div>
                                        )}
                                        {dayShifts.map(s => {
                                            const ss = SHIFT_STYLE[s.shift] || { bg: '#F3F4F6', color: '#374151', border: '#D1D5DB' };
                                            return (
                                                <div key={s._id} title={`${s.shift} · ${s.location || ''}`} style={{
                                                    backgroundColor: ss.bg, border: `1px solid ${ss.border}`, borderRadius: 4,
                                                    padding: '3px 5px', fontSize: 10, color: ss.color, cursor: 'default',
                                                }}>
                                                    <div style={{ fontWeight: 700, textTransform: 'capitalize', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.shift}</div>
                                                    {s.location && <div style={{ opacity: 0.75, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 9 }}>{s.location}</div>}
                                                    {Array.isArray(s.user) && s.user.length > 0 && (
                                                        <div style={{ opacity: 0.65, fontSize: 9 }}>{s.user.length} staff</div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}

// ─── Personnel Panel ─────────────────────────────────────────────────────────

const ROLE_CHIP = {
    admin:          { bg: '#FEF3C7', color: '#92400E' },
    manager:        { bg: '#FFF7ED', color: '#9A3412' },
    command:        { bg: '#ECFDF5', color: '#065F46' },
    maintainer:     { bg: '#F0F9FF', color: '#075985' },
    callop:         { bg: '#FDF4FF', color: '#6B21A8' },
    driver:         { bg: '#EFF6FF', color: '#1E40AF' },
    paramedic:      { bg: '#F0FDF4', color: '#166534' },
    hospital_staff: { bg: '#FFF1F2', color: '#9F1239' },
    patient:        { bg: '#F5F3FF', color: '#4C1D95' },
};

const ROLE_ORDER = ['admin', 'manager', 'command', 'maintainer', 'callop', 'driver', 'paramedic', 'hospital_staff', 'patient'];

function PersonnelPanel({ token }) {
    const [users,   setUsers]   = useState([]);
    const [loading, setLoading] = useState(true);
    const [error,   setError]   = useState(null);

    useEffect(() => {
        if (!token) return;
        setLoading(true);
        fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } })
            .then(r => r.json())
            .then(data => {
                if (data.error) throw new Error(data.error);
                setUsers(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch(e => { setError(e.message); setLoading(false); });
    }, [token]);

    const grouped      = users.reduce((acc, u) => { (acc[u.role] = acc[u.role] || []).push(u); return acc; }, {});
    const orderedRoles = ROLE_ORDER.filter(r => grouped[r]);

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            {loading && <div style={{ textAlign: 'center', padding: 32, color: L.textMuted, fontSize: 13 }}>Loading personnel…</div>}
            {error   && <div style={{ color: colors.emergency.red, fontSize: 13 }}>{error}</div>}
            {!loading && !error && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    {orderedRoles.map(role => {
                        const rc = ROLE_CHIP[role] || { bg: '#F3F4F6', color: '#374151' };
                        return (
                            <div key={role}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                                    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', backgroundColor: rc.bg, color: rc.color, fontFamily: "'Outfit', sans-serif" }}>
                                        {role.replace('_', ' ')}
                                    </span>
                                    <span style={{ fontSize: 11, color: L.textMuted }}>{grouped[role].length}</span>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
                                    {grouped[role].map(u => (
                                        <div key={u._id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 9, backgroundColor: L.card, border: `1px solid ${L.border}`, boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
                                            <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: rc.bg, color: rc.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0, fontFamily: "'Outfit', sans-serif" }}>
                                                {(u.name || u.email || '?')[0].toUpperCase()}
                                            </div>
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontSize: 12, fontWeight: 600, color: L.textPrimary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name || '—'}</div>
                                                <div style={{ fontSize: 11, color: L.textMuted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                    {users.length === 0 && <p style={{ textAlign: 'center', color: L.textMuted, fontSize: 13, padding: 32 }}>No users found</p>}
                </div>
            )}
        </div>
    );
}

// ─── Main Dashboard ──────────────────────────────────────────────────────────

const TABS = [
    { id: 'fleet',     label: 'Fleet Overview',  icon: '◈' },
    { id: 'depot',     label: 'Depot Resources', icon: '⬡' },
    { id: 'schedule',  label: 'Shift Schedule',  icon: '◷' },
    { id: 'personnel', label: 'Personnel',       icon: '◉' },
];

const ManagerDashboard = () => {
    const { user }   = useAuthContext();
    const [tab, setTab] = useState('fleet');
    const token = user?.token;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, backgroundColor: L.bg, fontFamily: "'DM Sans', sans-serif" }}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap');
                @keyframes mgr-ping {
                    0%, 100% { transform: scale(1); opacity: 0.35; }
                    50%      { transform: scale(1.8); opacity: 0; }
                }
            `}</style>

            {/* Header */}
            <div style={{ backgroundColor: L.card, borderBottom: `1px solid ${L.border}`, padding: '16px 24px 0', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div>
                        <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 18, fontWeight: 700, color: L.textPrimary, margin: 0 }}>
                            Manager Dashboard
                        </h1>
                        <p style={{ fontSize: 11, color: L.textMuted, marginTop: 2 }}>Fleet · Resources · Scheduling · Personnel</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: colors.status.active, animation: 'mgr-ping 2s ease-in-out infinite' }} />
                        <span style={{ fontSize: 11, color: L.textMuted }}>Live</span>
                    </div>
                </div>

                {/* Tab bar */}
                <div style={{ display: 'flex' }}>
                    {TABS.map(t => {
                        const active = tab === t.id;
                        return (
                            <button key={t.id} onClick={() => setTab(t.id)} style={{
                                display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px',
                                fontSize: 13, fontWeight: active ? 600 : 400,
                                color: active ? L.accentBlue : L.textMuted,
                                background: 'none', border: 'none',
                                borderBottom: active ? `2px solid ${L.accentBlue}` : '2px solid transparent',
                                cursor: 'pointer', transition: 'color 0.14s, border-color 0.14s',
                                fontFamily: "'DM Sans', sans-serif",
                            }}>
                                <span style={{ color: active ? L.accentBlue : L.textMuted, fontSize: 14 }}>{t.icon}</span>
                                {t.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Panel */}
            <div style={{ flex: 1, minHeight: 0, backgroundColor: L.card }}>
                {tab === 'fleet'     && <FleetPanel     token={token} />}
                {tab === 'depot'     && <DepotPanel     token={token} />}
                {tab === 'schedule'  && <SchedulePanel  token={token} />}
                {tab === 'personnel' && <PersonnelPanel token={token} />}
            </div>
        </div>
    );
};

export default ManagerDashboard;
