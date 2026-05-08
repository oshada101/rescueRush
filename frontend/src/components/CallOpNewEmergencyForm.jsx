import { useEffect, useState } from "react";
import { useAddNewEmergency } from "../hooks/useAddNewEmergency";
import LocationSelectionMap from "./LocationSelectionMap";
import { useCallopContext } from "../hooks/useCallopContext";
import VoiceTranscript from "./VoiceTranscript";

const C = {
  bg: "#080C15",
  panel: "#0D1220",
  card: "#111827",
  border: "#1C2740",
  borderHover: "#2D3F60",
  text: "#CBD5E1",
  muted: "#4B5A72",
  dim: "#2D3A50",
  red: "#EF4444",
  redGlow: "rgba(239,68,68,0.15)",
  blue: "#3B82F6",
  blueGlow: "rgba(59,130,246,0.12)",
  amber: "#F59E0B",
  green: "#10B981",
  inputBg: "#0A0F1C",
};

const EMERGENCY_TYPES = [
  "Heart Attack",
  "Stroke",
  "Severe Allergic Reaction (Anaphylaxis)",
  "Choking",
  "Unconsciousness",
  "Severe Bleeding",
  "Respiratory Distress",
  "Trauma",
  "Heat Stroke",
  "Seizures",
];

const SEVERITY_COLOR = {
  "Heart Attack": C.red,
  "Stroke": C.red,
  "Severe Allergic Reaction (Anaphylaxis)": C.amber,
  "Choking": C.red,
  "Unconsciousness": C.red,
  "Severe Bleeding": C.red,
  "Respiratory Distress": C.amber,
  "Trauma": C.amber,
  "Heat Stroke": C.amber,
  "Seizures": C.amber,
};

function Label({ children }) {
  return (
    <div style={{
      fontSize: 10,
      fontWeight: 700,
      letterSpacing: "0.12em",
      textTransform: "uppercase",
      color: C.muted,
      marginBottom: 6,
    }}>
      {children}
    </div>
  );
}

function Input({ value, onChange, type = "text", placeholder }) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        width: "100%",
        background: C.inputBg,
        border: `1px solid ${focused ? C.blue : C.border}`,
        borderRadius: 6,
        padding: "9px 12px",
        fontSize: 13,
        color: C.text,
        outline: "none",
        boxSizing: "border-box",
        transition: "border-color 0.15s",
        boxShadow: focused ? `0 0 0 3px ${C.blueGlow}` : "none",
      }}
    />
  );
}

function Textarea({ value, onChange, placeholder, rows = 3 }) {
  const [focused, setFocused] = useState(false);
  return (
    <textarea
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        width: "100%",
        background: C.inputBg,
        border: `1px solid ${focused ? C.blue : C.border}`,
        borderRadius: 6,
        padding: "9px 12px",
        fontSize: 13,
        color: C.text,
        outline: "none",
        resize: "vertical",
        boxSizing: "border-box",
        transition: "border-color 0.15s",
        boxShadow: focused ? `0 0 0 3px ${C.blueGlow}` : "none",
        fontFamily: "inherit",
      }}
    />
  );
}

function Select({ value, onChange, options, placeholder }) {
  const [focused, setFocused] = useState(false);
  const selected = options.find((o) => o === value);
  const accentColor = selected ? SEVERITY_COLOR[selected] ?? C.blue : C.muted;
  return (
    <select
      value={value}
      onChange={onChange}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        width: "100%",
        background: C.inputBg,
        border: `1px solid ${focused ? accentColor : C.border}`,
        borderRadius: 6,
        padding: "9px 12px",
        fontSize: 13,
        color: value ? C.text : C.muted,
        outline: "none",
        cursor: "pointer",
        boxSizing: "border-box",
        transition: "border-color 0.15s",
        boxShadow: focused ? `0 0 0 3px ${value ? `${accentColor}22` : C.blueGlow}` : "none",
        appearance: "none",
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%234B5A72' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 12px center",
        paddingRight: 32,
      }}
    >
      <option value="" disabled style={{ color: C.muted }}>{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o} style={{ background: "#111827", color: C.text }}>{o}</option>
      ))}
    </select>
  );
}

function SectionHeader({ label, accent }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: 8,
      marginBottom: 14,
      marginTop: 4,
    }}>
      <div style={{
        width: 3,
        height: 16,
        borderRadius: 2,
        background: accent ?? C.red,
        flexShrink: 0,
      }} />
      <span style={{
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color: accent ?? C.red,
      }}>
        {label}
      </span>
      <div style={{ flex: 1, height: 1, background: C.border }} />
    </div>
  );
}

