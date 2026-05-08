import { useState, useEffect, useCallback } from "react";
import { useVehicleContext } from "../hooks/useVehicleContext";
import { useAuthContext } from "../hooks/useAuthContext";

const TOKEN_COLORS = {
  bg: "#0A0E1A",
  card: "#111827",
  border: "#1F2937",
  hover: "#1E2736",
  textPrimary: "#F9FAFB",
  textSecondary: "#9CA3AF",
  textMuted: "#4B5563",
  red: "#FF3B3B",
  orange: "#FF8C00",
  green: "#00C853",
  blue: "#3B82F6",
};

const AlertIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={TOKEN_COLORS.red} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
    <line x1="12" y1="9" x2="12" y2="13"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={TOKEN_COLORS.green} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const SpinnerIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={TOKEN_COLORS.blue} strokeWidth="2" strokeLinecap="round">
    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83">
      <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite"/>
    </path>
  </svg>
);

const PackageIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/>
    <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/>
    <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
    <line x1="12" y1="22.08" x2="12" y2="12"/>
  </svg>
);

function formatRelativeTime(date) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function DriverInventoryTab() {
  const { vin, socket } = useVehicleContext();
  const { user } = useAuthContext();

  const [items, setItems] = useState([]);
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [restockSent, setRestockSent] = useState(false);

  const fetchInventory = useCallback(async () => {
    if (!vin) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/vehicle/${vin}/inventory`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      if (!res.ok) throw new Error((await res.json()).error || "Failed to fetch");
      const data = await res.json();
      setItems(data);
      setEdits({});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [vin, user.token]);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const handleQuantityChange = (itemName, value) => {
    setEdits(prev => ({ ...prev, [itemName]: value }));
  };

  const effectiveQty = (item) => {
    const edited = edits[item.itemName];
    return edited !== undefined ? Number(edited) : item.quantity;
  };

  const isLow = (item) => effectiveQty(item) < item.minRequired;
  const lowItems = items.filter(isLow);
  const dirtyItems = items.filter(i => edits[i.itemName] !== undefined);

  const handleSubmit = async () => {
    if (dirtyItems.length === 0) return;
    setSubmitting(true);
    setSubmitStatus(null);
    try {
      await Promise.all(
        dirtyItems.map(item =>
          fetch(`/api/vehicle/${vin}/inventory/${encodeURIComponent(item.itemName)}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${user.token}`,
            },
            body: JSON.stringify({ quantity: Number(edits[item.itemName]) }),
          }).then(async r => {
            if (!r.ok) throw new Error((await r.json()).error || "Update failed");
          })
        )
      );
      setSubmitStatus("ok");
      await fetchInventory();
    } catch (err) {
      setSubmitStatus(err.message);
    } finally {
      setSubmitting(false);
      setTimeout(() => setSubmitStatus(null), 3000);
    }
  };

  const handleRequestRestock = () => {
    if (!socket || lowItems.length === 0) return;
    socket.emit("inventory_low_report", {
      items: lowItems.map(i => ({
        itemName: i.itemName,
        quantity: effectiveQty(i),
        minRequired: i.minRequired,
        unit: i.unit,
        shortfall: i.minRequired - effectiveQty(i),
      })),
    });
    setRestockSent(true);
    setTimeout(() => setRestockSent(false), 4000);
  };

  return (
    <div style={{
      height: "100%",
      display: "flex",
      flexDirection: "column",
      background: TOKEN_COLORS.bg,
      fontFamily: "'DM Mono', 'Courier New', monospace",
      color: TOKEN_COLORS.textPrimary,
      overflow: "hidden",
    }}>
      {/* header */}
      <div style={{
        padding: "20px 24px 16px",
        borderBottom: `1px solid ${TOKEN_COLORS.border}`,
        background: TOKEN_COLORS.card,
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <span style={{ color: TOKEN_COLORS.blue, opacity: 0.8 }}><PackageIcon /></span>
          <span style={{ fontSize: 11, letterSpacing: "0.18em", color: TOKEN_COLORS.textMuted, textTransform: "uppercase" }}>
            Vehicle Manifest
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
          <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "0.04em", color: TOKEN_COLORS.textPrimary }}>
            {vin ? vin.toUpperCase() : "—"}
          </span>
          {lowItems.length > 0 && (
            <span style={{
              fontSize: 11,
              letterSpacing: "0.1em",
              color: TOKEN_COLORS.red,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 4,
              animation: "pulseText 1.5s ease-in-out infinite",
            }}>
              <AlertIcon /> {lowItems.length} LOW
            </span>
          )}
        </div>
      </div>

      {/* content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "0 0 80px 0" }}>
        {loading && (
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: 200 }}>
            <SpinnerIcon />
          </div>
        )}
        {error && (
          <div style={{ margin: 24, padding: 16, background: "#1a0a0a", border: `1px solid ${TOKEN_COLORS.red}`, borderRadius: 8, color: TOKEN_COLORS.red, fontSize: 13 }}>
            {error}
          </div>
        )}
        {!loading && !error && items.length === 0 && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 200, color: TOKEN_COLORS.textMuted }}>
            <PackageIcon />
            <span style={{ marginTop: 12, fontSize: 13 }}>No inventory recorded</span>
          </div>
        )}
        {!loading && !error && items.length > 0 && (
          <>
            {/* column headers */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "1fr 90px 80px 60px 70px",
              gap: 0,
              padding: "10px 24px",
              fontSize: 10,
              letterSpacing: "0.14em",
              color: TOKEN_COLORS.textMuted,
              textTransform: "uppercase",
              borderBottom: `1px solid ${TOKEN_COLORS.border}`,
            }}>
              <span>Item</span>
              <span style={{ textAlign: "right" }}>Qty</span>
              <span style={{ textAlign: "right" }}>Min</span>
              <span style={{ textAlign: "right" }}>Unit</span>
              <span style={{ textAlign: "right" }}>Updated</span>
            </div>

            {items.map((item) => {
              const low = isLow(item);
              const edited = edits[item.itemName] !== undefined;
              const currentQty = effectiveQty(item);

              return (
                <div
                  key={item.itemName}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 90px 80px 60px 70px",
                    alignItems: "center",
                    gap: 0,
                    padding: "14px 24px",
                    borderBottom: `1px solid ${low ? "rgba(255,59,59,0.3)" : TOKEN_COLORS.border}`,
                    background: low ? "rgba(255,59,59,0.14)" : "transparent",
                    transition: "background 0.2s",
                    position: "relative",
                  }}
                >
                  {/* low indicator stripe */}
                  {low && (
                    <div style={{
                      position: "absolute",
                      left: 0, top: 0, bottom: 0,
                      width: 4,
                      background: TOKEN_COLORS.red,
                    }} />
                  )}

                  {/* item name */}
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, marginTop: 1 }}>
                      {low ? <AlertIcon /> : <CheckIcon />}
                    </span>
                    <span style={{
                      fontSize: 13,
                      fontWeight: low ? 600 : 400,
                      color: low ? TOKEN_COLORS.textPrimary : TOKEN_COLORS.textSecondary,
                      letterSpacing: "0.02em",
                    }}>
                      {item.itemName}
                    </span>
                    {edited && (
                      <span style={{
                        fontSize: 9,
                        letterSpacing: "0.1em",
                        color: TOKEN_COLORS.orange,
                        fontWeight: 600,
                        marginLeft: 2,
                      }}>EDITED</span>
                    )}
                  </div>

                  {/* qty input */}
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <input
                      type="number"
                      min="0"
                      value={edits[item.itemName] !== undefined ? edits[item.itemName] : item.quantity}
                      onChange={e => handleQuantityChange(item.itemName, e.target.value)}
                      style={{
                        width: 68,
                        background: edited ? "rgba(59,130,246,0.1)" : TOKEN_COLORS.card,
                        border: `1px solid ${edited ? TOKEN_COLORS.blue : low ? TOKEN_COLORS.red : TOKEN_COLORS.border}`,
                        borderRadius: 6,
                        padding: "5px 8px",
                        color: low ? TOKEN_COLORS.red : TOKEN_COLORS.textPrimary,
                        fontSize: 14,
                        fontFamily: "inherit",
                        fontWeight: 600,
                        textAlign: "right",
                        outline: "none",
                        transition: "border-color 0.15s",
                      }}
                    />
                  </div>

                  {/* min required */}
                  <div style={{ textAlign: "right", fontSize: 13, color: TOKEN_COLORS.textMuted }}>
                    {item.minRequired}
                  </div>

                  {/* unit */}
                  <div style={{ textAlign: "right", fontSize: 11, color: TOKEN_COLORS.textMuted, letterSpacing: "0.06em" }}>
                    {item.unit}
                  </div>

                  {/* last updated */}
                  <div style={{ textAlign: "right", fontSize: 10, color: TOKEN_COLORS.textMuted }}>
                    {formatRelativeTime(item.lastUpdated)}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* sticky footer */}
      <div style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        padding: "14px 24px",
        borderTop: `1px solid ${TOKEN_COLORS.border}`,
        background: TOKEN_COLORS.card,
        display: "flex",
        gap: 10,
        alignItems: "center",
      }}>
        {submitStatus === "ok" && (
          <span style={{ fontSize: 11, color: TOKEN_COLORS.green, letterSpacing: "0.1em", marginRight: 4 }}>
            ✓ SAVED
          </span>
        )}
        {submitStatus && submitStatus !== "ok" && (
          <span style={{ fontSize: 11, color: TOKEN_COLORS.red, marginRight: 4 }}>{submitStatus}</span>
        )}

        <button
          onClick={handleSubmit}
          disabled={submitting || dirtyItems.length === 0}
          style={{
            flex: 1,
            padding: "10px 0",
            background: dirtyItems.length > 0 ? TOKEN_COLORS.blue : TOKEN_COLORS.border,
            border: "none",
            borderRadius: 8,
            color: dirtyItems.length > 0 ? "#fff" : TOKEN_COLORS.textMuted,
            fontSize: 11,
            fontFamily: "inherit",
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            cursor: dirtyItems.length > 0 ? "pointer" : "not-allowed",
            transition: "background 0.15s, opacity 0.15s",
            opacity: submitting ? 0.6 : 1,
          }}
        >
          {submitting ? "Saving…" : `Submit Report${dirtyItems.length > 0 ? ` (${dirtyItems.length})` : ""}`}
        </button>

        {lowItems.length > 0 && (
          <button
            onClick={handleRequestRestock}
            disabled={restockSent}
            style={{
              padding: "10px 16px",
              background: restockSent ? TOKEN_COLORS.border : "rgba(255,140,0,0.15)",
              border: `1px solid ${restockSent ? TOKEN_COLORS.border : TOKEN_COLORS.orange}`,
              borderRadius: 8,
              color: restockSent ? TOKEN_COLORS.textMuted : TOKEN_COLORS.orange,
              fontSize: 11,
              fontFamily: "inherit",
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: restockSent ? "default" : "pointer",
              whiteSpace: "nowrap",
              transition: "all 0.15s",
            }}
          >
            {restockSent ? "✓ Sent" : `Restock (${lowItems.length})`}
          </button>
        )}
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&display=swap');
        @keyframes pulseText {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button { opacity: 0.4; }
        input[type=number]:focus {
          border-color: #3B82F6 !important;
          box-shadow: 0 0 0 2px rgba(59,130,246,0.15);
        }
      `}</style>
    </div>
  );
}
