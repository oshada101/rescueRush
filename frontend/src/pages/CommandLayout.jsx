import { Navigate, useRoutes } from "react-router-dom";
import { useState } from "react";
import { useAuthContext } from "../hooks/useAuthContext";
import { CommandContextProvider } from "../context/CommandContext";
import CommandSystemBar from "../components/command/CommandSystemBar";
import CommandLiveMap from "../components/command/CommandLiveMap";
import CommandEmergencyList from "../components/command/CommandEmergencyList";
import CommandFleetStatus from "../components/command/CommandFleetStatus";
import CommandHospitalFeed from "../components/command/CommandHospitalFeed";
import CommandDecisionDrawer from "../components/command/CommandDecisionDrawer";
import CommandAnalyticsPanel from "../components/command/CommandAnalyticsPanel";

/**
 * CommandLayout — protected route for command/admin roles.
 * Provides CommandContext and the outer grid shell.
 * Panels (map, fleet list, hospital drawer, etc.) are rendered
 * as nested routes or child components in later tasks (08b, 08c, 08d).
 */
const CommandDashboard = () => {
    const [sidebarTab, setSidebarTab] = useState("fleet");

    return (
        <CommandContextProvider>
            <div
                className="flex flex-col h-screen overflow-hidden"
                style={{ backgroundColor: "#0A0E1A" }}
            >
                {/* Sticky top bar */}
                <CommandSystemBar />

                {/* Main grid — columns: map | panels */}
                <div
                    className="flex-1 overflow-hidden"
                    style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 380px",
                        gridTemplateRows: "1fr 160px",
                    }}
                >
                    {/* Map area — spans both rows in col 1 */}
                    <div
                        className="relative overflow-hidden"
                        id="cmd-map-area"
                        style={{
                            backgroundColor: "#0A0E1A",
                            gridRow: "1 / 3",
                            gridColumn: "1 / 2",
                        }}
                    >
                        <CommandLiveMap />
                        {/* Decision drawer — positioned relative to map area */}
                        <CommandDecisionDrawer />
                    </div>

                    {/* Right sidebar — split: emergencies (top 55%) + fleet (bottom 45%) */}
                    <div
                        className="flex flex-col overflow-hidden border-l"
                        id="cmd-sidebar"
                        style={{
                            backgroundColor: "#111827",
                            borderColor: "#1F2937",
                            gridRow: "1 / 2",
                            gridColumn: "2 / 3",
                        }}
                    >
                        {/* Emergency list — top portion */}
                        <div
                            className="flex flex-col overflow-hidden"
                            style={{
                                flex: "0 0 55%",
                                borderBottom: "1px solid #1F2937",
                            }}
                        >
                            <CommandEmergencyList />
                        </div>

                        {/* Fleet / Analytics tabs — bottom portion */}
                        <div
                            className="flex flex-col overflow-hidden"
                            style={{ flex: "0 0 45%" }}
                        >
                            {/* Tab bar */}
                            <div
                                className="flex flex-shrink-0"
                                style={{ borderBottom: "1px solid #1F2937" }}
                            >
                                {[
                                    { id: "fleet",     label: "Fleet" },
                                    { id: "analytics", label: "Analytics" },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setSidebarTab(tab.id)}
                                        className="px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors"
                                        style={{
                                            color: sidebarTab === tab.id ? "#F9FAFB" : "#4B5563",
                                            borderBottom: sidebarTab === tab.id
                                                ? "2px solid #3B82F6"
                                                : "2px solid transparent",
                                            backgroundColor: "transparent",
                                            cursor: "pointer",
                                        }}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            {/* Tab content */}
                            <div className="flex-1 overflow-hidden min-h-0">
                                {sidebarTab === "fleet"
                                    ? <CommandFleetStatus />
                                    : <CommandAnalyticsPanel />
                                }
                            </div>
                        </div>
                    </div>

                    {/* Hospital feed strip — bottom row, spans both columns */}
                    <div
                        style={{
                            gridRow: "2 / 3",
                            gridColumn: "2 / 3",
                            overflow: "hidden",
                        }}
                    >
                        <CommandHospitalFeed />
                    </div>
                </div>
            </div>
        </CommandContextProvider>
    );
};

const CommandLayout = () => {
    const { user } = useAuthContext();

    // Not authenticated → redirect to a login page
    if (!user) {
        return <Navigate to="/admin/login" replace />;
    }

    // Wrong role → permission denied
    if (user.role !== "command" && user.role !== "admin") {
        return (
            <div
                className="flex items-center justify-center h-screen text-sm"
                style={{ backgroundColor: "#0A0E1A", color: "#9CA3AF" }}
            >
                Access denied — command or admin role required.
            </div>
        );
    }

    return <CommandDashboard />;
};

export default CommandLayout;
