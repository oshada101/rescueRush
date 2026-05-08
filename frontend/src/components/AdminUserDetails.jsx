import { useEffect, useState } from "react";
import { useAuthContext } from "../hooks/useAuthContext";
import { Trash2 } from "lucide-react";
import UserImage from "./UserImage";

const C = {
    bg: "#0F1319",
    card: "#1A2035",
    border: "#252E45",
    primary: "#F0F4FF",
    muted: "#4E6080",
    red: "#EF4444",
    blue: "#3B82F6",
};

const ROLE_CHIP = {
    admin:          { bg: 'rgba(251,191,36,0.15)', color: '#FBBF24', border: 'rgba(251,191,36,0.3)' },
    driver:         { bg: 'rgba(59,130,246,0.15)', color: '#60A5FA', border: 'rgba(59,130,246,0.3)' },
    paramedic:      { bg: 'rgba(16,185,129,0.15)', color: '#34D399', border: 'rgba(16,185,129,0.3)' },
    callop:         { bg: 'rgba(168,85,247,0.15)', color: '#A78BFA', border: 'rgba(168,85,247,0.3)' },
    manager:        { bg: 'rgba(249,115,22,0.15)', color: '#FB923C', border: 'rgba(249,115,22,0.3)' },
    maintainer:    { bg: 'rgba(14,165,233,0.15)', color: '#38BDF8', border: 'rgba(14,165,233,0.3)' },
    hospital_staff:{ bg: 'rgba(244,63,94,0.15)',  color: '#FB7185', border: 'rgba(244,63,94,0.3)' },
    command:       { bg: 'rgba(6,95,70,0.25)',    color: '#6EE7B7', border: 'rgba(6,95,70,0.4)' },
    patient:        { bg: 'rgba(139,92,246,0.15)', color: '#A78BFA', border: 'rgba(139,92,246,0.3)' },
};

function RoleChip({ role }) {
    const cfg = ROLE_CHIP[role] || { bg: '#F3F4F6', color: '#374151', border: '#D1D5DB' };
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center',
            padding: '3px 9px', borderRadius: 20,
            fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em',
            backgroundColor: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
            fontFamily: "'Outfit', sans-serif",
        }}>
            {role.replace('_', ' ')}
        </span>
    );
}

const AdminUserDetails = () => {
    const { user } = useAuthContext();
    const [users, setUsers]   = useState([]);
    const [loading, setLoading] = useState(true);
    const [toDelete, setToDelete] = useState(null);

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await fetch("/api/admin/users", { headers: { Authorization: `Bearer ${user.token}` } });
                if (!res.ok) throw new Error("Failed to fetch users");
                const data = await res.json();
                setUsers(data.users);
            } catch (err) {
                console.error("Error fetching users:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchUsers();
    }, [user.token]);

    const deleteUser = async userId => {
        try {
            const res = await fetch(`/api/admin/user/${userId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${user.token}` },
            });
            if (!res.ok) throw new Error("Failed to delete user");
            setUsers(prev => prev.filter(u => u._id !== userId));
            setToDelete(null);
        } catch (err) {
            console.error("Error deleting user:", err);
        }
    };

    const handleProfileImageChange = async (e, userId) => {
        const file = e.target.files[0];
        if (!file) return;
        const formData = new FormData();
        formData.append("profileImage", file);
        try {
            const res = await fetch(`/api/admin/user/${userId}/upload-image`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${user.token}` },
                body: formData,
            });
            if (!res.ok) throw new Error("Failed to upload image");
            const updated = await res.json();
            setUsers(prev => prev.map(u => u._id === userId ? { ...u, profileImage: updated.profileImage } : u));
        } catch (err) {
            console.error("Error uploading image:", err);
        }
    };

    return (
        <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: 15, fontWeight: 700, color: C.primary, margin: 0 }}>
                    User Accounts
                    {!loading && <span style={{ fontSize: 12, fontWeight: 400, color: C.muted, marginLeft: 8 }}>{users.length} users</span>}
                </h2>
            </div>

            {loading ? (
                <div style={{ padding: 32, textAlign: 'center', color: C.muted, fontSize: 13 }}>Loading users…</div>
            ) : (
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead>
                            <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                                {['Name', 'Email', 'Role', 'Photo', 'Actions'].map(h => (
                                    <th key={h} style={{ padding: '9px 18px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u, i) => (
                                <tr key={u._id} style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)', borderBottom: `1px solid ${C.border}`, transition: 'background 0.1s' }}
                                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.08)'}
                                    onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)'}>
                                    <td style={{ padding: '11px 18px', fontWeight: 600, color: C.primary, whiteSpace: 'nowrap' }}>
                                        {u.firstName} {u.lastName}
                                    </td>
                                    <td style={{ padding: '11px 18px', color: C.muted, fontSize: 12 }}>{u.email}</td>
                                    <td style={{ padding: '11px 18px' }}>
                                        <RoleChip role={u.role} />
                                    </td>
                                    <td style={{ padding: '11px 18px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            {u.profileImage ? (
                                                <div style={{ width: 32, height: 32, borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
                                                    <UserImage user_img={u.profileImage} rounded={true} />
                                                </div>
                                            ) : (
                                                <div style={{ width: 32, height: 32, borderRadius: '50%', background: C.border, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: C.muted, flexShrink: 0 }}>
                                                    {(u.firstName?.[0] || '?').toUpperCase()}
                                                </div>
                                            )}
                                            <label style={{ fontSize: 11, color: C.blue, cursor: 'pointer', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                                Change
                                                <input type="file" accept="image/*" onChange={e => handleProfileImageChange(e, u._id)} style={{ display: 'none' }} />
                                            </label>
                                        </div>
                                    </td>
                                    <td style={{ padding: '11px 18px' }}>
                                        <button
                                            onClick={() => setToDelete(u)}
                                            style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: C.red, fontSize: 12, fontWeight: 500, cursor: 'pointer' }}
                                        >
                                            <Trash2 size={13} /> Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {users.length === 0 && (
                                <tr><td colSpan={5} style={{ padding: 32, textAlign: 'center', color: C.muted, fontSize: 13 }}>No users found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {toDelete && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
                    <div style={{ background: C.card, borderRadius: 12, padding: '28px 28px 22px', width: 360, border: `1px solid ${C.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.4)' }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: C.primary, marginBottom: 8 }}>Delete User?</h3>
                        <p style={{ fontSize: 13, color: C.muted, marginBottom: 22 }}>
                            Permanently remove <strong>{toDelete.firstName} {toDelete.lastName}</strong>?
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                            <button onClick={() => setToDelete(null)} style={{ padding: '8px 16px', borderRadius: 7, border: `1px solid ${C.border}`, background: C.bg, color: C.primary, fontSize: 13, cursor: 'pointer' }}>Cancel</button>
                            <button onClick={() => deleteUser(toDelete._id)} style={{ padding: '8px 16px', borderRadius: 7, border: 'none', background: C.red, color: '#FFF', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminUserDetails;
