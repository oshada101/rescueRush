import { Navigate, useRoutes } from "react-router-dom";
import PermissionDenied from "../components/PermissionDenied";
import { useAuthContext } from "../hooks/useAuthContext";
import NotFound from "./NotFound";
import CallOpDashboard from "../components/CallOpDashboard";
import CallOpLogin from "../components/CallOpLogin";

const CallOperator = () => {
    const { user } = useAuthContext()

    const routes = useRoutes([
        {
            index: true,
            element:
                user && user.role == "callop" ? (
                    <CallOpDashboard />
                ) : (
                    <Navigate to="login" />
                ),
        },
        {
            path: "login",
            element:!user ? (
                <CallOpLogin />
            ) : user && user.role != "callop" ? (
                <PermissionDenied />
            ) : (
                <Navigate to="/callop" />
            ),
        },
        {
            path: "*",
            element: <NotFound />,
        },
    ]);


    return (
        <div className="h-screen">
            {routes}
        </div>
    );
};


export default CallOperator
