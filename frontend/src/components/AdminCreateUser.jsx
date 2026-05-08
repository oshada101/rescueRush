import { useState } from "react";
import { useAuthContext } from "../hooks/useAuthContext";
import { CheckCircle2, AlertCircle } from "lucide-react";

const C = {
    bg: "#0F1319",
    card: "#1A2035",
    border: "#252E45",
    primary: "#F0F4FF",
    muted: "#4E6080",
    blue: "#3B82F6",
    green: "#10B981",
    red: "#EF4444",
};

const ROLES = [
    { value: 'admin',          label: 'Admin',          color: '#FBBF24', bg: 'rgba(251,191,36,0.15)', border: 'rgba(251,191,36,0.3)' },
    { value: 'driver',         label: 'Driver',         color: '#60A5FA', bg: 'rgba(59,130,246,0.15)', border: 'rgba(59,130,246,0.3)' },
    { value: 'paramedic',      label: 'Paramedic',      color: '#34D399', bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.3)' },
    { value: 'callop',         label: 'Call Op',        color: '#A78BFA', bg: 'rgba(168,85,247,0.15)', border: 'rgba(168,85,247,0.3)' },
    { value: 'manager',        label: 'Manager',        color: '#FB923C', bg: 'rgba(249,115,22,0.15)', border: 'rgba(249,115,22,0.3)' },
    { value: 'maintainer',     label: 'Maintainer',     color: '#38BDF8', bg: 'rgba(14,165,233,0.15)', border: 'rgba(14,165,233,0.3)' },
    { value: 'hospital_staff', label: 'Hospital Staff', color: '#FB7185', bg: 'rgba(244,63,94,0.15)',  border: 'rgba(244,63,94,0.3)' },
    { value: 'command',        label: 'Command',        color: '#6EE7B7', bg: 'rgba(6,95,70,0.25)',    border: 'rgba(6,95,70,0.4)' },
];

const INPUT_STYLE = {
    width: '100%', boxSizing: 'border-box',
    padding: '10px 12px', border: `1px solid ${C.border}`, borderRadius: 8,
    fontSize: 13, color: C.primary, outline: 'none', background: C.bg,
};

