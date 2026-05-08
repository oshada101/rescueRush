/**
 * AIEngine — rule-based dispatch scoring, hospital routing,
 * hotspot prediction, and coverage gap detection.
 */

import mongoose from "mongoose";
import Emergency from "../shared/models/emergencyModel.js";
import Vehicle from "../VehicleManagement/models/vehicleModel.js";
import Hospital from "../shared/models/hospitalModel.js";
import { getETA, haversineFallback } from "../shared/osrm.js";
import { redisClient } from "../shared/redis.js";

// --- Operational bounds for Sri Lanka (adjust per deployment) ---
const BOUNDS = {
    minLat: 5.9,
    maxLat: 9.9,
    minLng: 79.5,
    maxLng: 81.9,
};
const GRID_KM = 5;
const KM_PER_DEG_LAT = 111.32;

// Emergency types that trigger ICU scoring
const ICU_TYPES = ["Heart Attack", "Stroke", "Respiratory Distress"];
// Emergency types that trigger emergency unit bonus
const EMERGENCY_UNIT_TYPES = ["Trauma", "Severe Bleeding"];

/**
 * Score a single vehicle for a given emergency.
 * Pure function — easy to unit-test.
 *
 * @param {object} vehicle - Mongoose vehicle doc (plain obj)
 * @param {number} etaSeconds - Real or estimated seconds to scene
 * @returns {number} score 0–∞ (higher is better)
 */
export function scoreVehicle(vehicle, etaSeconds) {
    // Guard against zero/negative ETA to avoid division issues
    const safEta = Math.max(etaSeconds, 1);

    // inventoryCompleteness: fraction of items meeting minRequired
    const inv = vehicle.inventory || [];
    const inventoryCompleteness =
        inv.length === 0
            ? 1.0
            : inv.filter((item) => item.quantity >= item.minRequired).length / inv.length;

    // idleTimeFactor: prefer vehicles that have been idle longer
    const idleTimeFactor =
        vehicle.lastSeen
            ? Math.min((Date.now() - new Date(vehicle.lastSeen).getTime()) / 3600000, 1.0)
            : 0;

    return 0.6 * (1 / safEta) + 0.25 * inventoryCompleteness + 0.15 * idleTimeFactor;
}

/**
 * Score a single hospital for a given emergency.
 * Pure function.
 *
 * @param {object} hospital - Mongoose hospital doc (plain obj)
 * @param {number} etaSeconds - Real or estimated seconds from scene to hospital
 * @param {string} emergencyType
 * @returns {number} score
 */
export function scoreHospital(hospital, etaSeconds, emergencyType) {
    const safEta = Math.max(etaSeconds, 1);

    const bedRatio =
        hospital.totalBeds > 0 ? hospital.availableBeds / hospital.totalBeds : 0;

    const icuFactor =
        ICU_TYPES.includes(emergencyType) && hospital.totalICU > 0
            ? hospital.availableICU / hospital.totalICU
            : 0;

    const emergencyBonus =
        hospital.Emergency_Unit === true && EMERGENCY_UNIT_TYPES.includes(emergencyType)
            ? 0.3
            : 0;

    return 0.5 * (1 / safEta) + 0.3 * bedRatio + 0.2 * icuFactor + emergencyBonus;
}

/**
 * Get road ETA, falling back to Haversine + 30 km/h estimate on failure.
 */
async function safeGetETA(originCoords, destCoords) {
    try {
        return await getETA(originCoords, destCoords);
    } catch {
        const { distanceMeters } = haversineFallback(originCoords, destCoords);
        return { durationSeconds: distanceMeters / 8.33, distanceMeters };
    }
}

export class AIEngine {
    /**
     * @param {import("socket.io").Namespace} commandNs - /command Socket.IO namespace
     * @param {import("ioredis").Redis} redis - ioredis client for commands
     */
    constructor(commandNs, redis) {
        this.commandNs = commandNs;
        this.redis = redis;
        this._hotspotIntervalId = null;
        this._coverageSnapshot = new Map(); // cell key → had coverage boolean
    }