function PatientCard({ patient, index, total, onChange, onRemove }) {
  const typeColor = SEVERITY_COLOR[patient.emergencyType] ?? C.blue;
  return (
    <div style={{
      background: C.card,
      border: `1px solid ${patient.emergencyType ? `${typeColor}44` : C.border}`,
      borderRadius: 8,
      padding: "14px 16px",
      marginBottom: 10,
      position: "relative",
      transition: "border-color 0.2s",
    }}>
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 22,
            height: 22,
            borderRadius: "50%",
            background: `${typeColor}22`,
            border: `1px solid ${typeColor}55`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 11,
            fontWeight: 700,
            color: typeColor,
          }}>
            {index + 1}
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Patient
          </span>
        </div>
        {total > 1 && (
          <button
            onClick={onRemove}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: C.muted,
              fontSize: 16,
              lineHeight: 1,
              padding: "2px 6px",
              borderRadius: 4,
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = C.red}
            onMouseLeave={(e) => e.currentTarget.style.color = C.muted}
          >
            ×
          </button>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div>
            <Label>Name</Label>
            <Input value={patient.name} onChange={(e) => onChange(e, "name", index)} placeholder="Full name" />
          </div>
          <div>
            <Label>Age</Label>
            <Input type="number" value={patient.age} onChange={(e) => onChange(e, "age", index)} placeholder="—" />
          </div>
        </div>
        <div>
          <Label>Emergency Type</Label>
          <Select
            value={patient.emergencyType}
            onChange={(e) => onChange(e, "emergencyType", index)}
            options={EMERGENCY_TYPES}
            placeholder="Select type"
          />
        </div>
        <div>
          <Label>Details</Label>
          <Textarea
            value={patient.details}
            onChange={(e) => onChange(e, "details", index)}
            placeholder="Patient-specific notes..."
            rows={2}
          />
        </div>
      </div>
    </div>
  );
}

