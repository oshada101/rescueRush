import mongoose from "mongoose";
import fetch from "node-fetch";
import PDFDocument from "pdfkit";

import Emergency from "../../shared/models/emergencyModel.js";
import Vehicle from "../../VehicleManagement/models/vehicleModel.js";
import Hospital from "../../shared/models/hospitalModel.js";
import GpsHistory from "../../shared/models/gpsHistoryModel.js";
import Patient from "../../shared/models/patientModel.js";
import User from "../../shared/models/userModel.js";

// GET /api/command/overview
export const getOverview = async (req, res) => {
    try {
        const [activeVehicles, offlineVehicles, activeEmergencies, hospitals] = await Promise.all([
            Vehicle.countDocuments({ status: { $in: ["active", "working"] } }),
            Vehicle.countDocuments({ status: { $in: ["offline", "broken"] } }),
            Emergency.countDocuments({ status: { $in: ["pending", "dispatching", "assigned", "active"] } }),
            Hospital.find({}, { availableBeds: 1, availableICU: 1, totalBeds: 1, totalICU: 1 })
        ]);

        const hospitalSummary = {
            total: hospitals.length,
            avgAvailableBeds: hospitals.length
                ? Math.round(hospitals.reduce((sum, h) => sum + (h.availableBeds || 0), 0) / hospitals.length)
                : 0,
            avgAvailableICU: hospitals.length
                ? Math.round(hospitals.reduce((sum, h) => sum + (h.availableICU || 0), 0) / hospitals.length)
                : 0,
            totalAvailableBeds: hospitals.reduce((sum, h) => sum + (h.availableBeds || 0), 0),
            totalAvailableICU: hospitals.reduce((sum, h) => sum + (h.availableICU || 0), 0),
        };

        res.json({ activeVehicles, activeEmergencies, offlineVehicles, hospitalSummary });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/command/vehicles
export const getVehicles = async (req, res) => {
    try {
        const vehicles = await Vehicle.find({})
            .populate("driver", "name email firstName")
            .populate("paramedic", "name email firstName")
            .lean();

        const vehiclesWithGaps = vehicles.map((v) => {
            const inventoryGaps = (v.inventory || [])
                .filter((item) => item.quantity < item.minRequired)
                .map((item) => ({
                    itemName: item.itemName,
                    shortfall: item.minRequired - item.quantity,
                }));
            return { ...v, inventoryGaps };
        });

        res.json(vehiclesWithGaps);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/command/emergencies
export const getEmergencies = async (req, res) => {
    try {
        const emergencies = await Emergency.find({})
            .populate("callOp", "name email")
            .populate("patients", "name age status emergencyType details bloodPressure pulse temperature guardianContact")
            .populate("assignedVehicles", "vin status model registrationNumber")
            .lean();

        const result = emergencies.map((e) => {
            const latestTimelineEvent = e.timeline && e.timeline.length > 0
                ? e.timeline[e.timeline.length - 1]
                : null;
            return { ...e, latestTimelineEvent };
        });

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/command/emergencies/:id/timeline
export const getEmergencyTimeline = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid emergency ID" });
    }
    try {
        const emergency = await Emergency.findById(id)
            .populate("timeline.actor", "name role")
            .select("timeline")
            .lean();
        if (!emergency) {
            return res.status(404).json({ error: "Emergency not found" });
        }
        res.json(emergency.timeline);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/command/hospitals
export const getHospitals = async (req, res) => {
    try {
        const hospitals = await Hospital.find({}).lean();
        res.json(hospitals);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/command/gps/heatmap?start&end
export const getGpsHeatmap = async (req, res) => {
    const { start, end } = req.query;
    try {
        const startDate = start ? new Date(start) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const endDate = end ? new Date(end) : new Date();

        const points = await GpsHistory.aggregate([
            { $match: { recordedAt: { $gte: startDate, $lte: endDate } } },
            { $limit: 50000 },
            {
                $project: {
                    _id: 0,
                    lat: { $arrayElemAt: ["$location.coordinates", 1] },
                    lng: { $arrayElemAt: ["$location.coordinates", 0] },
                }
            }
        ]);

        res.json(points.map((p) => [p.lat, p.lng, 1]));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/command/gps/track/:vehicleId?start&end&emergencyId
export const getGpsTrack = async (req, res) => {
    const { vehicleId } = req.params;
    const { start, end, emergencyId } = req.query;

    if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
        return res.status(400).json({ error: "Invalid vehicle ID" });
    }
    if (emergencyId && !mongoose.Types.ObjectId.isValid(emergencyId)) {
        return res.status(400).json({ error: "Invalid emergency ID" });
    }

    try {
        const match = { vehicle: new mongoose.Types.ObjectId(vehicleId) };
        if (emergencyId) match.emergency = new mongoose.Types.ObjectId(emergencyId);
        if (start || end) {
            match.recordedAt = {};
            if (start) match.recordedAt.$gte = new Date(start);
            if (end) match.recordedAt.$lte = new Date(end);
        }

        const records = await GpsHistory.find(match)
            .sort({ recordedAt: 1 })
            .select("location recordedAt")
            .lean();

        const coordinates = records.map((r) => r.location.coordinates); // [lng, lat]
        const timestamps = records.map((r) => r.recordedAt);

        res.json({ type: "LineString", coordinates, timestamps });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/command/analytics/response_times
export const getResponseTimes = async (req, res) => {
    try {
        const emergencies = await Emergency.find({
            status: "done",
            "timeline.event": "patient_picked",
        })
            .select("emergencyType assignedVehicles timeline createdAt")
            .populate("assignedVehicles", "vin")
            .lean();

        function computeStats(arr) {
            if (!arr.length) return { avg: null, p50: null, p90: null, count: 0 };
            const sorted = [...arr].sort((a, b) => a - b);
            return {
                avg: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
                p50: sorted[Math.floor(sorted.length * 0.5)],
                p90: sorted[Math.floor(sorted.length * 0.9)],
                count: arr.length,
            };
        }

        const allTimes = [];
        const byTypeMap = {};
        const byVehicleMap = {};

        for (const e of emergencies) {
            const pickedEvent = e.timeline?.find((t) => t.event === "patient_picked");
            if (!pickedEvent) continue;

            const timeToPickup = Math.round(
                (new Date(pickedEvent.timestamp) - new Date(e.createdAt)) / 1000
            );
            if (timeToPickup < 0) continue;

            allTimes.push(timeToPickup);

            const type = e.emergencyType || "unknown";
            if (!byTypeMap[type]) byTypeMap[type] = [];
            byTypeMap[type].push(timeToPickup);

            for (const v of e.assignedVehicles || []) {
                const key = v._id.toString();
                if (!byVehicleMap[key]) byVehicleMap[key] = { times: [], vin: v.vin };
                byVehicleMap[key].times.push(timeToPickup);
            }
        }

        const byType = {};
        for (const [k, arr] of Object.entries(byTypeMap)) {
            byType[k] = computeStats(arr);
        }

        const byVehicle = {};
        for (const [k, { times, vin }] of Object.entries(byVehicleMap)) {
            byVehicle[k] = { ...computeStats(times), vin };
        }

        res.json({ overall: computeStats(allTimes), byType, byVehicle });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/command/hotspots
export const getHotspots = async (req, res) => {
    try {
        const db = mongoose.connection.db;

        // Serve the pre-computed hotspot cache if available
        const cached = await db.collection("hotspotcaches").findOne({ _id: "current" });
        if (cached && cached.features) {
            return res.json({ type: "FeatureCollection", features: cached.features });
        }

        // Fallback: return all emergency locations as a basic FeatureCollection
        const emergencies = await Emergency.find({})
            .select("location emergencyType status")
            .lean();

        const features = emergencies
            .filter((e) => e.location && e.location.coordinates)
            .map((e) => ({
                type: "Feature",
                geometry: {
                    type: "Point",
                    coordinates: e.location.coordinates, // [lng, lat]
                },
                properties: {
                    emergencyType: e.emergencyType,
                    status: e.status,
                    emergencyId: e._id,
                },
            }));

        res.json({ type: "FeatureCollection", features });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/command/incidents/:id/export  (PDF)
export const exportIncidentPDF = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid emergency ID" });
    }

    try {
        const emergency = await Emergency.findById(id)
            .populate("callOp", "name email")
            .populate("patients", "name age")
            .populate("assignedVehicles", "vin")
            .populate("timeline.actor", "name role")
            .lean();

        if (!emergency) {
            return res.status(404).json({ error: "Emergency not found" });
        }

        const doc = new PDFDocument({ margin: 40 });

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="incident-${id}.pdf"`
        );
        doc.pipe(res);

        // Title
        doc.fontSize(20).font("Helvetica-Bold").text("Incident Report", { align: "center" });
        doc.moveDown(0.5);
        doc.fontSize(12).font("Helvetica").text(`Emergency ID: ${emergency._id}`, { align: "center" });
        doc.moveDown(1);

        // Basic info
        doc.fontSize(14).font("Helvetica-Bold").text("Incident Details");
        doc.moveDown(0.3);
        doc.fontSize(11).font("Helvetica");
        doc.text(`Type: ${emergency.emergencyType}`);
        doc.text(`Status: ${emergency.status}`);
        doc.text(`Caller: ${emergency.caller?.name || "Unknown"} (${emergency.caller?.number || "N/A"})`);
        doc.text(`Call Operator: ${emergency.callOp?.name || "N/A"} (${emergency.callOp?.email || ""})`);
        doc.text(`Coordinates: [${(emergency.location?.coordinates || []).join(", ")}]`);
        doc.text(`Details: ${emergency.details || "None"}`);
        doc.text(`Created: ${emergency.createdAt ? new Date(emergency.createdAt).toISOString() : "N/A"}`);
        doc.moveDown(1);

        // Assigned vehicles
        doc.fontSize(14).font("Helvetica-Bold").text("Assigned Vehicles");
        doc.moveDown(0.3);
        doc.fontSize(11).font("Helvetica");
        if (emergency.assignedVehicles && emergency.assignedVehicles.length > 0) {
            emergency.assignedVehicles.forEach((v) => {
                doc.text(`• VIN: ${v.vin || v._id}`);
            });
        } else {
            doc.text("None");
        }
        doc.moveDown(1);

        // Patients
        doc.fontSize(14).font("Helvetica-Bold").text("Patients");
        doc.moveDown(0.3);
        doc.fontSize(11).font("Helvetica");
        if (emergency.patients && emergency.patients.length > 0) {
            emergency.patients.forEach((p) => {
                doc.text(`• ${p.name || p._id}${p.age ? ` (Age: ${p.age})` : ""}`);
            });
        } else {
            doc.text("None");
        }
        doc.moveDown(1);

        // Timeline table
        doc.fontSize(14).font("Helvetica-Bold").text("Timeline");
        doc.moveDown(0.3);

        const colWidths = [120, 130, 90, 90, 100];
        const headers = ["Event", "Note", "Actor", "Role", "Timestamp"];
        const tableX = doc.x;
        let rowY = doc.y;

        // Header row
        doc.fontSize(10).font("Helvetica-Bold");
        headers.forEach((h, i) => {
            const x = tableX + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
            doc.text(h, x, rowY, { width: colWidths[i], ellipsis: true });
        });
        rowY += 18;
        doc.moveTo(tableX, rowY).lineTo(tableX + colWidths.reduce((a, b) => a + b, 0), rowY).stroke();
        rowY += 4;

        // Data rows
        doc.fontSize(9).font("Helvetica");
        const timeline = emergency.timeline || [];
        for (const entry of timeline) {
            const cells = [
                entry.event || "",
                entry.note || "",
                entry.actor?.name || "",
                entry.actorRole || "",
                entry.timestamp ? new Date(entry.timestamp).toISOString() : "",
            ];
            const cellY = rowY;
            cells.forEach((cell, i) => {
                const x = tableX + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
                doc.text(String(cell), x, cellY, { width: colWidths[i] - 2, ellipsis: true });
            });
            rowY += 16;

            // Page break check
            if (rowY > doc.page.height - 80) {
                doc.addPage();
                rowY = doc.y;
            }
        }

        doc.end();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// POST /api/command/emergency/:id/override
export const overrideDispatch = async (req, res) => {
    const { id } = req.params;
    const { vehicleId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid emergency ID" });
    }
    if (!vehicleId || !mongoose.Types.ObjectId.isValid(vehicleId)) {
        return res.status(400).json({ error: "Valid vehicleId is required" });
    }

    try {
        const emergency = await Emergency.findById(id);
        if (!emergency) {
            return res.status(404).json({ error: "Emergency not found" });
        }

        const vehicle = await Vehicle.findById(vehicleId);
        if (!vehicle) {
            return res.status(404).json({ error: "Vehicle not found" });
        }

        // Add vehicleId to assignedVehicles if not already present
        if (!emergency.assignedVehicles.map(String).includes(vehicleId)) {
            emergency.assignedVehicles.push(vehicleId);
        }

        // Push manual_override timeline event
        emergency.timeline.push({
            event: "manual_override",
            actor: req.user._id,
            actorRole: req.user.role,
            note: `Manually assigned vehicle ${vehicle.vin} via command override`,
            timestamp: new Date(),
        });

        await emergency.save();

        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// PATCH /api/command/hospital/:id/capacity
export const updateHospitalCapacity = async (req, res) => {
    const { id } = req.params;
    const { availableBeds, availableICU } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid hospital ID" });
    }
    if (availableBeds === undefined || availableICU === undefined) {
        return res.status(400).json({ error: "availableBeds and availableICU are required" });
    }

    try {
        const hospital = await Hospital.updateCapacity(id, { availableBeds, availableICU });
        res.json(hospital);
    } catch (err) {
        if (err.message === "Hospital not found") {
            return res.status(404).json({ error: err.message });
        }
        res.status(500).json({ error: err.message });
    }
};

// GET /api/geocode?q=<address>  (public, no auth)
export const geocode = async (req, res) => {
    const { q } = req.query;
    if (!q) {
        return res.status(400).json({ error: "Query parameter 'q' is required" });
    }

    try {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`;
        const response = await fetch(url, {
            headers: {
                "User-Agent": "RescueRush/1.0 (copier5612@proton.me)",
                "Accept": "application/json",
            },
        });

        if (!response.ok) {
            return res.status(502).json({ error: "Geocoding service unavailable" });
        }

        const data = await response.json();
        if (!data || data.length === 0) {
            return res.status(404).json({ error: "No results found" });
        }

        const first = data[0];
        res.json({
            lat: parseFloat(first.lat),
            lng: parseFloat(first.lon),
            displayName: first.display_name,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