    /**
     * Compute the best vehicle + hospital pair for an emergency.
     * Publishes result to Redis fleet:events as type "dispatch_recommendation".
     *
     * @param {string} emergencyId
     * @returns {Promise<object>} RecommendationPayload (see CONTRACTS.md § AI Recommendation Payload)
     */
    async computeRecommendations(emergencyId) {
        const emergency = await Emergency.findById(emergencyId).lean();
        if (!emergency) {
            throw new Error(`AIEngine: emergency ${emergencyId} not found`);
        }

        const [lng, lat] = emergency.location.coordinates;

        // --- Score vehicles ---
        const vehicles = await Vehicle.find({ status: "active" })
            .select("_id vin location inventory lastSeen")
            .lean();

        if (!vehicles.length) {
            console.warn("[AIEngine] No active vehicles to score");
            return null;
        }

        let bestVehicle = null;
        let bestVehicleScore = -Infinity;
        let bestVehicleEta = null;

        await Promise.all(
            vehicles.map(async (v) => {
                const vCoords = v.location.coordinates; // [lng, lat]
                const { durationSeconds, distanceMeters } = await safeGetETA(vCoords, [lng, lat]);
                const etaSeconds =
                    durationSeconds != null ? durationSeconds : distanceMeters / 8.33;

                const score = scoreVehicle(v, etaSeconds);

                if (score > bestVehicleScore) {
                    bestVehicleScore = score;
                    bestVehicle = v;
                    bestVehicleEta = etaSeconds;
                }
            })
        );

        // --- Score hospitals ---
        const hospitals = await Hospital.find({ availableBeds: { $gt: 0 } }).lean();

        let bestHospital = null;
        let bestHospitalScore = -Infinity;
        let bestHospitalEta = null;

        await Promise.all(
            hospitals.map(async (h) => {
                const hCoords = [h.location.long, h.location.lat]; // [lng, lat]
                const { durationSeconds, distanceMeters } = await safeGetETA([lng, lat], hCoords);
                const etaSeconds =
                    durationSeconds != null ? durationSeconds : distanceMeters / 8.33;

                const score = scoreHospital(h, etaSeconds, emergency.emergencyType);

                if (score > bestHospitalScore) {
                    bestHospitalScore = score;
                    bestHospital = h;
                    bestHospitalEta = etaSeconds;
                }
            })
        );

        // --- Build payload ---
        const payload = {
            type: "dispatch_recommendation",
            emergencyId: emergencyId.toString(),
            recommendedVehicleId: bestVehicle ? bestVehicle._id.toString() : null,
            vehicleEtaSeconds: bestVehicleEta ? Math.round(bestVehicleEta) : null,
            vehicleScore: bestVehicle ? parseFloat(bestVehicleScore.toFixed(4)) : null,
            vehicleReasoning: bestVehicle
                ? `Best score (${bestVehicleScore.toFixed(3)}), ETA ~${Math.round((bestVehicleEta || 0) / 60)} min`
                : "No vehicles available",
            recommendedHospitalId: bestHospital ? bestHospital._id.toString() : null,
            hospitalEtaSeconds: bestHospitalEta ? Math.round(bestHospitalEta) : null,
            hospitalScore: bestHospital ? parseFloat(bestHospitalScore.toFixed(4)) : null,
            hospitalReasoning: bestHospital
                ? `Best score (${bestHospitalScore.toFixed(3)}), ETA ~${Math.round((bestHospitalEta || 0) / 60)} min`
                : "No available hospitals",
            confidence: bestVehicle && bestHospital ? 0.8 : 0.3,
        };

        // Publish to Redis so the command socket subscriber can forward it
        this.redis
            .publish("fleet:events", JSON.stringify(payload))
            .catch((err) =>
                console.error("[AIEngine] publish recommendation error:", err.message)
            );

        return payload;
    }

    /**
     * Check for coverage gaps after a vehicle status change.
     * Divides operational bounds into 5km grid cells, counts active vehicles per cell,
     * and publishes a coverage_gap event when a previously covered cell becomes empty.
     *
     * @param {string} changedVehicleId
     */
    async checkCoverageGaps(changedVehicleId) {
        try {
            // Fetch all active vehicle locations from Redis
            const keys = await this.redis.keys("vehicle:location:*");

            // Build a map of cell → list of vehicleIds
            const cellVehicles = new Map(); // cellKey → [vehicleId, ...]
            const vehicleCoords = new Map(); // vehicleId → {lat, lng}

            await Promise.all(
                keys.map(async (key) => {
                    const data = await this.redis.hgetall(key);
                    if (!data || !data.lat || !data.lng) return;

                    const vehicleId = key.replace("vehicle:location:", "");
                    const lat = parseFloat(data.lat);
                    const lng = parseFloat(data.lng);

                    // Check if vehicle is still active
                    const vehicle = await Vehicle.findById(vehicleId)
                        .select("status")
                        .lean();
                    if (!vehicle || vehicle.status !== "active") return;

                    vehicleCoords.set(vehicleId, { lat, lng });

                    const cellKey = this._cellKey(lat, lng);
                    if (!cellVehicles.has(cellKey)) {
                        cellVehicles.set(cellKey, []);
                    }
                    cellVehicles.get(cellKey).push(vehicleId);
                })
            );

            // Check all cells that previously had coverage
            for (const [cellKey, hadCoverage] of this._coverageSnapshot.entries()) {
                if (hadCoverage && !cellVehicles.has(cellKey)) {
                    // This cell lost coverage — find nearest idle vehicle and publish gap
                    const [centerLat, centerLng] = cellKey.split(":").map(Number);

                    let suggestedVehicleId = null;
                    let minDist = Infinity;

                    for (const [vId, coords] of vehicleCoords.entries()) {
                        const dist = Math.hypot(coords.lat - centerLat, coords.lng - centerLng);
                        if (dist < minDist) {
                            minDist = dist;
                            suggestedVehicleId = vId;
                        }
                    }

                    const radiusKm = GRID_KM / 2;
                    this.redis
                        .publish(
                            "fleet:events",
                            JSON.stringify({
                                type: "coverage_gap",
                                zone: { centerLat, centerLng, radiusKm },
                                suggestedVehicleId,
                            })
                        )
                        .catch((err) =>
                            console.error("[AIEngine] publish coverage_gap error:", err.message)
                        );
                }
            }

            // Update snapshot with current state
            for (const [cellKey, vehicles] of cellVehicles.entries()) {
                this._coverageSnapshot.set(cellKey, vehicles.length > 0);
            }

            // Mark cells that are now empty but existed in snapshot
            for (const cellKey of this._coverageSnapshot.keys()) {
                if (!cellVehicles.has(cellKey)) {
                    this._coverageSnapshot.set(cellKey, false);
                }
            }
        } catch (err) {
            console.error("[AIEngine] checkCoverageGaps error:", err.message);
        }
    }

