import { Link } from 'react-router-dom';
import { useAuthContext } from "../hooks/useAuthContext";
import { useEffect, useState, useRef } from 'react';
import { Menu, X, Search, LayoutDashboard, Stethoscope, FileBarChart, MessageSquare } from 'lucide-react';
import { useHospitalDetailsContext } from "../hooks/useHospitalDetailContext";
import HospitalCapacityManager from "./HospitalCapacityManager";
import IncomingPatientsQueue from "./IncomingPatientsQueue";

const TRIAGE_STYLES = {
    RED:    { bar: '#EF4444', bg: '#FEF2F2', chip: '#DC2626', chipBg: '#FEE2E2' },
    YELLOW: { bar: '#EAB308', bg: '#FEFCE8', chip: '#92400E', chipBg: '#FEF9C3' },
    GREEN:  { bar: '#22C55E', bg: '#F0FDF4', chip: '#166534', chipBg: '#DCFCE7' },
    BLACK:  { bar: '#374151', bg: '#F9FAFB', chip: '#1F2937', chipBg: '#F3F4F6' },
};

const NAV_LINKS = [
    { to: '/hospital/HospitalStaffDashBoard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/hospital/HospitalDetail',         icon: Stethoscope,     label: 'Hospital Details' },
    { to: '/hospital/Report',                  icon: FileBarChart,    label: 'Reports' },
    { to: '/hospital/ChatWindow',              icon: MessageSquare,   label: 'Chat' },
];

function PreArrivalToast({ notif, onDismiss }) {
    const p = notif.data?.patient || {};
    const ts = TRIAGE_STYLES[p.triageLevel] || TRIAGE_STYLES.GREEN;

    return (
        <div className="rr-toast" style={{
            width: 300,
            backgroundColor: '#FFFFFF',
            borderRadius: 10,
            boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)',
            overflow: 'hidden',
            marginBottom: 8,
        }}>
            <div style={{ height: 3, backgroundColor: ts.bar }} />
            <div style={{ padding: '12px 14px 10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '2px 7px', borderRadius: 20, backgroundColor: ts.chipBg, color: ts.chip, fontFamily: 'Outfit, sans-serif' }}>
                            Pre-Arrival
                        </span>
                        {p.triageLevel && (
                            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '2px 7px', borderRadius: 20, backgroundColor: ts.bar + '18', color: ts.bar, border: `1px solid ${ts.bar}40` }}>
                                {p.triageLevel}
                            </span>
                        )}
                    </div>
                    <button onClick={() => onDismiss(notif.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 2, display: 'flex', alignItems: 'center' }}>
                        <X size={13} />
                    </button>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#111827', fontFamily: 'Outfit, sans-serif', lineHeight: 1.3 }}>
                    {p.name || 'Unknown'}
                    {p.age ? <span style={{ fontSize: 12, fontWeight: 400, color: '#6B7280' }}> · {p.age}y</span> : null}
                </div>
                {p.emergencyType && (
                    <div style={{ fontSize: 11, color: '#6B7280', marginTop: 3 }}>{p.emergencyType}</div>
                )}
                <div style={{ display: 'flex', gap: 10, marginTop: 6, fontSize: 11 }}>
                    {p.etaMinutes != null && <span style={{ color: '#D97706', fontWeight: 600 }}>ETA ~{p.etaMinutes} min</span>}
                    {p.ambulanceVin     && <span style={{ color: '#9CA3AF' }}>Amb: {p.ambulanceVin}</span>}
                </div>
            </div>
            <div style={{ height: 2, backgroundColor: '#F3F4F6' }}>
                <div className="rr-countdown" style={{ height: '100%', backgroundColor: ts.bar }} />
            </div>
        </div>
    );
}

