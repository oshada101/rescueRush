import express from "express";
import requireCommand from "../middleware/requireCommand.js";
import {
    getOverview,
    getVehicles,
    getEmergencies,
    getEmergencyTimeline,
    getHospitals,
    getGpsHeatmap,
    getGpsTrack,
    getResponseTimes,
    getHotspots,
    exportIncidentPDF,
    overrideDispatch,
    updateHospitalCapacity,
    geocode,
} from "../controllers/commandController.js";

const router = express.Router();

// Public geocode route (no auth required — mounted at /api/geocode separately)
export const geocodeRouter = express.Router();
geocodeRouter.get("/geocode", geocode);

// Protected command routes (all require command or admin role)
router.use(requireCommand);

router.get("/overview", getOverview);
router.get("/vehicles", getVehicles);
router.get("/emergencies", getEmergencies);
router.get("/emergencies/:id/timeline", getEmergencyTimeline);
router.get("/hospitals", getHospitals);
router.get("/gps/heatmap", getGpsHeatmap);
router.get("/gps/track/:vehicleId", getGpsTrack);
router.get("/analytics/response_times", getResponseTimes);
router.get("/hotspots", getHotspots);
router.get("/incidents/:id/export", exportIncidentPDF);
router.post("/emergency/:id/override", overrideDispatch);
router.patch("/hospital/:id/capacity", updateHospitalCapacity);

export default router;
