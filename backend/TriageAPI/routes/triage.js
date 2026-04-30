import { Router } from "express";
import requireAuth from "../../shared/middleware/requireAuth.js";
import requireApiKey from "../middleware/requireApiKey.js";
import { computeTriageScore, EMERGENCY_TYPES } from "../startProtocol.js";
import Hospital from "../../shared/models/hospitalModel.js";
import { getETA, haversineFallback } from "../../shared/osrm.js";

const router = Router();

/**
 * Dual-auth middleware: allow either valid API key OR valid JWT.
 * Tries API key first; if no X-API-Key header, falls through to JWT.
 */
const dualAuth = (req, res, next) => {
  if (req.headers["x-api-key"]) {
    return requireApiKey(req, res, next);
  }
  return requireAuth(req, res, next);
};

/**
 * GET /api/triage/emergency-types
 * No auth required — public reference endpoint.
 */
router.get("/emergency-types", (req, res) => {
  res.json({ emergencyTypes: EMERGENCY_TYPES });
});

/**
 * POST /api/triage/score
 * Body: { breathingRate, pulse, consciousness, emergencyType }
 * Response: { level, score, reasoning, recommendedActions }
 */
router.post("/score", dualAuth, (req, res) => {
  const { breathingRate, pulse, consciousness, emergencyType } = req.body;

  // Validate required fields
  if (breathingRate === undefined || pulse === undefined || !consciousness || !emergencyType) {
    return res.status(400).json({
      error: "Missing required fields: breathingRate, pulse, consciousness, emergencyType"
    });
  }

  if (typeof breathingRate !== "number" || typeof pulse !== "number") {
    return res.status(400).json({ error: "breathingRate and pulse must be numbers" });
  }

  const validConsciousness = ["alert", "verbal", "pain", "unresponsive"];
  if (!validConsciousness.includes(consciousness)) {
    return res.status(400).json({
      error: `consciousness must be one of: ${validConsciousness.join(", ")}`
    });
  }

  try {
    const result = computeTriageScore({ breathingRate, pulse, consciousness, emergencyType });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

/**
 * POST /api/triage/recommend-hospital
 * Body: { patientLat, patientLng, emergencyType, triageLevel }
 * Response: [{ hospitalId, hospitalName, etaMinutes, availableBeds, availableICU, emergencyUnit, score }]
 */
router.post("/recommend-hospital", dualAuth, async (req, res) => {
  const { patientLat, patientLng, emergencyType, triageLevel } = req.body;

  if (patientLat === undefined || patientLng === undefined || !emergencyType || !triageLevel) {
    return res.status(400).json({
      error: "Missing required fields: patientLat, patientLng, emergencyType, triageLevel"
    });
  }

  if (typeof patientLat !== "number" || typeof patientLng !== "number") {
    return res.status(400).json({ error: "patientLat and patientLng must be numbers" });
  }

  const validLevels = ["RED", "YELLOW", "GREEN", "BLACK"];
  if (!validLevels.includes(triageLevel)) {
    return res.status(400).json({ error: `triageLevel must be one of: ${validLevels.join(", ")}` });
  }

  try {
    // Fetch all hospitals — for RED triage prefer Emergency_Unit hospitals
    let query = {};
    if (triageLevel === "RED") {
      query.Emergency_Unit = true;
    }

    let hospitals = await Hospital.find(query).lean();

    // If no emergency-unit hospitals found for RED, fall back to all
    if (hospitals.length === 0) {
      hospitals = await Hospital.find({}).lean();
    }

    if (hospitals.length === 0) {
      return res.json([]);
    }

    const originCoords = [patientLng, patientLat]; // [lng, lat] for OSRM

    // Compute ETA for each hospital
    const results = await Promise.all(
      hospitals.map(async (hospital) => {
        const destCoords = [hospital.location.long, hospital.location.lat];

        let etaResult;
        try {
          etaResult = await getETA(originCoords, destCoords);
        } catch {
          etaResult = haversineFallback(originCoords, destCoords);
        }

        const etaMinutes = etaResult.durationSeconds !== null
          ? Math.round(etaResult.durationSeconds / 60)
          : Math.round((etaResult.distanceMeters / 1000) / 60 * 60); // rough 60 km/h estimate

        // Compute a score (lower is better for ETA, higher beds = better)
        // Normalize: score 0–1, higher = better recommendation
        const bedScore = hospital.availableBeds > 0 ? Math.min(hospital.availableBeds / 20, 1) : 0;
        const icuScore = hospital.availableICU > 0 ? Math.min(hospital.availableICU / 5, 1) : 0;
        const etaScore = etaMinutes > 0 ? Math.max(0, 1 - etaMinutes / 60) : 1;
        const emergencyBonus = hospital.Emergency_Unit ? 0.2 : 0;

        const score = Math.round(
          ((bedScore * 0.3) + (icuScore * 0.2) + (etaScore * 0.4) + emergencyBonus) * 100
        ) / 100;

        return {
          hospitalId: hospital._id.toString(),
          hospitalName: hospital.name,
          etaMinutes,
          availableBeds: hospital.availableBeds,
          availableICU: hospital.availableICU,
          emergencyUnit: hospital.Emergency_Unit,
          score
        };
      })
    );

    // Sort by score descending (best first)
    results.sort((a, b) => b.score - a.score);

    return res.json(results);
  } catch (err) {
    console.error("[triage/recommend-hospital] Error:", err.message);
    return res.status(500).json({ error: "Failed to compute hospital recommendations" });
  }
});

export default router;