export default function CallOpNewEmergencyForm({ setActiveTab }) {
  const { makeNewEmergency, error, isLoading } = useAddNewEmergency();
  const [location, setLocation] = useState(null);
  const { dispatch } = useCallopContext();
  const [externalPosition, setExternalPosition] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);

  const [emergency, setEmergency] = useState({
    caller: { number: "", name: "" },
    details: "",
    patients: [],
    emergencyType: "",
  });

  useEffect(() => { void location; }, [location]);

  const handleVoiceExtraction = (result) => {
    setEmergency((prev) => {
      const next = { ...prev };
      if (result.emergencyType) next.emergencyType = result.emergencyType;
      if (result.patientDetails) next.details = result.patientDetails;
      if (result.patientCount && prev.patients.length === 0) {
        const count = Math.min(result.patientCount, 10);
        next.patients = Array.from({ length: count }, () => ({
          name: "",
          age: "",
          emergencyType: result.emergencyType || "",
          details: result.patientDetails || "",
        }));
      }
      return next;
    });
    if (result.location?.lat != null && result.location?.lng != null) {
      setExternalPosition({ lat: result.location.lat, lng: result.location.lng });
    }
  };

  const addPatient = () => {
    setEmergency((prev) => ({
      ...prev,
      patients: [...prev.patients, { name: "", age: "", emergencyType: "", details: "" }],
    }));
  };

  const removePatient = (index) => {
    setEmergency((prev) => ({
      ...prev,
      patients: prev.patients.filter((_, i) => i !== index),
    }));
  };

  const handleChange = (e, field, index = null) => {
    const { value } = e.target;
    if (index !== null) {
      setEmergency((prev) => {
        const patients = [...prev.patients];
        patients[index] = { ...patients[index], [field]: value };
        return { ...prev, patients };
      });
    } else if (field.includes("caller.")) {
      setEmergency((prev) => ({
        ...prev,
        caller: { ...prev.caller, [field.split(".")[1]]: value },
      }));
    } else {
      setEmergency((prev) => ({ ...prev, [field]: value }));
    }
  };

  const validateForm = () => {
    const errors = [];
    if (!emergency.caller.name.trim()) errors.push("Caller name required");
    if (!emergency.caller.number.trim()) errors.push("Caller number required");
    if (!emergency.emergencyType) errors.push("Emergency type required");
    if (emergency.patients.length === 0) errors.push("At least one patient required");
    emergency.patients.forEach((p, i) => {
      if (!p.emergencyType) errors.push(`Patient ${i + 1}: emergency type required`);
    });
    if (!location) errors.push("Location required — drop a pin on the map");
    return errors;
  };

  const handleSubmit = async () => {
    const errors = validateForm();
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }
    setValidationErrors([]);
    const res = await makeNewEmergency({ ...emergency, location });
    dispatch({ type: "SET_CURRENT_EMERGENCY", payload: res });
    setActiveTab("ongoing_emergency");
  };

  const typeColor = SEVERITY_COLOR[emergency.emergencyType] ?? null;

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background: C.bg }}>
      {/* Map — left */}
      <div style={{ flex: 1, minWidth: 0, position: "relative" }}>
        <LocationSelectionMap setLocation={setLocation} externalPosition={externalPosition} />
        {location && (
          <div style={{
            position: "absolute",
            bottom: 16,
            left: 16,
            background: "rgba(8,12,21,0.9)",
            border: `1px solid ${C.green}44`,
            borderRadius: 6,
            padding: "6px 12px",
            fontSize: 11,
            color: C.green,
            fontWeight: 600,
            letterSpacing: "0.08em",
            backdropFilter: "blur(8px)",
            pointerEvents: "none",
          }}>
            ✓ LOCATION SET
          </div>
        )}
      </div>

      {/* Form panel — right */}
      <div style={{
        width: 420,
        flexShrink: 0,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: C.panel,
        borderLeft: `1px solid ${C.border}`,
      }}>
        {/* Header */}
        <div style={{
          padding: "14px 18px",
          borderBottom: `1px solid ${C.border}`,
          background: C.card,
          flexShrink: 0,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: C.red,
              boxShadow: `0 0 8px ${C.red}`,
              animation: "pulse 1.4s ease-in-out infinite",
            }} />
            <span style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: C.red,
            }}>
              New Emergency
            </span>
          </div>
        </div>

        {/* Scrollable content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px" }}>

          {/* Voice transcript */}
          <VoiceTranscript
            onExtraction={handleVoiceExtraction}
            onTranscriptUpdate={() => {}}
          />

          <div style={{ height: 14 }} />

          {/* Caller section */}
          <SectionHeader label="Caller Info" accent={C.blue} />
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <Label>Caller Name</Label>
              <Input
                value={emergency.caller.name}
                onChange={(e) => handleChange(e, "caller.name")}
                placeholder="Full name"
              />
            </div>
            <div>
              <Label>Caller Number</Label>
              <Input
                value={emergency.caller.number}
                onChange={(e) => handleChange(e, "caller.number")}
                placeholder="+1 (555) 000-0000"
              />
            </div>
          </div>

          <div style={{ height: 18 }} />

          {/* Emergency section */}
          <SectionHeader label="Emergency" accent={typeColor ?? C.red} />
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <Label>Type</Label>
              <Select
                value={emergency.emergencyType}
                onChange={(e) => handleChange(e, "emergencyType")}
                options={EMERGENCY_TYPES}
                placeholder="Select emergency type"
              />
            </div>
            <div>
              <Label>Situation Details</Label>
              <Textarea
                value={emergency.details}
                onChange={(e) => handleChange(e, "details")}
                placeholder="Describe what's happening..."
                rows={3}
              />
            </div>
          </div>

          <div style={{ height: 18 }} />

          {/* Patients section */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <SectionHeader label={`Patients (${emergency.patients.length})`} accent={C.amber} />
          </div>

          {emergency.patients.map((patient, index) => (
            <PatientCard
              key={index}
              patient={patient}
              index={index}
              total={emergency.patients.length}
              onChange={handleChange}
              onRemove={() => removePatient(index)}
            />
          ))}

          <button
            onClick={addPatient}
            style={{
              width: "100%",
              background: "none",
              border: `1px dashed ${C.borderHover}`,
              borderRadius: 8,
              padding: "10px 0",
              cursor: "pointer",
              color: C.muted,
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              transition: "all 0.15s",
              marginBottom: 4,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = C.blue;
              e.currentTarget.style.color = C.blue;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = C.borderHover;
              e.currentTarget.style.color = C.muted;
            }}
          >
            + Add Patient
          </button>

          {/* Validation errors */}
          {validationErrors.length > 0 && (
            <div style={{
              marginTop: 14,
              background: C.redGlow,
              border: `1px solid ${C.red}44`,
              borderRadius: 6,
              padding: "10px 14px",
            }}>
              {validationErrors.map((e, i) => (
                <div key={i} style={{ fontSize: 12, color: C.red, marginBottom: i < validationErrors.length - 1 ? 4 : 0 }}>
                  · {e}
                </div>
              ))}
            </div>
          )}

          {error && (
            <div style={{
              marginTop: 10,
              fontSize: 12,
              color: C.red,
              background: C.redGlow,
              border: `1px solid ${C.red}44`,
              borderRadius: 6,
              padding: "8px 12px",
            }}>
              {error}
            </div>
          )}

          <div style={{ height: 8 }} />
        </div>

        {/* Submit footer */}
        <div style={{
          padding: "12px 18px",
          borderTop: `1px solid ${C.border}`,
          background: C.card,
          flexShrink: 0,
        }}>
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            style={{
              width: "100%",
              background: isLoading ? C.dim : C.red,
              border: "none",
              borderRadius: 8,
              padding: "11px 0",
              cursor: isLoading ? "not-allowed" : "pointer",
              color: "#fff",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              transition: "all 0.15s",
              boxShadow: isLoading ? "none" : `0 0 20px ${C.redGlow}`,
            }}
            onMouseEnter={(e) => {
              if (!isLoading) e.currentTarget.style.background = "#DC2626";
            }}
            onMouseLeave={(e) => {
              if (!isLoading) e.currentTarget.style.background = C.red;
            }}
          >
            {isLoading ? "Dispatching…" : "Dispatch Emergency"}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 2px; }
        ::-webkit-scrollbar-thumb:hover { background: ${C.dim}; }
      `}</style>
    </div>
  );
}
