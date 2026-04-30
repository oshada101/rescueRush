import { Navigate } from "react-router-dom";
import { useAuthContext } from "../hooks/useAuthContext";
import MaintainerDashboard from "../components/MaintainerDashboard";
import NavBar from "../components/NavBar";

const MaintainerLayout = () => {
    const { user } = useAuthContext();

    if (!user) {
        return <Navigate to="/vehicle/maintainer_login" replace />;
    }

    if (user.role !== "maintainer" && user.role !== "admin") {
        return (
            <div
                className="flex items-center justify-center h-screen text-sm"
                style={{ backgroundColor: "#0A0E1A", color: "#9CA3AF" }}
            >
                Access denied — maintainer or admin role required.
            </div>
        );
    }

    return (
        <div className="flex flex-col h-screen overflow-hidden" style={{ backgroundColor: "#0A0E1A" }}>
            <NavBar />
            <div className="flex-1 min-h-0">
                <MaintainerDashboard />
            </div>
        </div>
    );
};

export default MaintainerLayout;