const AdminCreateUser = () => {
    const { user } = useAuthContext();
    const [formData, setFormData] = useState({ firstName: '', lastName: '', email: '', password: '', role: 'driver' });
    const [profileImage, setProfileImage]   = useState(null);
    const [previewImage, setPreviewImage]   = useState(null);
    const [message, setMessage]             = useState(null); // { type, text }
    const [loading, setLoading]             = useState(false);

    const handleChange = e => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

    const handleFileChange = e => {
        const file = e.target.files[0];
        setProfileImage(file);
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setPreviewImage(reader.result);
            reader.readAsDataURL(file);
        } else {
            setPreviewImage(null);
        }
    };

    const handleSubmit = async e => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);
        const fd = new FormData();
        fd.append('first',    formData.firstName);
        fd.append('last',     formData.lastName);
        fd.append('email',    formData.email);
        fd.append('password', formData.password);
        fd.append('role',     formData.role);
        if (profileImage) fd.append('profileImage', profileImage);
        try {
            const res  = await fetch('/api/admin/create_user', {
                method: 'POST',
                headers: { Authorization: `Bearer ${user.token}` },
                body: fd,
            });
            const data = await res.json();
            if (res.ok) {
                setMessage({ type: 'success', text: 'User created successfully.' });
            } else {
                setMessage({ type: 'error', text: data.error || 'Failed to create user.' });
            }
        } catch {
            setMessage({ type: 'error', text: 'Network error. Try again.' });
        } finally {
            setLoading(false);
        }
    };

    const selectedRole = ROLES.find(r => r.value === formData.role);

    return (
        <div style={{ maxWidth: 560, margin: '0 auto' }}>
            <div style={{ background: C.card, borderRadius: 14, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
                <div style={{ padding: '18px 24px', borderBottom: `1px solid ${C.border}` }}>
                    <h2 style={{ fontSize: 16, fontWeight: 700, color: C.primary, margin: 0 }}>Create New User</h2>
                    <p style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>Add a team member to the system</p>
                </div>

                <form onSubmit={handleSubmit} style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div>
                            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>First Name</label>
                            <input name="firstName" type="text" placeholder="Jane" value={formData.firstName} onChange={handleChange} required style={INPUT_STYLE}
                                onFocus={e => e.target.style.borderColor = C.blue}
                                onBlur={e  => e.target.style.borderColor = C.border} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>Last Name</label>
                            <input name="lastName" type="text" placeholder="Smith" value={formData.lastName} onChange={handleChange} required style={INPUT_STYLE}
                                onFocus={e => e.target.style.borderColor = C.blue}
                                onBlur={e  => e.target.style.borderColor = C.border} />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div>
                            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>Email</label>
                            <input name="email" type="email" placeholder="jane@hospital.org" value={formData.email} onChange={handleChange} required style={INPUT_STYLE}
                                onFocus={e => e.target.style.borderColor = C.blue}
                                onBlur={e  => e.target.style.borderColor = C.border} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>Password</label>
                            <input name="password" type="password" placeholder="••••••••" value={formData.password} onChange={handleChange} required style={INPUT_STYLE}
                                onFocus={e => e.target.style.borderColor = C.blue}
                                onBlur={e  => e.target.style.borderColor = C.border} />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Role</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                            {ROLES.map(r => {
                                const active = formData.role === r.value;
                                return (
                                    <button
                                        key={r.value}
                                        type="button"
                                        onClick={() => setFormData(prev => ({ ...prev, role: r.value }))}
                                        style={{
                                            padding: '6px 13px', borderRadius: 20,
                                            fontSize: 12, fontWeight: active ? 700 : 500,
                                            cursor: 'pointer', transition: 'all 0.14s',
                                            border: `1.5px solid ${active ? r.border : C.border}`,
                                            background: active ? r.bg : 'transparent',
                                            color: active ? r.color : C.muted,
                                        }}
                                    >
                                        {r.label}
                                    </button>
                                );
                            })}
                        </div>
                        {selectedRole && (
                            <div style={{ marginTop: 8, fontSize: 12, color: selectedRole.color, background: selectedRole.bg, border: `1px solid ${selectedRole.border}`, borderRadius: 6, padding: '4px 10px', display: 'inline-block' }}>
                                Selected: <strong>{selectedRole.label}</strong>
                            </div>
                        )}
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 7 }}>Profile Photo</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                            {previewImage ? (
                                <img src={previewImage} alt="Preview" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${C.border}` }} />
                            ) : (
                                <div style={{ width: 44, height: 44, borderRadius: '50%', background: C.bg, border: `2px dashed ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: C.muted }}>
                                    Photo
                                </div>
                            )}
                            <label style={{ fontSize: 12, color: C.blue, fontWeight: 600, cursor: 'pointer', padding: '6px 13px', border: `1px solid ${C.border}`, borderRadius: 7, background: C.bg }}>
                                Upload image
                                <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
                            </label>
                        </div>
                    </div>

                    {message && (
                        <div style={{
                            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, fontSize: 13,
                            background: message.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                            border: `1px solid ${message.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                            color: message.type === 'success' ? C.green : C.red,
                        }}>
                            {message.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                            {message.text}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%', padding: '11px', borderRadius: 8, border: 'none',
                            background: loading ? C.muted : C.blue, color: '#FFFFFF',
                            fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
                            transition: 'background 0.15s',
                        }}
                        onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#2563EB'; }}
                        onMouseLeave={e => { if (!loading) e.currentTarget.style.background = C.blue; }}
                    >
                        {loading ? 'Creating…' : 'Create User'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AdminCreateUser;
