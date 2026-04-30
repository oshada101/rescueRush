import { useEffect, useRef, useState } from "react";
import { useCommand } from "../../context/CommandContext";
import LiveIndicator from "../ui/LiveIndicator";

const CommandSystemBar = () => {
    const {
        systemStats,
        emergencies,
        vehicles,
        connected,
        massCasualtyAlert,
        dismissMassCasualty,
    } = useCommand();

    const [lastUpdateLabel, setLastUpdateLabel] = useState("just now");
    const [lastUpdateTime] = useState(Date.now());

    useEffect(() => {
        const interval = setInterval(() => {
            const seconds = Math.floor((Date.now() - lastUpdateTime) / 1000);
            if (seconds < 60) {
                setLastUpdateLabel(`${seconds}s ago`);
            } else {
                const mins = Math.floor(seconds / 60);
                setLastUpdateLabel(`${mins}m ago`);
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [lastUpdateTime]);

    const activeEmergencies =
        systemStats?.activeEmergencies ??
        emergencies.filter((e) =>
            ["pending", "dispatching", "assigned", "active"].includes(e.status)
        ).length;

    const activeVehicles =
        systemStats?.activeVehicles ??
        vehicles.filter((v) => v.status === "active" || v.status === "working")
            .length;

    const offlineVehicles =
        systemStats?.offlineVehicles ??
        vehicles.filter((v) => v.status === "offline" || v.status === "broken")
            .length;

    const connectedCallops = systemStats?.connectedCallops ?? 0;

    return (
        <>
            {/* Mass casualty alert banner — full-width, prominent */}
            {massCasualtyAlert && (
                <div
                    className="relative flex items-center justify-between px-6 py-2.5 overflow-hidden shrink-0"
                    style={{ backgroundColor: "#FF3B3B", color: "#fff" }}
                >
                    {/* Scanline texture overlay */}
                    <div
                        className="absolute inset-0 pointer-events-none opacity-20"
                        style={{
                            backgroundImage:
                                "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.15) 2px, rgba(0,0,0,0.15) 4px)",
                        }}
                    />

                    <div className="relative z-10 flex items-center gap-4">
                        {/* Pulsing warning icon */}
                        <span
                            className="text-xl font-black animate-pulse select-none"
                            style={{ textShadow: "0 0 12px rgba(255,255,255,0.7)" }}
                        >
                            ⚠
                        </span>
                        <div>
                            <div
                                className="font-black uppercase"
                                style={{ fontSize: "13px", letterSpacing: "0.2em" }}
                            >
                                MASS CASUALTY EVENT
                            </div>
                            <div className="text-xs font-medium mt-0.5" style={{ opacity: 0.85 }}>
                                {massCasualtyAlert.emergencies?.length ?? 0} active emergencies
                                {massCasualtyAlert.epicenter
                                    ? ` · epicenter ${massCasualtyAlert.epicenter.lat?.toFixed(3)}, ${massCasualtyAlert.epicenter.lng?.toFixed(3)}`
                                    : ""}
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={dismissMassCasualty}
                        className="relative z-10 text-xs font-semibold px-3 py-1 transition-colors"
                        style={{
                            border: "1px solid rgba(255,255,255,0.4)",
                            borderRadius: "4px",
                        }}
                        onMouseEnter={(e) =>
                            (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.2)")
                        }
                        onMouseLeave={(e) =>
                            (e.currentTarget.style.backgroundColor = "transparent")
                        }
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* Main system bar */}
            <div
                className="flex items-center justify-between px-4 h-12 shrink-0 border-b text-sm"
                style={{
                    backgroundColor: "#111827",
                    borderColor: "#1F2937",
                    color: "#9CA3AF",
                }}
            >
                {/* Left: brand */}
                <div className="flex items-center gap-3">
                    <span
                        className="font-bold text-base tracking-tight"
                        style={{ color: "#F9FAFB" }}
                    >
                        RescueRush
                    </span>
                    <span
                        className="text-xs px-2 py-0.5 uppercase font-semibold tracking-wider"
                        style={{
                            backgroundColor: "#1F2937",
                            color: "#8B5CF6",
                            borderRadius: "4px",
                        }}
                    >
                        Command
                    </span>
                </div>

                {/* Center: stats */}
                <div className="flex items-center gap-6">
                    <StatPill
                        label="Emergencies"
                        value={activeEmergencies}
                        accent="#FF3B3B"
                    />
                    <StatPill
                        label="Active vehicles"
                        value={activeVehicles}
                        accent="#00C853"
                    />
                    <StatPill
                        label="Offline"
                        value={offlineVehicles}
                        accent="#4B5563"
                    />
                    <StatPill
                        label="Call ops"
                        value={connectedCallops}
                        accent="#3B82F6"
                    />
                </div>

                {/* Right: connection + timestamp */}
                <div className="flex items-center gap-4">
                    <span className="text-xs" style={{ color: "#4B5563" }}>
                        Last update: {lastUpdateLabel}
                    </span>
                    <LiveIndicator
                        connected={connected}
                        label={connected ? "Live" : "Disconnected"}
                    />
                </div>
            </div>
        </>
    );
};

const StatPill = ({ label, value, accent }) => {
    const [flash, setFlash] = useState(false);
    const prevVal = useRef(value);
    const flashKey = useRef(0);

    useEffect(() => {
        if (prevVal.current !== value) {
            prevVal.current = value;
            flashKey.current += 1;
            setFlash(false);
            // Force re-render to restart animation
            requestAnimationFrame(() => setFlash(true));
            const t = setTimeout(() => setFlash(false), 700);
            return () => clearTimeout(t);
        }
    }, [value]);

    return (
        <div className="flex items-center gap-1.5">
            <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: accent }}
            />
            <span className="text-xs" style={{ color: "#9CA3AF" }}>
                {label}:
            </span>
            <span
                key={flashKey.current}
                className={`text-xs font-semibold tabular-nums${flash ? " cmd-value-flash" : ""}`}
                style={{ color: "#F9FAFB" }}
            >
                {value}
            </span>
        </div>
    );
};

export default CommandSystemBar;
