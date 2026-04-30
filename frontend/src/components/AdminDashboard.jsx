import { useState } from "react";
import { Users, UserPlus } from "lucide-react";
import AdminCreateUser from "./AdminCreateUser";
import AdminUserDetails from "./AdminUserDetails";

const TABS = [
    { id: "users",       label: "Users",       Icon: Users },
    { id: "create_user", label: "Create User",  Icon: UserPlus },
];

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState("users");

    return (
        <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column', fontFamily: "'DM Sans', sans-serif", backgroundColor: '#F7F8FA', boxSizing: 'border-box' }}>
            <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap');`}</style>

            {/* Header + tabs */}
            <div style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid #E5E7EB', padding: '20px 28px 0', flexShrink: 0 }}>
                <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 20, fontWeight: 700, color: '#111827', margin: '0 0 16px 0' }}>
                    Admin Dashboard
                </h1>
                <div style={{ display: 'flex', gap: 0 }}>
                    {TABS.map(({ id, label, Icon }) => {
                        const active = activeTab === id;
                        return (
                            <button
                                key={id}
                                onClick={() => setActiveTab(id)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 7,
                                    padding: '10px 18px',
                                    fontSize: 13, fontWeight: active ? 600 : 500,
                                    color: active ? '#2563EB' : '#6B7280',
                                    background: 'none', border: 'none',
                                    borderBottom: active ? '2px solid #2563EB' : '2px solid transparent',
                                    cursor: 'pointer', transition: 'color 0.15s, border-color 0.15s',
                                    fontFamily: "'DM Sans', sans-serif",
                                }}
                                onMouseEnter={e => { if (!active) e.currentTarget.style.color = '#374151'; }}
                                onMouseLeave={e => { if (!active) e.currentTarget.style.color = '#6B7280'; }}
                            >
                                <Icon size={15} />
                                {label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Content */}
            <div style={{ flex: 1, overflow: 'auto', padding: '24px 28px' }}>
                {activeTab === "users"       && <AdminUserDetails />}
                {activeTab === "create_user" && <AdminCreateUser />}
            </div>
        </div>
    );
};

export default AdminDashboard;
