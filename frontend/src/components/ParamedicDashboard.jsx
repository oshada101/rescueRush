import React, { useEffect, useState, useCallback } from 'react';
import io from 'socket.io-client';
import { usePatientContext } from '../hooks/usePatientContext';
import { useAuthContext } from '../hooks/useAuthContext';
import HospitalCapacityBar from './ui/HospitalCapacityBar';
import LiveIndicator from './ui/LiveIndicator';

// ── Haversine distance (km) ──────────────────────────────────────────────────
function haversine(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── Design tokens ────────────────────────────────────────────────────────────
const C = {
    bg: '#0A0E1A',
    card: '#111827',
    border: '#1F2937',
    primary: '#F9FAFB',
    secondary: '#9CA3AF',
    muted: '#4B5563',
    blue: '#3B82F6',
    green: '#00C853',
    orange: '#FF8C00',
    yellow: '#FFD700',
    red: '#FF3B3B',
    triage: { RED: '#FF3B3B', YELLOW: '#FFD700', GREEN: '#00C853', BLACK: '#374151' },
};

// ── Status Stepper ───────────────────────────────────────────────────────────
const STEPS = ['pending', 'assigned', 'picked', 'onway', 'done'];
const STEP_LABELS = { pending: 'Pending', assigned: 'Assigned', picked: 'Picked Up', onway: 'En Route', done: 'Done' };

function StatusStepper({ status }) {
    const currentIdx = STEPS.indexOf(status);
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, width: '100%' }}>
            {STEPS.map((step, i) => {
                const done = i < currentIdx;
                const active = i === currentIdx;
                const color = done || active ? C.blue : C.border;
                const labelColor = active ? C.primary : done ? C.blue : C.muted;
                return (
                    <React.Fragment key={step}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, minWidth: 0 }}>
                            <div style={{
                                width: 24, height: 24,
                                borderRadius: '50%',
                                background: active ? C.blue : done ? C.blue + '33' : C.card,
                                border: `2px solid ${color}`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                marginBottom: 4,
                                flexShrink: 0,
                                fontSize: 10,
                                color: active ? '#fff' : done ? C.blue : C.muted,
                                fontWeight: 700,
                                transition: 'all 0.3s',
                            }}>
                                {done ? '✓' : i + 1}
                            </div>
                            <span style={{
                                fontSize: 9,
                                color: labelColor,
                                fontFamily: 'monospace',
                                letterSpacing: '0.05em',
                                textTransform: 'uppercase',
                                textAlign: 'center',
                                lineHeight: 1.2,
                                wordBreak: 'break-word',
                            }}>
                                {STEP_LABELS[step]}
                            </span>
                        </div>
                        {i < STEPS.length - 1 && (
                            <div style={{
                                height: 2,
                                flex: 1,
                                background: i < currentIdx ? C.blue : C.border,
                                marginBottom: 20,
                                transition: 'background 0.3s',
                                maxWidth: 24,
                            }} />
                        )}
                    </React.Fragment>
                );
            })}
        </div>
    );
}

// ── Sparkline ────────────────────────────────────────────────────────────────
function Sparkline({ values, color, height = 36 }) {
    if (!values || values.length < 2) {
        return (
            <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 9, color: C.muted, fontFamily: 'monospace', letterSpacing: '0.1em' }}>NO HISTORY</span>
            </div>
        );
    }
    const W = 160, H = height, pad = 3;
    const min = Math.min(...values) - 2;
    const max = Math.max(...values) + 2;
    const range = max - min || 1;
    const xStep = (W - pad * 2) / (values.length - 1);
    const pts = values.map((v, i) => {
        const x = pad + i * xStep;
        const y = H - pad - ((v - min) / range) * (H - pad * 2);
        return `${x},${y}`;
    }).join(' ');
    const lastX = pad + (values.length - 1) * xStep;
    const lastY = H - pad - ((values[values.length - 1] - min) / range) * (H - pad * 2);
    const gradId = `sg-${color.replace('#', '')}`;
    return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height }} preserveAspectRatio="none">
            <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.25" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
            <polygon
                points={`${pad},${H - pad} ${pts} ${lastX},${H - pad}`}
                fill={`url(#${gradId})`}
            />
            <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5"
                strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={lastX} cy={lastY} r="3" fill={color} />
        </svg>
    );
}

