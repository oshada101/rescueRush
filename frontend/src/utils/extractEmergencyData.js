/**
 * extractEmergencyData — pure function, no async, no side effects.
 * Parses a voice transcript and extracts structured emergency data.
 *
 * Output shape matches CONTRACTS.md § Voice Extraction Output:
 * {
 *   location: { raw: String, lat: null, lng: null, displayName: null } | null,
 *   emergencyType: String | null,
 *   patientCount: Number | null,
 *   patientDetails: String | null
 * }
 *
 * Note: lat/lng/displayName are always null here — geocoding is async,
 * done by the VoiceTranscript component after extraction.
 * Future: add vosk-browser for offline/Firefox support.
 */

const EMERGENCY_TYPE_MAP = [
  { keywords: ["heart attack"], type: "Heart Attack" },
  { keywords: ["stroke"], type: "Stroke" },
  { keywords: ["not breathing", "unconscious"], type: "Unconsciousness" },
  { keywords: ["bleeding"], type: "Severe Bleeding" },
  { keywords: ["trauma", "accident", "crash"], type: "Trauma" },
  { keywords: ["choking"], type: "Choking" },
  { keywords: ["seizure"], type: "Seizures" },
  { keywords: ["heat"], type: "Heat Stroke" },
  { keywords: ["allergic", "anaphylaxis"], type: "Severe Allergic Reaction (Anaphylaxis)" },
  { keywords: ["breathing", "respiratory"], type: "Respiratory Distress" },
];

const DETAIL_KEYWORDS = [
  "not breathing",
  "bleeding",
  "unconscious",
  "unresponsive",
  "choking",
  "seizure",
  "chest pain",
  "no pulse",
  "severe",
  "trauma",
];

const ADDRESS_PATTERNS = [
  // "45 Oak Street" / "12 Main Road"
  /\b\d+\s+\w+(?:\s+\w+)?\s+(?:street|st|road|rd|avenue|ave|lane|ln|boulevard|blvd|drive|dr|court|ct|place|pl)\b/gi,
  // "near the hospital" / "near the park"
  /near\s+the\s+\w+(?:\s+\w+)?/gi,
  // "at Main junction" / "at Oak junction"
  /at\s+\w+(?:\s+\w+)?\s+junction/gi,
  // "at [some place]" — generic fallback, lower priority
  /at\s+\d+\s+\w+/gi,
];

/**
 * @param {string} transcript
 * @returns {{ location: object|null, emergencyType: string|null, patientCount: number|null, patientDetails: string|null }}
 */
export function extractEmergencyData(transcript) {
  if (!transcript || typeof transcript !== "string") {
    return {
      location: null,
      emergencyType: null,
      patientCount: null,
      patientDetails: null,
    };
  }

  const lower = transcript.toLowerCase();

  // --- Location ---
  let locationRaw = null;
  for (const pattern of ADDRESS_PATTERNS) {
    pattern.lastIndex = 0; // reset regex state
    const match = pattern.exec(transcript);
    if (match) {
      locationRaw = match[0].trim();
      break;
    }
  }

  // --- Emergency type ---
  let emergencyType = null;
  for (const entry of EMERGENCY_TYPE_MAP) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      emergencyType = entry.type;
      break;
    }
  }

  // --- Patient count ---
  let patientCount = null;
  const countMatch = /(\d+)\s*(?:people|persons?|patients?|victims?|casualties)/i.exec(transcript);
  if (countMatch) {
    patientCount = parseInt(countMatch[1], 10);
  }

  // --- Patient details ---
  // Split into sentences, keep those containing a detail keyword
  const sentences = transcript.split(/[.!?,]+/).map((s) => s.trim()).filter(Boolean);
  const detailSentences = sentences.filter((sentence) =>
    DETAIL_KEYWORDS.some((kw) => sentence.toLowerCase().includes(kw))
  );
  const patientDetails = detailSentences.length > 0 ? detailSentences.join(". ") : null;

  return {
    location: locationRaw
      ? { raw: locationRaw, lat: null, lng: null, displayName: null }
      : null,
    emergencyType,
    patientCount,
    patientDetails,
  };
}
