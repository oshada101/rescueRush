import { useState, useEffect, useCallback } from "react";
import { useAuthContext } from "../hooks/useAuthContext";
import { colors } from "../styles/designTokens";
import StatusBadge from "./ui/StatusBadge";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function timeAgo(date) {
    if (!date) return "—";
    const diff = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
}

// ─── Vehicle List (left sidebar) ──────────────────────────────────────────────

function VehicleListItem({ vehicle, selected, onClick }) {
    const isBroken = vehicle.status === "broken";
    return (
        <button
            onClick={onClick}
            className="w-full text-left px-4 py-3 flex items-center gap-3 transition-colors"
            style={{
                backgroundColor: selected ? colors.surface.hover : "transparent",
                borderLeft: selected
                    ? `3px solid ${colors.emergency.red}`
                    : `3px solid transparent`,
                borderBottom: `1px solid ${colors.surface.border}`,
            }}
        >
            <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: isBroken ? colors.status.broken : colors.status.offline }}
            />
            <div className="min-w-0 flex-1">
                <div className="text-xs font-mono font-bold truncate" style={{ color: colors.text.primary }}>
                    {vehicle.vin}
                </div>
                <div className="text-xs" style={{ color: colors.text.muted }}>
                    {vehicle.status} · {timeAgo(vehicle.lastSeen)}
                </div>
            </div>
            <StatusBadge status={vehicle.status} />
        </button>
    );
}

// ─── Inventory Checklist (right panel) ───────────────────────────────────────