// ── Vitals Card ──────────────────────────────────────────────────────────────
function VitalCard({ label, value, unit, color, sparkValues }) {
    return (
        <div style={{
            background: C.card,
            border: `1px solid ${C.border}`,
            borderRadius: 12,
            padding: '14px 14px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
        }}>
            <div style={{ fontSize: 10, letterSpacing: '0.15em', color: C.muted, fontFamily: 'monospace', textTransform: 'uppercase' }}>
                {label}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{ fontSize: 26, fontWeight: 800, color: value != null ? color : C.muted, fontFamily: 'monospace', lineHeight: 1 }}>
                    {value ?? '—'}
                </span>
                {unit && value != null && (
                    <span style={{ fontSize: 11, color: C.muted, fontFamily: 'monospace' }}>{unit}</span>
                )}
            </div>
            <Sparkline values={sparkValues} color={color} height={36} />
        </div>
    );
}

// ── Hospital Score Card ──────────────────────────────────────────────────────
const MEDALS = ['🥇', '🥈', '🥉'];

function HospitalCard({ hospital, rank, patientLat, patientLng }) {
    const distKm =
        patientLat != null && hospital.location
            ? haversine(patientLat, patientLng, hospital.location.lat, hospital.location.long)
            : null;

    return (
        <div style={{
            background: C.card,
            border: `1px solid ${C.border}`,
            borderRadius: 12,
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
        }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <span style={{ fontSize: 20, flexShrink: 0, lineHeight: 1 }}>{MEDALS[rank] ?? `#${rank + 1}`}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {hospital.name}
                    </div>
                    <div style={{ fontSize: 11, color: C.muted, display: 'flex', gap: 8, marginTop: 2 }}>
                        <span>{hospital.city}</span>
                        {distKm != null && (
                            <span style={{ color: C.secondary, fontFamily: 'monospace' }}>{distKm.toFixed(1)} km</span>
                        )}
                        {hospital.Emergency_Unit && (
                            <span style={{ color: C.red, fontFamily: 'monospace', fontWeight: 700 }}>ER</span>
                        )}
                    </div>
                </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <HospitalCapacityBar
                    available={hospital.availableBeds ?? 0}
                    total={hospital.totalBeds ?? 0}
                    label="Beds"
                />
                <HospitalCapacityBar
                    available={hospital.availableICU ?? 0}
                    total={hospital.totalICU ?? 0}
                    label="ICU"
                />
            </div>
        </div>
    );
}

// ── Vitals Form ──────────────────────────────────────────────────────────────
function VitalsForm({ patient, user, onVitalsSubmitted }) {
    const [bp, setBp] = useState('');
    const [pulse, setPulse] = useState('');
    const [temp, setTemp] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!bp || !pulse || !temp) { setError('All vital signs required'); return; }
        setError(null);
        setSubmitting(true);
        try {
            const res = await fetch('/api/patients/patientDetails/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: patient._id,
                    pulse: Number(pulse),
                    bloodPressure: bp,
                    temperature: Number(temp),
                    recordedBy: user._id,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Update failed');
            onVitalsSubmitted(data);
            setBp(''); setPulse(''); setTemp('');
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const inputStyle = {
        width: '100%', padding: '10px 12px', borderRadius: 8,
        background: '#0A0E1A', border: `1px solid ${C.border}`,
        color: C.primary, fontSize: 14, fontFamily: 'monospace',
        outline: 'none', boxSizing: 'border-box',
        transition: 'border-color 0.15s',
    };

    return (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                {[
                    { label: 'Blood Pressure', placeholder: '120/80', value: bp, onChange: setBp, type: 'text' },
                    { label: 'Pulse (bpm)', placeholder: '72', value: pulse, onChange: setPulse, type: 'number' },
                    { label: 'Temp (°C)', placeholder: '37.0', value: temp, onChange: setTemp, type: 'number', step: '0.1' },
                ].map(({ label, placeholder, value, onChange, type, step }) => (
                    <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <label style={{ fontSize: 10, letterSpacing: '0.12em', color: C.muted, fontFamily: 'monospace', textTransform: 'uppercase' }}>
                            {label}
                        </label>
                        <input
                            type={type}
                            step={step}
                            placeholder={placeholder}
                            value={value}
                            onChange={e => onChange(e.target.value)}
                            style={inputStyle}
                            onFocus={e => e.target.style.borderColor = C.blue}
                            onBlur={e => e.target.style.borderColor = C.border}
                        />
                    </div>
                ))}
            </div>
            {error && (
                <div style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(255,59,59,0.1)', border: `1px solid rgba(255,59,59,0.3)`, color: C.red, fontSize: 12, fontFamily: 'monospace' }}>
                    {error}
                </div>
            )}
            <button
                type="submit"
                disabled={submitting}
                style={{
                    padding: '12px', borderRadius: 8, border: 'none',
                    background: submitting ? C.border : C.blue,
                    color: submitting ? C.muted : '#fff',
                    fontSize: 12, fontWeight: 700, letterSpacing: '0.14em',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    fontFamily: 'monospace', textTransform: 'uppercase',
                    transition: 'background 0.15s',
                }}
            >
                {submitting ? 'Transmitting…' : 'Submit Vitals'}
            </button>
        </form>
    );
}

// ── Main Dashboard ───────────────────────────────────────────────────────────
const ParamedicDashboard = () => {
    const { user } = useAuthContext();
    const { patient, dispatch } = usePatientContext();

    const [connected, setConnected] = useState(false);
    const [triage, setTriage] = useState(null);
    const [vitalsHistory, setVitalsHistory] = useState([]);
    const [hospitals, setHospitals] = useState([]);
    const [hospitalsLoading, setHospitalsLoading] = useState(false);

    useEffect(() => {
        if (!user || user.role !== 'paramedic' || !user.Token) return;
        const socket = io('http://localhost:4000/patient', { auth: { token: user.Token } });
        socket.on('connect', () => {
            setConnected(true);
            socket.emit('ClientToSocket', { name: 'patientform' });
        });
        socket.on('SocketToClient', (data) => dispatch({ type: 'SET_PAT', payload: data }));
        socket.on('disconnect', () => setConnected(false));
        return () => socket.disconnect();
    }, [user]);

    useEffect(() => {
        if (!patient?._id) return;
        fetch(`/api/patients/${patient._id}/vitals-history?limit=20`)
            .then(r => r.json())
            .then(setVitalsHistory)
            .catch(console.error);
    }, [patient?._id]);

    useEffect(() => {
        setHospitalsLoading(true);
        fetch('/api/patients/hospitals')
            .then(r => r.json())
            .then(data => { if (Array.isArray(data)) setHospitals(data); })
            .catch(console.error)
            .finally(() => setHospitalsLoading(false));
    }, []);

    const handleVitalsSubmitted = useCallback((data) => {
        if (data.triage) setTriage(data.triage);
        if (patient?._id) {
            fetch(`/api/patients/${patient._id}/vitals-history?limit=20`)
                .then(r => r.json())
                .then(setVitalsHistory)
                .catch(console.error);
        }
    }, [patient?._id]);

    const scoredHospitals = hospitals
        .map(h => {
            const dist = h.location ? haversine(7.8731, 80.7718, h.location.lat, h.location.long) : 999;
            return { ...h, _score: (h.availableBeds ?? 0) / (1 + dist), _dist: dist };
        })
        .sort((a, b) => b._score - a._score)
        .slice(0, 3);

    // Build sparkline arrays from vitals history (most recent last)
    const historyAsc = [...vitalsHistory].reverse();
    const pulseValues = historyAsc.map(v => v.pulse).filter(v => v != null);
    const tempValues = historyAsc.map(v => v.temperature).filter(v => v != null);
    // BP is a string like "120/80" — extract systolic
    const bpValues = historyAsc
        .map(v => v.bloodPressure ? parseInt(v.bloodPressure.split('/')[0]) : null)
        .filter(v => v != null && !isNaN(v));

    const triageColor = triage ? C.triage[triage.level] || C.secondary : null;

    return (
        <div style={{
            minHeight: '100vh',
            background: C.bg,
            fontFamily: "'DM Mono', 'Courier New', monospace",
            color: C.primary,
        }}>
            {/* Top bar */}
            <div style={{
                padding: '12px 16px',
                borderBottom: `1px solid ${C.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: C.card,
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{
                        fontSize: 10, letterSpacing: '0.2em', fontWeight: 800,
                        color: C.red, background: C.red + '18',
                        padding: '3px 8px', borderRadius: 4, fontFamily: 'monospace',
                    }}>
                        PARAMEDIC
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 600, color: C.primary }}>
                        {user.firstName} {user.lastName}
                    </span>
                </div>
                <LiveIndicator connected={connected} label={connected ? 'LIVE' : 'OFFLINE'} />
            </div>

            {patient ? (
                <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>

                    {/* ── TRIAGE HEADER CARD (half colored background) ── */}
                    <div style={{
                        borderRadius: 16,
                        overflow: 'hidden',
                        border: `1px solid ${triageColor || C.border}`,
                        boxShadow: triageColor ? `0 0 32px ${triageColor}33` : 'none',
                    }}>
                        {/* Top half — triage color */}
                        <div style={{
                            background: triageColor
                                ? triageColor + (triage?.level === 'BLACK' ? '' : '22')
                                : C.card,
                            padding: '20px 20px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            borderBottom: `1px solid ${triageColor || C.border}`,
                            minHeight: 80,
                        }}>
                            <div>
                                <div style={{ fontSize: 11, color: triageColor || C.muted, letterSpacing: '0.16em', fontWeight: 700, marginBottom: 6 }}>
                                    TRIAGE LEVEL
                                </div>
                                {triage ? (
                                    <div style={{
                                        fontSize: 40,
                                        fontWeight: 900,
                                        color: triageColor,
                                        letterSpacing: '-0.02em',
                                        lineHeight: 1,
                                        fontFamily: "'Barlow Condensed', 'Impact', sans-serif",
                                        textShadow: `0 0 24px ${triageColor}66`,
                                    }}>
                                        {triage.level}
                                    </div>
                                ) : (
                                    <div style={{ fontSize: 20, color: C.muted, fontWeight: 600 }}>PENDING</div>
                                )}
                            </div>
                            {triage && (
                                <div style={{
                                    fontSize: 52,
                                    opacity: 0.5,
                                    lineHeight: 1,
                                }}>
                                    {triage.level === 'RED' ? '🔴' : triage.level === 'YELLOW' ? '🟡' : triage.level === 'GREEN' ? '🟢' : '⬛'}
                                </div>
                            )}
                        </div>
                        {/* Bottom half — patient info */}
                        <div style={{ background: C.card, padding: '16px 20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                                <div>
                                    <div style={{ fontSize: 20, fontWeight: 700, color: C.primary }}>
                                        {patient.name}
                                    </div>
                                    <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                                        Age: <span style={{ color: C.secondary }}>{patient.age}</span>
                                        {patient.emergencyType && (
                                            <span style={{ marginLeft: 12, color: C.orange }}>{patient.emergencyType}</span>
                                        )}
                                    </div>
                                </div>
                                <div style={{
                                    fontSize: 11, fontWeight: 700,
                                    color: C.blue, background: C.blue + '18',
                                    padding: '4px 10px', borderRadius: 20,
                                    letterSpacing: '0.1em', textTransform: 'capitalize',
                                }}>
                                    {patient.status}
                                </div>
                            </div>

                            {/* Status stepper */}
                            <StatusStepper status={patient.status} />

                            {/* Triage reasoning */}
                            {triage?.reasoning && (
                                <div style={{
                                    marginTop: 12, padding: '8px 12px', borderRadius: 8,
                                    background: '#0A0E1A', color: C.secondary,
                                    fontSize: 12, fontFamily: 'monospace',
                                    borderLeft: `3px solid ${triageColor}`,
                                }}>
                                    <span style={{ color: triageColor }}>AI: </span>{triage.reasoning}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ── VITALS GRID (3 cards) ── */}
                    <div style={{
                        fontSize: 10, letterSpacing: '0.16em', color: C.muted,
                        textTransform: 'uppercase', marginBottom: -4,
                    }}>
                        Vital Signs
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                        <VitalCard
                            label="Blood Press."
                            value={patient.bloodPressure}
                            unit=""
                            color={C.red}
                            sparkValues={bpValues}
                        />
                        <VitalCard
                            label="Pulse"
                            value={patient.pulse}
                            unit="bpm"
                            color={C.green}
                            sparkValues={pulseValues}
                        />
                        <VitalCard
                            label="Temp"
                            value={patient.temperature}
                            unit="°C"
                            color={C.yellow}
                            sparkValues={tempValues}
                        />
                    </div>

                    {/* ── VITALS FORM ── */}
                    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px' }}>
                        <div style={{ fontSize: 10, letterSpacing: '0.16em', color: C.muted, textTransform: 'uppercase', marginBottom: 12 }}>
                            Update Vital Signs
                        </div>
                        <VitalsForm patient={patient} user={user} onVitalsSubmitted={handleVitalsSubmitted} />
                    </div>

                    {/* ── RECOMMENDED ACTIONS ── */}
                    {triage?.recommendedActions?.length > 0 && (
                        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px' }}>
                            <div style={{ fontSize: 10, letterSpacing: '0.16em', color: C.muted, textTransform: 'uppercase', marginBottom: 10 }}>
                                Recommended Actions
                            </div>
                            <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {triage.recommendedActions.map((action, i) => (
                                    <li key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                        <span style={{
                                            width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                                            background: C.blue + '22', color: C.blue,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontSize: 11, fontWeight: 700, fontFamily: 'monospace', marginTop: 1,
                                        }}>
                                            {i + 1}
                                        </span>
                                        <span style={{ fontSize: 13, color: C.secondary, lineHeight: 1.4 }}>{action}</span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    )}

                    {/* ── HOSPITAL RECOMMENDATIONS ── */}
                    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px' }}>
                        <div style={{ fontSize: 10, letterSpacing: '0.16em', color: C.muted, textTransform: 'uppercase', marginBottom: 10 }}>
                            Hospital Recommendations
                        </div>
                        {hospitalsLoading ? (
                            <div style={{ textAlign: 'center', color: C.muted, fontSize: 12, padding: 16 }}>Scanning…</div>
                        ) : scoredHospitals.length === 0 ? (
                            <div style={{ textAlign: 'center', color: C.muted, fontSize: 12, padding: 16 }}>No hospitals found</div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {scoredHospitals.map((h, i) => (
                                    <HospitalCard key={h._id} hospital={h} rank={i} patientLat={null} patientLng={null} />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* ── VITALS LOG ── */}
                    {vitalsHistory.length > 0 && (
                        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px', marginBottom: 24 }}>
                            <div style={{ fontSize: 10, letterSpacing: '0.16em', color: C.muted, textTransform: 'uppercase', marginBottom: 10 }}>
                                Vitals Log
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', maxHeight: 200, overflowY: 'auto' }}>
                                {vitalsHistory.slice(0, 10).map((v, i) => (
                                    <div key={v._id || i} style={{
                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                        padding: '8px 0',
                                        borderBottom: i < 9 ? `1px solid ${C.border}` : 'none',
                                        fontSize: 12,
                                    }}>
                                        <span style={{ color: C.muted, fontFamily: 'monospace' }}>
                                            {new Date(v.recordedAt).toLocaleTimeString()}
                                        </span>
                                        <div style={{ display: 'flex', gap: 12 }}>
                                            <span style={{ color: C.secondary, fontFamily: 'monospace' }}>{v.bloodPressure ?? '—'}</span>
                                            <span style={{ color: C.green, fontFamily: 'monospace' }}>{v.pulse ?? '—'} bpm</span>
                                            <span style={{ color: C.yellow, fontFamily: 'monospace' }}>{v.temperature ?? '—'}°C</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                /* No patient standby */
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 60px)', gap: 16 }}>
                    <div style={{ fontSize: 64, fontWeight: 900, color: C.primary, opacity: 0.06, letterSpacing: '-0.04em', fontFamily: "'Barlow Condensed', monospace" }}>
                        STANDBY
                    </div>
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: '10px 20px', borderRadius: 100,
                        background: C.card, border: `1px solid ${C.border}`,
                        fontSize: 13, color: C.muted,
                    }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: connected ? C.green : C.muted, display: 'inline-block' }} />
                        {connected ? 'Connected — awaiting patient assignment' : 'Disconnected from dispatch'}
                    </div>
                </div>
            )}

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;900&family=DM+Mono:wght@400;500&display=swap');
                input[type=number]::-webkit-inner-spin-button,
                input[type=number]::-webkit-outer-spin-button { opacity: 0.4; }
            `}</style>
        </div>
    );
};

export default ParamedicDashboard;