const HospitalStaffDashBoard = () => {
    const currentDate = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const [doctordetails, setdoctordetails]   = useState(null);
    const [filteredDoctors, setFilteredDoctors] = useState(null);
    const [searchTerm, setSearchTerm]           = useState('');
    const [isSidebarOpen, setIsSidebarOpen]     = useState(true);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [doctorToDelete, setDoctorToDelete]   = useState(null);
    const [notifications, setNotifications]     = useState([]);
    const seenKeys = useRef(new Set());

    const { user }                             = useAuthContext();
    const { details: hospital, preArrivalMap } = useHospitalDetailsContext();
    const hospitalId = hospital?._id;

    useEffect(() => {
        if (!preArrivalMap) return;
        const newKeys = Object.keys(preArrivalMap).filter(k => !seenKeys.current.has(k));
        if (!newKeys.length) return;
        newKeys.forEach(k => {
            seenKeys.current.add(k);
            const id = `${k}-${Date.now()}`;
            setNotifications(prev => [...prev, { id, key: k, data: preArrivalMap[k] }]);
            setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 30000);
        });
    }, [preArrivalMap]);

    const dismissNotification = id => setNotifications(prev => prev.filter(n => n.id !== id));

    useEffect(() => {
        const fetchdoctordetails = async () => {
            try {
                const res  = await fetch('/api/hospital/doctor_details/', {
                    method: 'GET',
                    headers: { Authorization: `Bearer ${user.token}`, 'Content-Type': 'application/json' },
                });
                const json = await res.json();
                if (!res.ok) { console.log('Error:', json); return; }
                setdoctordetails(json);
                setFilteredDoctors(json);
            } catch (err) {
                console.error('Error fetching doctor details:', err);
            }
        };
        fetchdoctordetails();
    }, [user]);

    useEffect(() => {
        if (doctordetails) {
            setFilteredDoctors(
                doctordetails.filter(d =>
                    `${d.fname} ${d.lname}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    d.special.toLowerCase().includes(searchTerm.toLowerCase())
                )
            );
        }
    }, [searchTerm, doctordetails]);

    const handleDelete = async doctorId => {
        if (!user) return;
        try {
            const res = await fetch(`/api/hospital/doctor_details/${doctorId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${user.token}`, 'Content-Type': 'application/json' },
            });
            if (!res.ok) { console.log('Error deleting doctor:', await res.json()); return; }
            setdoctordetails(prev => prev.filter(d => d._id !== doctorId));
            setShowDeleteModal(false);
        } catch (err) {
            console.error('Error deleting doctor:', err);
        }
    };

    return (
        <>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap');
                @keyframes rr-slide-in {
                    from { transform: translateX(calc(100% + 28px)); opacity: 0; }
                    to   { transform: translateX(0); opacity: 1; }
                }
                @keyframes rr-countdown {
                    from { width: 100%; }
                    to   { width: 0%; }
                }
                .rr-toast    { animation: rr-slide-in 0.38s cubic-bezier(0.16,1,0.3,1) forwards; }
                .rr-countdown { animation: rr-countdown 30s linear forwards; }
                .rr-doc-row:nth-child(even) { background-color: #F9FAFB; }
                .rr-doc-row:hover           { background-color: #EFF6FF !important; }
                .rr-nav-link                { text-decoration: none; }
                .rr-nav-link:hover .rr-nav-inner { background: #EFF6FF; color: #2563EB; }
            `}</style>

            <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F7F8FA', fontFamily: "'DM Sans', sans-serif" }}>

                {/* ── Sidebar ─────────────────────────────── */}
                <aside style={{
                    width: isSidebarOpen ? 216 : 56, flexShrink: 0,
                    backgroundColor: '#FFFFFF', borderRight: '1px solid #E5E7EB',
                    display: 'flex', flexDirection: 'column', transition: 'width 0.2s ease', overflow: 'hidden',
                }}>
                    <div style={{ padding: '14px 10px', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: isSidebarOpen ? 'space-between' : 'center', minHeight: 56 }}>
                        {isSidebarOpen && (
                            <div style={{ overflow: 'hidden' }}>
                                <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', fontFamily: "'Outfit', sans-serif", whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 148 }}>
                                    {user.firstName} {user.lastName}
                                </div>
                                <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 1 }}>Hospital Staff</div>
                            </div>
                        )}
                        <button onClick={() => setIsSidebarOpen(v => !v)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', padding: 4, display: 'flex', borderRadius: 6 }}>
                            {isSidebarOpen ? <X size={17} /> : <Menu size={17} />}
                        </button>
                    </div>
                    <nav style={{ padding: '10px 6px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {NAV_LINKS.map(({ to, icon: Icon, label }) => (
                            <Link key={to} to={to} className="rr-nav-link">
                                <div className="rr-nav-inner" style={{ display: 'flex', alignItems: 'center', gap: 9, padding: isSidebarOpen ? '8px 10px' : '8px 0', justifyContent: isSidebarOpen ? 'flex-start' : 'center', borderRadius: 7, color: '#6B7280', fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', transition: 'background 0.12s, color 0.12s' }}>
                                    <Icon size={16} />
                                    {isSidebarOpen && label}
                                </div>
                            </Link>
                        ))}
                    </nav>
                </aside>

                {/* ── Main ─────────────────────────────────── */}
                <main style={{ flex: 1, padding: '28px 32px', overflow: 'auto' }}>
                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 26 }}>
                        <div>
                            <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 22, fontWeight: 700, color: '#111827', margin: 0 }}>
                                Doctor Directory
                            </h1>
                            <p style={{ fontSize: 12, color: '#9CA3AF', marginTop: 3 }}>{currentDate}</p>
                        </div>
                        <Link to="/hospital/add_doctor_details">
                            <button style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#2563EB', color: '#FFF', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: "'Outfit', sans-serif" }}
                                onMouseEnter={e => e.currentTarget.style.background = '#1D4ED8'}
                                onMouseLeave={e => e.currentTarget.style.background = '#2563EB'}>
                                + Add Doctor
                            </button>
                        </Link>
                    </div>

                    {/* Search */}
                    <div style={{ position: 'relative', marginBottom: 22 }}>
                        <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                        <input
                            type="text"
                            placeholder="Search by name or specialty…"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            style={{ width: '100%', boxSizing: 'border-box', paddingLeft: 36, paddingRight: 12, paddingTop: 9, paddingBottom: 9, border: '1px solid #E5E7EB', borderRadius: 8, fontSize: 13, color: '#111827', outline: 'none', backgroundColor: '#FFFFFF' }}
                            onFocus={e => e.target.style.borderColor = '#2563EB'}
                            onBlur={e  => e.target.style.borderColor = '#E5E7EB'}
                        />
                    </div>

                    {/* Capacity + Queue */}
                    {hospitalId && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
                            <HospitalCapacityManager hospital={hospital} hospitalId={hospitalId} />
                            <IncomingPatientsQueue   hospitalId={hospitalId} preArrivalMap={preArrivalMap ?? {}} />
                        </div>
                    )}

                    {/* Doctor Table */}
                    <div style={{ backgroundColor: '#FFFFFF', borderRadius: 12, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
                        <div style={{ padding: '13px 20px', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 14, fontWeight: 600, color: '#111827', margin: 0 }}>Medical Staff</h2>
                            {filteredDoctors && (
                                <span style={{ fontSize: 12, color: '#9CA3AF' }}>({filteredDoctors.length})</span>
                            )}
                        </div>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                            <thead>
                                <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                                    {['Name', 'Specialty', 'Shift', 'Actions'].map(h => (
                                        <th key={h} style={{ padding: '9px 20px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {!filteredDoctors && (
                                    <tr><td colSpan={4} style={{ padding: 24, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>Loading…</td></tr>
                                )}
                                {filteredDoctors?.length === 0 && (
                                    <tr><td colSpan={4} style={{ padding: 24, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>No doctors found.</td></tr>
                                )}
                                {filteredDoctors?.map(doc => (
                                    <tr key={doc._id} className="rr-doc-row" style={{ transition: 'background 0.1s', borderBottom: '1px solid #F3F4F6' }}>
                                        <td style={{ padding: '11px 20px', fontWeight: 600, color: '#111827' }}>{doc.fname} {doc.lname}</td>
                                        <td style={{ padding: '11px 20px' }}>
                                            <span style={{ background: '#EFF6FF', color: '#2563EB', padding: '3px 9px', borderRadius: 20, fontSize: 12, fontWeight: 500 }}>{doc.special}</span>
                                        </td>
                                        <td style={{ padding: '11px 20px', color: '#9CA3AF', fontSize: 12, fontFamily: 'monospace' }}>{doc.time}</td>
                                        <td style={{ padding: '11px 20px' }}>
                                            <div style={{ display: 'flex', gap: 7 }}>
                                                <button onClick={() => { setDoctorToDelete(doc); setShowDeleteModal(true); }}
                                                    style={{ padding: '5px 11px', borderRadius: 6, border: '1px solid #FEE2E2', background: '#FFF5F5', color: '#DC2626', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
                                                    Delete
                                                </button>
                                                <button style={{ padding: '5px 11px', borderRadius: 6, border: '1px solid #E5E7EB', background: '#F9FAFB', color: '#374151', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
                                                    Request
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </main>
            </div>

            {/* ── Pre-arrival notifications ─────────────── */}
            {notifications.length > 0 && (
                <div style={{ position: 'fixed', right: 20, top: 72, zIndex: 9999, display: 'flex', flexDirection: 'column', pointerEvents: 'none' }}>
                    <div style={{ pointerEvents: 'all' }}>
                        {notifications.map(n => (
                            <PreArrivalToast key={n.id} notif={n} onDismiss={dismissNotification} />
                        ))}
                    </div>
                </div>
            )}

            {/* ── Delete Modal ──────────────────────────── */}
            {showDeleteModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000 }}>
                    <div style={{ background: '#FFFFFF', borderRadius: 12, padding: '28px 28px 24px', width: 380, boxShadow: '0 24px 64px rgba(0,0,0,0.18)' }}>
                        <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 8 }}>Confirm Deletion</h2>
                        <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 24 }}>
                            Remove <strong>{doctorToDelete?.fname} {doctorToDelete?.lname}</strong> from the directory?
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9 }}>
                            <button onClick={() => setShowDeleteModal(false)}
                                style={{ padding: '8px 16px', borderRadius: 7, border: '1px solid #E5E7EB', background: '#F9FAFB', color: '#374151', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
                                Cancel
                            </button>
                            <button onClick={() => handleDelete(doctorToDelete._id)}
                                style={{ padding: '8px 16px', borderRadius: 7, border: 'none', background: '#DC2626', color: '#FFF', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default HospitalStaffDashBoard;
