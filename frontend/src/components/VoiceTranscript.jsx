import { useState, useRef, useCallback } from "react";
import { extractEmergencyData } from "../utils/extractEmergencyData";

/**
 * VoiceTranscript — real-time speech-to-text with emergency data extraction.
 *
 * Props:
 *   onExtraction(result)      — called with fully resolved ExtractionResult
 *   onTranscriptUpdate(text)  — called on every transcript change (optional)
 */

const SpeechRecognition =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

export default function VoiceTranscript({ onExtraction, onTranscriptUpdate }) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [extraction, setExtraction] = useState(null);
  const [geocodeStatus, setGeocodeStatus] = useState(null);
  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);
  const fullTranscriptRef = useRef("");
  const isListeningRef = useRef(false);

  const runExtraction = useCallback((text) => {
    const result = extractEmergencyData(text);
    setExtraction(result);
    if (onTranscriptUpdate) onTranscriptUpdate(text);
  }, [onTranscriptUpdate]);

  const startListening = useCallback(() => {
    if (!SpeechRecognition) {
      setError("Speech recognition not supported. Use Chrome or Edge.");
      return;
    }

    setError(null);
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let interimText = "";
      let newFinal = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          newFinal += result[0].transcript + " ";
        } else {
          interimText += result[0].transcript;
        }
      }

      if (newFinal) fullTranscriptRef.current += newFinal;

      const displayText = fullTranscriptRef.current + interimText;
      setTranscript(displayText);
      runExtraction(displayText);
    };

    recognition.onerror = (event) => {
      if (event.error === "no-speech") return;
      setError(`Speech error: ${event.error}`);
      setIsListening(false);
    };

    recognition.onend = () => {
      if (recognitionRef.current && isListeningRef.current) {
        try { recognition.start(); } catch { /* already started */ }
      }
    };

    recognitionRef.current = recognition;
    isListeningRef.current = true;

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setError("Failed to start — check microphone permissions.");
    }
  }, [runExtraction]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const handleClear = () => {
    stopListening();
    fullTranscriptRef.current = "";
    setTranscript("");
    setExtraction(null);
    setGeocodeStatus(null);
    setError(null);
    if (onTranscriptUpdate) onTranscriptUpdate("");
  };

  const handleAcceptAll = async () => {
    if (!extraction) return;

    let finalResult = { ...extraction };

    if (extraction.location?.raw) {
      setGeocodeStatus("loading");
      try {
        const res = await fetch(
          `/api/geocode?q=${encodeURIComponent(extraction.location.raw)}`
        );
        if (!res.ok) throw new Error(`Geocode API returned ${res.status}`);
        const data = await res.json();
        finalResult = {
          ...finalResult,
          location: {
            ...finalResult.location,
            lat: data.lat,
            lng: data.lng,
            displayName: data.displayName,
          },
        };
        setGeocodeStatus("ok");
      } catch (err) {
        console.error("Geocode failed:", err);
        setGeocodeStatus("error");
      }
    }

    onExtraction(finalResult);
  };

  if (!SpeechRecognition) {
    return (
      <div
        className="w-full p-3 mb-3"
        style={{
          backgroundColor: "#111827",
          border: "1px solid #374151",
          borderRadius: "4px",
        }}
      >
        <p className="text-xs font-mono" style={{ color: "#FF8C00" }}>
          ⚠ Speech recognition not supported. Use Chrome or Edge.
        </p>
      </div>
    );
  }

  return (
    <div
      className="w-full mb-3"
      style={{
        backgroundColor: "#111827",
        border: "1px solid #1F2937",
        borderRadius: "4px",
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-3 py-2"
        style={{ borderBottom: "1px solid #1F2937" }}
      >
        <div className="flex items-center gap-2">
          {/* Listening indicator dot — green when active */}
          <span
            className={isListening ? "animate-pulse" : ""}
            style={{
              display: "inline-block",
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              backgroundColor: isListening ? "#00C853" : "#374151",
              boxShadow: isListening ? "0 0 6px #00C853" : "none",
              transition: "all 0.3s ease",
            }}
          />
          <span
            className="text-xs font-bold uppercase tracking-widest"
            style={{ color: "#4B5563", letterSpacing: "0.15em" }}
          >
            Voice Transcription
          </span>
        </div>

        <div className="flex gap-1.5">
          {!isListening ? (
            <button
              onClick={startListening}
              className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 transition-colors"
              style={{
                backgroundColor: "rgba(59,130,246,0.15)",
                color: "#3B82F6",
                border: "1px solid rgba(59,130,246,0.3)",
                borderRadius: "4px",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(59,130,246,0.25)")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(59,130,246,0.15)")}
            >
              <MicIcon /> Start
            </button>
          ) : (
            <button
              onClick={stopListening}
              className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 transition-colors"
              style={{
                backgroundColor: "rgba(255,59,59,0.15)",
                color: "#FF3B3B",
                border: "1px solid rgba(255,59,59,0.3)",
                borderRadius: "4px",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(255,59,59,0.25)")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(255,59,59,0.15)")}
            >
              <StopIcon /> Stop
            </button>
          )}
          <button
            onClick={handleClear}
            className="text-xs px-2.5 py-1 transition-colors"
            style={{
              color: "#4B5563",
              border: "1px solid #1F2937",
              borderRadius: "4px",
              backgroundColor: "transparent",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "#9CA3AF";
              e.currentTarget.style.backgroundColor = "#1F2937";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "#4B5563";
              e.currentTarget.style.backgroundColor = "transparent";
            }}
          >
            Clear
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          className="mx-3 mt-2 px-3 py-2 text-xs font-mono"
          style={{
            backgroundColor: "rgba(255,59,59,0.08)",
            border: "1px solid rgba(255,59,59,0.25)",
            borderRadius: "4px",
            color: "#FF3B3B",
          }}
        >
          {error}
        </div>
      )}

      {/* Live transcript — monospace, dark */}
      <div
        className="mx-3 mt-2 px-3 py-2 text-xs leading-relaxed font-mono min-h-[56px]"
        style={{
          backgroundColor: "#0A0E1A",
          border: "1px solid #1F2937",
          borderRadius: "4px",
          color: isListening ? "#F9FAFB" : "#6B7280",
          letterSpacing: "0.01em",
        }}
      >
        {transcript || (
          <span style={{ color: "#374151", fontStyle: "italic" }}>
            {isListening
              ? "Listening — start speaking…"
              : 'Press "Start" and speak.'}
          </span>
        )}
      </div>

      {/* Extracted chips */}
      {extraction &&
        (extraction.location ||
          extraction.emergencyType ||
          extraction.patientCount != null ||
          extraction.patientDetails) && (
          <div className="px-3 py-2">
            <p
              className="text-xs font-bold uppercase tracking-widest mb-1.5"
              style={{ color: "#4B5563", fontSize: "10px", letterSpacing: "0.15em" }}
            >
              Extracted
            </p>
            <div className="flex flex-wrap gap-1.5">
              {extraction.location?.raw && (
                <DarkChip icon="📍" label={extraction.location.raw} accent="#3B82F6" />
              )}
              {extraction.emergencyType && (
                <DarkChip icon="🚨" label={extraction.emergencyType} accent="#FF3B3B" />
              )}
              {extraction.patientCount != null && (
                <DarkChip
                  icon="👤"
                  label={`${extraction.patientCount} patient${extraction.patientCount !== 1 ? "s" : ""}`}
                  accent="#00C853"
                />
              )}
              {extraction.patientDetails && (
                <DarkChip
                  icon="📋"
                  label={extraction.patientDetails.slice(0, 55) + (extraction.patientDetails.length > 55 ? "…" : "")}
                  accent="#FF8C00"
                />
              )}
            </div>
          </div>
        )}

      {/* Accept All */}
      {extraction && (extraction.location || extraction.emergencyType) && (
        <div
          className="flex items-center gap-3 px-3 pb-3"
        >
          <button
            onClick={handleAcceptAll}
            disabled={geocodeStatus === "loading"}
            className="text-xs font-bold px-3 py-1.5 transition-colors disabled:opacity-50"
            style={{
              backgroundColor: "#00C853",
              color: "#0A0E1A",
              borderRadius: "4px",
            }}
            onMouseEnter={(e) => !e.currentTarget.disabled && (e.currentTarget.style.backgroundColor = "#00A844")}
            onMouseLeave={(e) => !e.currentTarget.disabled && (e.currentTarget.style.backgroundColor = "#00C853")}
          >
            {geocodeStatus === "loading" ? "Geocoding…" : "Accept All"}
          </button>
          {geocodeStatus === "ok" && (
            <span className="text-xs font-mono" style={{ color: "#00C853" }}>
              ✓ Location geocoded
            </span>
          )}
          {geocodeStatus === "error" && (
            <span className="text-xs font-mono" style={{ color: "#FF8C00" }}>
              ⚠ Geocode failed — pin manually
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function DarkChip({ icon, label, accent }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono font-medium"
      style={{
        backgroundColor: `${accent}14`,
        color: accent,
        border: `1px solid ${accent}35`,
        borderRadius: "4px",
        maxWidth: "200px",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ fontSize: "11px" }}>{icon}</span>
      <span className="truncate">{label}</span>
    </span>
  );
}

function MicIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 1a4 4 0 0 1 4 4v7a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm-1 18.93V22h2v-2.07A8 8 0 0 0 20 12h-2a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.93z" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
      <rect x="4" y="4" width="16" height="16" rx="2" />
    </svg>
  );
}
