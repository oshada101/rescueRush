import { Navigate } from "react-router-dom";
import { useAuthContext } from "../hooks/useAuthContext";
import ManagerDashboard from "../components/ManagerDashboard";
import NavBar from "../components/NavBar";

const ManagerLayout = () => {
    const { user } = useAuthContext();

    if (!user) {
        return <Navigate to="/admin/login" replace />;
    }

    if (user.role !== "manager" && user.role !== "admin") {
        return (
            <div
                className="flex items-center justify-center h-screen text-sm"
                style={{ backgroundColor: "#0A0E1A", color: "#9CA3AF" }}
            >
                Access denied — manager or admin role required.
            </div>
        );
    }

    return (
        <div className="flex flex-col h-screen overflow-hidden" style={{ backgroundColor: "#0A0E1A" }}>
            <NavBar />
            <div className="flex-1 min-h-0">
                <ManagerDashboard />
            </div>
        </div>
    );
};

export default ManagerLayout;
