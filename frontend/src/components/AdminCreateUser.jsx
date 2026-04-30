import { useState } from "react";
import { useAuthContext } from "../hooks/useAuthContext";
import { CheckCircle2, AlertCircle } from "lucide-react";

const ROLES = [
    { value: 'admin',          label: 'Admin',          color: '#92400E', bg: '#FEF3C7', border: '#FDE68A' },
    { value: 'driver',         label: 'Driver',         color: '#1E40AF', bg: '#EFF6FF', border: '#BFDBFE' },
    { value: 'paramedic',      label: 'Paramedic',      color: '#166534', bg: '#F0FDF4', border: '#BBF7D0' },
    { value: 'callop',         label: 'Call Op',        color: '#6B21A8', bg: '#FDF4FF', border: '#E9D5FF' },
    { value: 'manager',        label: 'Manager',        color: '#9A3412', bg: '#FFF7ED', border: '#FED7AA' },
    { value: 'maintainer',     label: 'Maintainer',     color: '#075985', bg: '#F0F9FF', border: '#BAE6FD' },
    { value: 'hospital_staff', label: 'Hospital Staff', color: '#9F1239', bg: '#FFF1F2', border: '#FECDD3' },
    { value: 'command',        label: 'Command',        color: '#065F46', bg: '#ECFDF5', border: '#6EE7B7' },
];

const INPUT_STYLE = {
    width: '100%', boxSizing: 'border-box',
    padding: '10px 12px', border: '1px solid #E5E7EB', borderRadius: 8,
    fontSize: 13, color: '#111827', outline: 'none', backgroundColor: '#FFFFFF',
    fontFamily: "'DM Sans', sans-serif",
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
        <>
            <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap');`}</style>
            <div style={{ maxWidth: 560, margin: '0 auto', fontFamily: "'DM Sans', sans-serif" }}>
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: 14, border: '1px solid #E5E7EB', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                    <div style={{ padding: '18px 24px', borderBottom: '1px solid #E5E7EB' }}>
                        <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 16, fontWeight: 700, color: '#111827', margin: 0 }}>Create New User</h2>
                        <p style={{ fontSize: 12, color: '#9CA3AF', marginTop: 3 }}>Add a team member to the system</p>
                    </div>

                    <form onSubmit={handleSubmit} style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
                        {/* Name row */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>First Name</label>
                                <input name="firstName" type="text" placeholder="Jane" value={formData.firstName} onChange={handleChange} required style={INPUT_STYLE}
                                    onFocus={e => e.target.style.borderColor = '#2563EB'}
                                    onBlur={e  => e.target.style.borderColor = '#E5E7EB'} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>Last Name</label>
                                <input name="lastName" type="text" placeholder="Smith" value={formData.lastName} onChange={handleChange} required style={INPUT_STYLE}
                                    onFocus={e => e.target.style.borderColor = '#2563EB'}
                                    onBlur={e  => e.target.style.borderColor = '#E5E7EB'} />
                            </div>
                        </div>

                        {/* Email + Password row */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>Email</label>
                                <input name="email" type="email" placeholder="jane@hospital.org" value={formData.email} onChange={handleChange} required style={INPUT_STYLE}
                                    onFocus={e => e.target.style.borderColor = '#2563EB'}
                                    onBlur={e  => e.target.style.borderColor = '#E5E7EB'} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>Password</label>
                                <input name="password" type="password" placeholder="••••••••" value={formData.password} onChange={handleChange} required style={INPUT_STYLE}
                                    onFocus={e => e.target.style.borderColor = '#2563EB'}
                                    onBlur={e  => e.target.style.borderColor = '#E5E7EB'} />
                            </div>
                        </div>

                        {/* Role button group */}
                        <div>
                            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Role</label>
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
                                                border: `1.5px solid ${active ? r.border : '#E5E7EB'}`,
                                                backgroundColor: active ? r.bg : '#FFFFFF',
                                                color: active ? r.color : '#6B7280',
                                                fontFamily: "'Outfit', sans-serif",
                                                outline: active ? `2px solid ${r.border}` : 'none',
                                                outlineOffset: 1,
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

                        {/* Photo upload */}
                        <div>
                            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 7 }}>Profile Photo</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                {previewImage ? (
                                    <img src={previewImage} alt="Preview" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', border: '2px solid #E5E7EB' }} />
                                ) : (
                                    <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: '#F3F4F6', border: '2px dashed #D1D5DB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: '#9CA3AF' }}>
                                        Photo
                                    </div>
                                )}
                                <label style={{ fontSize: 12, color: '#2563EB', fontWeight: 600, cursor: 'pointer', padding: '6px 13px', border: '1px solid #BFDBFE', borderRadius: 7, backgroundColor: '#EFF6FF' }}>
                                    Upload image
                                    <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
                                </label>
                            </div>
                        </div>

                        {/* Message */}
                        {message && (
                            <div style={{
                                display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, fontSize: 13,
                                backgroundColor: message.type === 'success' ? '#F0FDF4' : '#FFF5F5',
                                border:          `1px solid ${message.type === 'success' ? '#BBF7D0' : '#FEE2E2'}`,
                                color:           message.type === 'success' ? '#166534' : '#DC2626',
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
                                background: loading ? '#93C5FD' : '#2563EB', color: '#FFFFFF',
                                fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
                                fontFamily: "'Outfit', sans-serif", letterSpacing: '0.01em',
                                transition: 'background 0.15s',
                            }}
                            onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#1D4ED8'; }}
                            onMouseLeave={e => { if (!loading) e.currentTarget.style.background = '#2563EB'; }}
                        >
                            {loading ? 'Creating…' : 'Create User'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
};

export default AdminCreateUser;
