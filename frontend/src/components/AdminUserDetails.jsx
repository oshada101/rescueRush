import { useEffect, useState } from "react";
import { useAuthContext } from "../hooks/useAuthContext";
import { Trash2 } from "lucide-react";
import UserImage from "./UserImage";

const ROLE_CHIP = {
    admin:          { bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' },
    driver:         { bg: '#EFF6FF', color: '#1E40AF', border: '#BFDBFE' },
    paramedic:      { bg: '#F0FDF4', color: '#166534', border: '#BBF7D0' },
    callop:         { bg: '#FDF4FF', color: '#6B21A8', border: '#E9D5FF' },
    manager:        { bg: '#FFF7ED', color: '#9A3412', border: '#FED7AA' },
    maintainer:     { bg: '#F0F9FF', color: '#075985', border: '#BAE6FD' },
    hospital_staff: { bg: '#FFF1F2', color: '#9F1239', border: '#FECDD3' },
    command:        { bg: '#ECFDF5', color: '#065F46', border: '#6EE7B7' },
    patient:        { bg: '#F5F3FF', color: '#4C1D95', border: '#C4B5FD' },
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
        <>
            <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500&display=swap');`}</style>
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: 12, border: '1px solid #E5E7EB', overflow: 'hidden', fontFamily: "'DM Sans', sans-serif" }}>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 15, fontWeight: 700, color: '#111827', margin: 0 }}>
                        User Accounts
                        {!loading && <span style={{ fontSize: 12, fontWeight: 400, color: '#9CA3AF', marginLeft: 8 }}>{users.length} users</span>}
                    </h2>
                </div>

                {loading ? (
                    <div style={{ padding: 32, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>Loading users…</div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                            <thead>
                                <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                                    {['Name', 'Email', 'Role', 'Photo', 'Actions'].map(h => (
                                        <th key={h} style={{ padding: '9px 18px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((u, i) => (
                                    <tr key={u._id} style={{ backgroundColor: i % 2 === 1 ? '#F9FAFB' : '#FFFFFF', borderBottom: '1px solid #F3F4F6', transition: 'background 0.1s' }}
                                        onMouseEnter={e => e.currentTarget.style.backgroundColor = '#EFF6FF'}
                                        onMouseLeave={e => e.currentTarget.style.backgroundColor = i % 2 === 1 ? '#F9FAFB' : '#FFFFFF'}>
                                        <td style={{ padding: '11px 18px', fontWeight: 600, color: '#111827', whiteSpace: 'nowrap' }}>
                                            {u.firstName} {u.lastName}
                                        </td>
                                        <td style={{ padding: '11px 18px', color: '#6B7280', fontSize: 12 }}>{u.email}</td>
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
                                                    <div style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: '#E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#9CA3AF', flexShrink: 0 }}>
                                                        {(u.firstName?.[0] || '?').toUpperCase()}
                                                    </div>
                                                )}
                                                <label style={{ fontSize: 11, color: '#2563EB', cursor: 'pointer', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                                    Change
                                                    <input type="file" accept="image/*" onChange={e => handleProfileImageChange(e, u._id)} style={{ display: 'none' }} />
                                                </label>
                                            </div>
                                        </td>
                                        <td style={{ padding: '11px 18px' }}>
                                            <button
                                                onClick={() => setToDelete(u)}
                                                style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 6, border: '1px solid #FEE2E2', background: '#FFF5F5', color: '#DC2626', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}
                                            >
                                                <Trash2 size={13} /> Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {users.length === 0 && (
                                    <tr><td colSpan={5} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>No users found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Delete confirm modal */}
            {toDelete && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
                    <div style={{ background: '#FFFFFF', borderRadius: 12, padding: '28px 28px 22px', width: 360, boxShadow: '0 24px 64px rgba(0,0,0,0.18)' }}>
                        <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 8 }}>Delete User?</h3>
                        <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 22 }}>
                            Permanently remove <strong>{toDelete.firstName} {toDelete.lastName}</strong>?
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                            <button onClick={() => setToDelete(null)} style={{ padding: '8px 16px', borderRadius: 7, border: '1px solid #E5E7EB', background: '#F9FAFB', color: '#374151', fontSize: 13, cursor: 'pointer' }}>Cancel</button>
                            <button onClick={() => deleteUser(toDelete._id)} style={{ padding: '8px 16px', borderRadius: 7, border: 'none', background: '#DC2626', color: '#FFF', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default AdminUserDetails;
