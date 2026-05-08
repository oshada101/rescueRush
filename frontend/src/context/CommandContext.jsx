import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useAuthContext } from "../hooks/useAuthContext";

export const CommandContext = createContext();

export const useCommand = () => {
    const context = useContext(CommandContext);
    if (!context) {
        throw new Error("useCommand must be used inside CommandContextProvider");
    }
    return context;
};

const initialState = {
    vehicles: [],
    emergencies: [],
    hospitals: [],
    systemStats: {},
    recommendations: [],
    massCasualtyAlert: null,
    coverageGapVehicles: [], // vehicleIds flagged by cmd_coverage_gap
    selectedEntity: null,
    connected: false,
    activeVideoCall: null, // { vehicleId, paramedicId, peerId } — set by call_to_command
};

export const CommandContextProvider = ({ children }) => {
    const { user } = useAuthContext();
    const [state, setState] = useState(initialState);
    const socketRef = useRef(null);

    const updateState = (partial) =>
        setState((prev) => ({ ...prev, ...partial }));

    // Initial data fetch
    useEffect(() => {
        if (!user || !user.token) return;

        const headers = { Authorization: `Bearer ${user.token}` };

        const fetchAll = async () => {
            try {
                const [overviewRes, vehiclesRes, emergenciesRes, hospitalsRes] =
                    await Promise.all([
                        fetch("/api/command/overview", { headers }),
                        fetch("/api/command/vehicles", { headers }),
                        fetch("/api/command/emergencies", { headers }),
                        fetch("/api/command/hospitals", { headers }),
                    ]);

                const [systemStats, vehicles, emergencies, hospitals] =
                    await Promise.all([
                        overviewRes.ok ? overviewRes.json() : {},
                        vehiclesRes.ok ? vehiclesRes.json() : [],
                        emergenciesRes.ok ? emergenciesRes.json() : [],
                        hospitalsRes.ok ? hospitalsRes.json() : [],
                    ]);

                updateState({ systemStats, vehicles, emergencies, hospitals });
            } catch (err) {
                console.error("[CommandContext] Initial fetch failed:", err);
            }
        };

        fetchAll();
    }, [user]);

    // Socket connection
    useEffect(() => {
        if (!user || !user.token) return;
        if (user.role !== "command" && user.role !== "admin") return;

        const socket = io("ws://localhost:4000/command", {
            auth: { token: user.token },
        });

        socketRef.current = socket;

        socket.on("connect", () => {
            updateState({ connected: true });
        });

        socket.on("disconnect", () => {
            updateState({ connected: false });
        });

        socket.on("connect_error", (err) => {
            console.error("[CommandContext] Socket connect error:", err.message);
            updateState({ connected: false });
        });

        // cmd_location — update vehicle coords in place
        socket.on("cmd_location", ({ vehicleId, coords, updatedAt }) => {
            console.log("[CommandContext] cmd_location received:", vehicleId, coords);
            setState((prev) => {
                const matching = prev.vehicles.filter(v => String(v._id) === vehicleId);
                if (matching.length > 0) {
                    console.log("[CommandContext] Matched vehicle:", matching[0].vin);
                } else {
                    console.log("[CommandContext] No match! Vehicle IDs:", prev.vehicles.map(v => String(v._id)));
                }
                return {
                    ...prev,
                    vehicles: prev.vehicles.map((v) =>
                        String(v._id) === vehicleId
                            ? { ...v, location: { type: "Point", coordinates: [coords.lng, coords.lat] }, lastSeen: updatedAt }
                            : v
                    ),
                };
            });
        });

        // cmd_vehicle_update — update vehicle status
        socket.on("cmd_vehicle_update", ({ vehicleId, status, lastSeen }) => {
            setState((prev) => ({
                ...prev,
                vehicles: prev.vehicles.map((v) =>
                    v._id === vehicleId ? { ...v, status, lastSeen } : v
                ),
                systemStats: { ...prev.systemStats },
            }));
        });

        // cmd_emergency_update — update emergency status + timeline
        socket.on(
            "cmd_emergency_update",
            ({ emergencyId, status, timelineEvent }) => {
                setState((prev) => ({
                    ...prev,
                    emergencies: prev.emergencies.map((e) => {
                        if (e._id !== emergencyId) return e;
                        const updated = { ...e, status };
                        if (timelineEvent) {
                            updated.timeline = [
                                ...(e.timeline || []),
                                timelineEvent,
                            ];
                        }
                        return updated;
                    }),
                }));
            }
        );

        // cmd_hospital_update — update hospital capacity
        socket.on(
            "cmd_hospital_update",
            ({ hospitalId, availableBeds, availableICU, incomingPatients }) => {
                setState((prev) => ({
                    ...prev,
                    hospitals: prev.hospitals.map((h) =>
                        h._id === hospitalId
                            ? {
                                  ...h,
                                  availableBeds,
                                  availableICU,
                                  incomingPatients,
                              }
                            : h
                    ),
                }));
            }
        );

        // cmd_new_emergency — prepend to emergencies list
        socket.on(
            "cmd_new_emergency",
            ({ emergencyId, emergencyType, location, callerName }) => {
                setState((prev) => ({
                    ...prev,
                    emergencies: [
                        {
                            _id: emergencyId,
                            emergencyType,
                            location,
                            callerName,
                            status: "pending",
                            timeline: [],
                        },
                        ...prev.emergencies,
                    ],
                    systemStats: {
                        ...prev.systemStats,
                        activeEmergencies:
                            (prev.systemStats.activeEmergencies || 0) + 1,
                    },
                }));
            }
        );

        // cmd_dispatch_recommendation — queue recommendations
        socket.on("cmd_dispatch_recommendation", (payload) => {
            setState((prev) => ({
                ...prev,
                recommendations: [payload, ...prev.recommendations].slice(
                    0,
                    20
                ),
            }));
        });

        // cmd_mass_casualty — set alert
        socket.on("cmd_mass_casualty", ({ emergencies, epicenter }) => {
            updateState({ massCasualtyAlert: { emergencies, epicenter } });
        });

        // cmd_coverage_gap — track suggested vehicle for UI highlighting
        socket.on("cmd_coverage_gap", (payload) => {
            console.info("[CommandContext] Coverage gap detected:", payload);
            if (payload.suggestedVehicleId) {
                setState((prev) => ({
                    ...prev,
                    coverageGapVehicles: prev.coverageGapVehicles.includes(
                        payload.suggestedVehicleId
                    )
                        ? prev.coverageGapVehicles
                        : [...prev.coverageGapVehicles, payload.suggestedVehicleId],
                }));
            }
        });

        // cmd_reposition_suggestion — log for now
        socket.on("cmd_reposition_suggestion", (payload) => {
            console.info(
                "[CommandContext] Reposition suggestion:",
                payload
            );
        });

        // call_to_command — paramedic initiated a call; show video observer panel
        socket.on("call_to_command", ({ vehicleId, paramedicId, peerId }) => {
            updateState({ activeVideoCall: { vehicleId, paramedicId, peerId } });
        });

        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, [user]);

    const setSelectedEntity = (entity) =>
        updateState({ selectedEntity: entity });

    const dismissMassCasualty = () => updateState({ massCasualtyAlert: null });

    const dismissVideoCall = () => updateState({ activeVideoCall: null });

    const dismissRecommendation = (emergencyId) =>
        setState((prev) => ({
            ...prev,
            recommendations: prev.recommendations.filter(
                (r) => r.emergencyId !== emergencyId
            ),
        }));

    return (
        <CommandContext.Provider
            value={{
                ...state,
                socket: socketRef.current,
                setSelectedEntity,
                dismissMassCasualty,
                dismissRecommendation,
                dismissVideoCall,
            }}
        >
            {children}
        </CommandContext.Provider>
    );
};