function InventoryChecklist({ vehicle, token, onRepaired }) {
    const [inventory, setInventory] = useState(vehicle.inventory || []);
    const [saving, setSaving] = useState({});
    const [repairLoading, setRepairLoading] = useState(false);
    const [repairError, setRepairError] = useState(null);
    const [qty, setQty] = useState({});

    useEffect(() => {
        setInventory(vehicle.inventory || []);
        setQty({});
    }, [vehicle._id]);

    const handleQtyChange = (itemName, value) => {
        setQty(p => ({ ...p, [itemName]: value }));
    };

    const handleSave = async (itemName) => {
        const value = qty[itemName];
        if (value === undefined || value === "") return;
        setSaving(p => ({ ...p, [itemName]: true }));
        try {
            const r = await fetch(`/api/vehicle/${vehicle.vin}/inventory/${encodeURIComponent(itemName)}`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ quantity: Number(value) }),
            });
            const data = await r.json();
            if (data.error) throw new Error(data.error);
            setInventory(prev => prev.map(i =>
                i.itemName === itemName ? { ...i, quantity: data.quantity, lastUpdated: data.lastUpdated } : i
            ));
            setQty(p => { const n = { ...p }; delete n[itemName]; return n; });
        } catch (e) {
            alert(`Failed to save ${itemName}: ${e.message}`);
        }
        setSaving(p => ({ ...p, [itemName]: false }));
    };

    const handleRepair = async () => {
        setRepairLoading(true);
        setRepairError(null);
        try {
            const r = await fetch(`/api/vehicle/${vehicle.vin}/status`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ status: "active" }),
            });
            const data = await r.json();
            if (data.error) throw new Error(data.error);
            onRepaired(vehicle._id);
        } catch (e) {
            setRepairError(e.message);
        }
        setRepairLoading(false);
    };

    return (
        <div className="flex flex-col h-full min-h-0">
            {/* Vehicle header */}
            <div
                className="flex items-center justify-between px-5 py-4 flex-shrink-0"
                style={{ borderBottom: `1px solid ${colors.surface.border}` }}
            >
                <div>
                    <div className="text-sm font-mono font-bold" style={{ color: colors.text.primary }}>
                        {vehicle.vin}
                    </div>
                    <div className="text-xs" style={{ color: colors.text.muted }}>
                        Last seen {timeAgo(vehicle.lastSeen)}
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {repairError && (
                        <span className="text-xs" style={{ color: colors.emergency.red }}>{repairError}</span>
                    )}
                    <button
                        onClick={handleRepair}
                        disabled={repairLoading}
                        className="px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all"
                        style={{
                            backgroundColor: repairLoading ? colors.surface.hover : colors.status.active,
                            color: repairLoading ? colors.text.muted : "#000",
                            opacity: repairLoading ? 0.7 : 1,
                        }}
                    >
                        {repairLoading ? "Marking…" : "Mark Repaired"}
                    </button>
                </div>
            </div>

            {/* Inventory */}
            <div className="flex-1 overflow-y-auto min-h-0">
                <div
                    className="px-5 py-3 text-xs font-semibold uppercase tracking-wider"
                    style={{
                        color: colors.text.muted,
                        borderBottom: `1px solid ${colors.surface.border}`,
                    }}
                >
                    Vehicle Inventory Checklist
                </div>

                {inventory.length === 0 && (
                    <div className="p-6 text-sm text-center" style={{ color: colors.text.muted }}>
                        No inventory items recorded for this vehicle.
                    </div>
                )}

                {inventory.map(item => {
                    const isLow = item.quantity < item.minRequired;
                    const editingQty = qty[item.itemName] !== undefined ? qty[item.itemName] : "";
                    const displayQty = editingQty !== "" ? editingQty : item.quantity;

                    return (
                        <div
                            key={item._id || item.itemName}
                            className="flex items-center gap-4 px-5 py-3"
                            style={{ borderBottom: `1px solid ${colors.surface.border}` }}
                        >
                            {/* Status indicator */}
                            <div
                                className="w-1.5 h-8 rounded-full flex-shrink-0"
                                style={{
                                    backgroundColor: isLow ? colors.emergency.red : colors.status.active,
                                }}
                            />

                            {/* Item name + minRequired */}
                            <div className="flex-1 min-w-0">
                                <div
                                    className="text-sm font-medium"
                                    style={{ color: isLow ? colors.emergency.red : colors.text.primary }}
                                >
                                    {item.itemName}
                                </div>
                                <div className="text-xs" style={{ color: colors.text.muted }}>
                                    Min required: {item.minRequired} {item.unit}
                                </div>
                            </div>

                            {/* Quantity input */}
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <input
                                    type="number"
                                    min="0"
                                    value={displayQty}
                                    onChange={e => handleQtyChange(item.itemName, e.target.value)}
                                    className="w-16 text-center text-sm font-mono rounded-lg px-2 py-1.5 focus:outline-none transition-colors"
                                    style={{
                                        backgroundColor: colors.surface.hover,
                                        border: `1px solid ${editingQty !== "" ? colors.accent.blue : colors.surface.border}`,
                                        color: colors.text.primary,
                                    }}
                                />
                                <span className="text-xs" style={{ color: colors.text.muted }}>
                                    {item.unit}
                                </span>
                                <button
                                    onClick={() => handleSave(item.itemName)}
                                    disabled={editingQty === "" || saving[item.itemName]}
                                    className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                                    style={{
                                        backgroundColor: editingQty !== "" && !saving[item.itemName]
                                            ? colors.accent.blue
                                            : colors.surface.hover,
                                        color: editingQty !== "" && !saving[item.itemName]
                                            ? "#fff"
                                            : colors.text.muted,
                                    }}
                                >
                                    {saving[item.itemName] ? "…" : "Save"}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

const MaintainerDashboard = () => {
    const { user } = useAuthContext();
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedId, setSelectedId] = useState(null);

    const token = user?.token;

    const fetchVehicles = useCallback(() => {
        if (!token) return;
        setLoading(true);
        fetch("/api/command/vehicles", { headers: { Authorization: `Bearer ${token}` } })
            .then(r => r.json())
            .then(data => {
                if (data.error) throw new Error(data.error);
                const allVehicles = Array.isArray(data) ? data : [];
                const nonActive = allVehicles.filter(v => v.status !== "active" && v.status !== "working");
                setVehicles(nonActive);
                if (nonActive.length > 0 && !selectedId) {
                    setSelectedId(nonActive[0]._id);
                }
                setLoading(false);
            })
            .catch(e => { setError(e.message); setLoading(false); });
    }, [token]);

    useEffect(() => { fetchVehicles(); }, [fetchVehicles]);

    const handleRepaired = useCallback((vehicleId) => {
        setVehicles(prev => {
            const updated = prev.filter(v => v._id !== vehicleId);
            if (selectedId === vehicleId) {
                setSelectedId(updated[0]?._id || null);
            }
            return updated;
        });
    }, [selectedId]);

    const selectedVehicle = vehicles.find(v => v._id === selectedId) || null;

    const brokenCount = vehicles.filter(v => v.status === "broken").length;
    const offlineCount = vehicles.filter(v => v.status === "offline").length;

    return (
        <div
            className="flex flex-col h-full min-h-0"
            style={{ backgroundColor: colors.surface.dark }}
        >
            {/* Header */}
            <div
                className="flex items-center justify-between px-6 py-3 flex-shrink-0"
                style={{ borderBottom: `1px solid ${colors.surface.border}` }}
            >
                <div>
                    <h1
                        className="text-sm font-bold uppercase tracking-widest"
                        style={{ color: colors.text.primary }}
                    >
                        Maintainer Dashboard
                    </h1>
                    <p className="text-xs" style={{ color: colors.text.muted }}>
                        Vehicle maintenance · Inventory management
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    {brokenCount > 0 && (
                        <span
                            className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                            style={{ backgroundColor: "rgba(255,59,59,0.12)", color: colors.emergency.red }}
                        >
                            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: colors.emergency.red }} />
                            {brokenCount} broken
                        </span>
                    )}
                    {offlineCount > 0 && (
                        <span
                            className="px-3 py-1 rounded-full text-xs font-semibold"
                            style={{ backgroundColor: colors.surface.hover, color: colors.text.muted }}
                        >
                            {offlineCount} offline
                        </span>
                    )}
                </div>
            </div>

            {/* Body — split layout */}
            <div className="flex flex-1 min-h-0">
                {/* Left: vehicle list */}
                <div
                    className="flex flex-col w-64 flex-shrink-0 min-h-0 overflow-y-auto"
                    style={{
                        borderRight: `1px solid ${colors.surface.border}`,
                        backgroundColor: colors.surface.card,
                    }}
                >
                    <div
                        className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider flex-shrink-0"
                        style={{
                            color: colors.text.muted,
                            borderBottom: `1px solid ${colors.surface.border}`,
                        }}
                    >
                        Non-Active Vehicles
                    </div>

                    {loading && (
                        <div className="p-4 text-xs text-center animate-pulse" style={{ color: colors.text.muted }}>
                            Loading…
                        </div>
                    )}
                    {error && (
                        <div className="p-4 text-xs" style={{ color: colors.emergency.red }}>
                            {error}
                        </div>
                    )}
                    {!loading && !error && vehicles.length === 0 && (
                        <div className="p-4 text-xs text-center" style={{ color: colors.text.muted }}>
                            All vehicles active
                        </div>
                    )}
                    {!loading && !error && vehicles.map(v => (
                        <VehicleListItem
                            key={v._id}
                            vehicle={v}
                            selected={selectedId === v._id}
                            onClick={() => setSelectedId(v._id)}
                        />
                    ))}
                </div>

                {/* Right: inventory + repair panel */}
                <div className="flex-1 min-w-0 min-h-0">
                    {!selectedVehicle ? (
                        <div
                            className="flex flex-col items-center justify-center h-full gap-3"
                            style={{ color: colors.text.muted }}
                        >
                            <span className="text-3xl opacity-30">◉</span>
                            <p className="text-sm">
                                {vehicles.length === 0 && !loading
                                    ? "All vehicles are operational"
                                    : "Select a vehicle to view inventory"}
                            </p>
                        </div>
                    ) : (
                        <InventoryChecklist
                            key={selectedVehicle._id}
                            vehicle={selectedVehicle}
                            token={token}
                            onRepaired={handleRepaired}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default MaintainerDashboard;
