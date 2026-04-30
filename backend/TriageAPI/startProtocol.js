/**
 * START Triage Protocol — pure logic, no DB, no HTTP.
 * Importable by any internal module.
 */

// Emergency type enum (mirrors emergencyModel)
export const EMERGENCY_TYPES = [
  "Heart Attack",
  "Stroke",
  "Severe Allergic Reaction (Anaphylaxis)",
  "Choking",
  "Unconsciousness",
  "Severe Bleeding",
  "Respiratory Distress",
  "Trauma",
  "Heat Stroke",
  "Seizures"
];

// Recommended actions per triage level, with optional per-type overrides
const BASE_ACTIONS = {
  BLACK: [
    "Do not resuscitate — resources needed elsewhere",
    "Provide comfort measures only",
    "Document time of assessment"
  ],
  RED: [
    "Immediate life-saving intervention required",
    "Ensure open airway",
    "Control severe bleeding",
    "Treat for shock — elevate legs if no spinal injury",
    "Transport immediately to nearest trauma center"
  ],
  YELLOW: [
    "Delayed treatment — monitor closely",
    "Reassess every 5 minutes",
    "Apply wound dressings as needed",
    "Keep patient calm and still"
  ],
  GREEN: [
    "Minor injuries — walking wounded",
    "Self-transport or low-priority ambulance",
    "Basic first aid as needed",
    "Reassess if condition changes"
  ]
};

const TYPE_EXTRA_ACTIONS = {
  "Heart Attack": {
    RED: ["Administer aspirin if not contraindicated", "Prepare defibrillator"],
    YELLOW: ["Monitor for rhythm changes", "Administer aspirin if not contraindicated"]
  },
  "Stroke": {
    RED: ["Note time of symptom onset", "Do not give food or water"],
    YELLOW: ["Note time of symptom onset", "Keep head elevated 30 degrees"]
  },
  "Severe Allergic Reaction (Anaphylaxis)": {
    RED: ["Administer epinephrine auto-injector immediately", "Prepare for airway management"],
    YELLOW: ["Monitor for anaphylaxis progression", "Have epinephrine ready"]
  },
  "Choking": {
    RED: ["Perform back blows and abdominal thrusts", "Prepare for surgical airway if obstruction unrelieved"],
    YELLOW: ["Encourage coughing", "Monitor airway closely"]
  },
  "Severe Bleeding": {
    RED: ["Apply direct pressure or tourniquet", "Pack wound if tourniquet not applicable"],
    YELLOW: ["Apply pressure dressing", "Elevate limb if possible"]
  },
  "Respiratory Distress": {
    RED: ["Administer supplemental oxygen", "Prepare for assisted ventilation"],
    YELLOW: ["Position patient upright", "Administer supplemental oxygen"]
  },
  "Trauma": {
    RED: ["Immobilize spine if mechanism warrants", "Control hemorrhage", "Establish IV access en route"],
    YELLOW: ["Immobilize suspected fractures", "Monitor for internal bleeding signs"]
  },
  "Heat Stroke": {
    RED: ["Aggressive cooling — ice packs to neck, armpits, groin", "IV fluids if available"],
    YELLOW: ["Move to cool environment", "Apply cool wet cloths"]
  },
  "Seizures": {
    RED: ["Protect airway — recovery position post-ictal", "Do not restrain patient during seizure"],
    YELLOW: ["Protect from injury during seizure", "Time the seizure duration"]
  }
};

/**
 * Compute a numeric score 0–100 from the triage level and vitals.
 * Higher score = more critical.
 */
function computeScore(level, breathingRate, pulse, consciousness) {
  const baseScores = { BLACK: 100, RED: 75, YELLOW: 45, GREEN: 15 };
  let score = baseScores[level];

  // Small adjustments for severity within a level
  if (level === "RED") {
    if (breathingRate > 40) score = Math.min(score + 10, 99);
    if (pulse === 0) score = Math.min(score + 10, 99);
    if (consciousness === "unresponsive") score = Math.min(score + 5, 99);
  } else if (level === "YELLOW") {
    if (consciousness === "pain") score = Math.min(score + 10, 74);
    if (breathingRate > 25) score = Math.min(score + 5, 74);
  }

  return score;
}

/**
 * Build human-readable reasoning string.
 */
function buildReasoning(level, breathingRate, pulse, consciousness) {
  const parts = [];

  if (breathingRate === 0 && pulse === 0) {
    parts.push("No breathing and no pulse detected");
  } else {
    if (breathingRate > 30) parts.push(`Breathing rate critically elevated (${breathingRate} breaths/min)`);
    else if (breathingRate === 0) parts.push("Breathing absent");
    else parts.push(`Breathing rate ${breathingRate} breaths/min`);

    if (pulse === 0) parts.push("Pulse absent");
    else parts.push(`Pulse present`);
  }

  const consciousnessLabels = {
    alert: "Alert and oriented",
    verbal: "Responds to verbal stimuli",
    pain: "Responds to pain only",
    unresponsive: "Unresponsive"
  };
  parts.push(consciousnessLabels[consciousness] || `Consciousness: ${consciousness}`);

  const levelLabels = {
    BLACK: "Expectant — no survivable intervention possible",
    RED: "Immediate — life-threatening condition requiring instant care",
    YELLOW: "Delayed — serious but stable for short period",
    GREEN: "Minor — can wait for treatment"
  };
  parts.push(levelLabels[level]);

  return parts.join(". ") + ".";
}

/**
 * Compute START triage score.
 * @param {{ breathingRate: number, pulse: number, consciousness: string, emergencyType: string }} params
 * @returns {{ level: string, score: number, reasoning: string, recommendedActions: string[] }}
 */
export function computeTriageScore({ breathingRate, pulse, consciousness, emergencyType }) {
  // Validate inputs
  if (typeof breathingRate !== "number" || typeof pulse !== "number") {
    throw new Error("breathingRate and pulse must be numbers");
  }
  const validConsciousness = ["alert", "verbal", "pain", "unresponsive"];
  if (!validConsciousness.includes(consciousness)) {
    throw new Error(`consciousness must be one of: ${validConsciousness.join(", ")}`);
  }

  let level;

  // START Protocol — order matters, check BLACK first
  if (breathingRate === 0 && pulse === 0) {
    level = "BLACK";
  } else if (breathingRate > 30 || pulse === 0) {
    level = "RED";
  } else if (consciousness === "pain" || consciousness === "unresponsive") {
    level = "RED";
  } else if (consciousness === "verbal") {
    level = "YELLOW";
  } else {
    // consciousness === "alert" AND breathingRate 10-30 AND pulse > 0
    level = "GREEN";
  }

  const score = computeScore(level, breathingRate, pulse, consciousness);
  const reasoning = buildReasoning(level, breathingRate, pulse, consciousness);

  // Build recommended actions
  const baseActions = [...BASE_ACTIONS[level]];
  const typeExtras = TYPE_EXTRA_ACTIONS[emergencyType]?.[level] || [];
  const recommendedActions = [...new Set([...typeExtras, ...baseActions])];

  return { level, score, reasoning, recommendedActions };
}