    /**
     * Recalculate hotspots from Emergency collection and store in MongoDB.
     * Groups by 0.02-degree grid cells and current hour, finds 75th-percentile
     * cells, and upserts a GeoJSON FeatureCollection into hotspotcaches.
     */
    async updateHotspots() {
        try {
            const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
            const currentHour = new Date().getUTCHours();

            const db = mongoose.connection.db;

            const results = await db
                .collection("emergencies")
                .aggregate([
                    { $match: { createdAt: { $gte: ninetyDaysAgo } } },
                    {
                        $project: {
                            gridLat: {
                                $divide: [
                                    { $trunc: { $multiply: [{ $arrayElemAt: ["$location.coordinates", 1] }, 50] } },
                                    50,
                                ],
                            },
                            gridLng: {
                                $divide: [
                                    { $trunc: { $multiply: [{ $arrayElemAt: ["$location.coordinates", 0] }, 50] } },
                                    50,
                                ],
                            },
                            hour: { $hour: "$createdAt" },
                        },
                    },
                    {
                        $group: {
                            _id: { gridLat: "$gridLat", gridLng: "$gridLng", hour: "$hour" },
                            count: { $sum: 1 },
                        },
                    },
                    { $match: { "_id.hour": currentHour } },
                    { $sort: { count: 1 } },
                ])
                .toArray();

            if (!results.length) {
                console.log("[AIEngine] No hotspot data for current hour");
                return;
            }

            // Find 75th percentile count
            const counts = results.map((r) => r.count);
            const p75Idx = Math.floor(counts.length * 0.75);
            const p75 = counts[p75Idx];

            // Build GeoJSON features for cells above 75th percentile
            const features = results
                .filter((r) => r.count >= p75)
                .map((r) => ({
                    type: "Feature",
                    geometry: {
                        type: "Point",
                        coordinates: [r._id.gridLng, r._id.gridLat],
                    },
                    properties: {
                        count: r.count,
                        hour: r._id.hour,
                    },
                }));

            // Upsert into hotspotcaches collection
            await db.collection("hotspotcaches").findOneAndReplace(
                { _id: "current" },
                { _id: "current", features, updatedAt: new Date() },
                { upsert: true }
            );

            console.log(`[AIEngine] Hotspots updated: ${features.length} hotspot cells`);
        } catch (err) {
            console.error("[AIEngine] updateHotspots error:", err.message);
        }
    }

    /**
     * Start the hourly hotspot recalculation scheduler.
     * Runs once immediately, then every hour.
     */
    startHotspotScheduler() {
        if (this._hotspotIntervalId) return; // already started

        // Run immediately, then every hour
        this.updateHotspots();
        this._hotspotIntervalId = setInterval(() => {
            this.updateHotspots();
        }, 60 * 60 * 1000);

        console.log("[AIEngine] Hotspot scheduler started (hourly)");
    }

    /**
     * Convert lat/lng to a grid cell key string.
     * Each cell is approximately GRID_KM wide.
     */
    _cellKey(lat, lng) {
        const latStep = GRID_KM / KM_PER_DEG_LAT;
        const lngStep = GRID_KM / (KM_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180));

        const cellLat = Math.floor(lat / latStep) * latStep + latStep / 2;
        const cellLng = Math.floor(lng / lngStep) * lngStep + lngStep / 2;

        return `${cellLat.toFixed(4)}:${cellLng.toFixed(4)}`;
    }
}

export default AIEngine;
