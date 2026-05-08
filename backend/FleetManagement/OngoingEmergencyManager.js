import OngoingEmergency from "./OngoingEmergency.js";
import { redisClient } from "../shared/redis.js";
import Emergency from "../shared/models/emergencyModel.js";

// manage all the ongoing Emergencies
class OngoingEmergencyManager {
    constructor(fleetManager) {
        this.fleetManager = fleetManager;
        this.ongoingEmergencies = new Map(); // access each ongoingEmergency with the emergencyId
    }

    // Rehydrate in-memory state from Redis (primary) or MongoDB (fallback) on server startup
    async rehydrate() {
        try {
            // Try Redis first: scan for all emergency:state:* keys
            const keys = await redisClient.keys("emergency:state:*");

            if (keys.length > 0) {
                console.log(`[Rehydrate] Found ${keys.length} emergency key(s) in Redis — loading from MongoDB with Redis IDs`);

                // Use the IDs from Redis but load full documents from MongoDB
                // because Redis only stores partial state (no populated patients/callOp)
                const emergencyIds = keys.map((k) => k.replace("emergency:state:", ""));

                const emergencies = await Emergency.find({
                    _id: { $in: emergencyIds },
                    status: { $in: ["pending", "dispatching", "assigned", "active"] },
                })
                    .populate("patients")
                    .populate("callOp");

                for (const emergency of emergencies) {
                    const oe = new OngoingEmergency(emergency, []);
                    for (const patient of emergency.patients || []) {
                        if (patient.vehicle) {
                            oe.vehicleRequestStatus[patient.vehicle.toString()] = "assigned";
                        }
                    }
                    if (oe.arePatientsAssigned()) oe.status = "assigned";
                    this.ongoingEmergencies.set(emergency._id.toString(), oe);
                }

                console.log(`[Rehydrate] Rehydrated ${emergencies.length} emergenc(y/ies) from Redis-guided MongoDB lookup`);
                return;
            }

            // Redis is empty — fall back to MongoDB directly
            console.log("[Rehydrate] Redis has no emergency state — falling back to MongoDB");

            const emergencies = await Emergency.find({
                status: { $in: ["pending", "dispatching", "assigned", "active"] },
            })
                .populate("patients")
                .populate("callOp");

            if (!emergencies.length) {
                console.log("[Rehydrate] No active emergencies found in MongoDB");
                return;
            }

            for (const emergency of emergencies) {
                const id = emergency._id.toString();
                const oe = new OngoingEmergency(emergency, []);
                for (const patient of emergency.patients || []) {
                    if (patient.vehicle) {
                        oe.vehicleRequestStatus[patient.vehicle.toString()] = "assigned";
                    }
                }
                if (oe.arePatientsAssigned()) oe.status = "assigned";
                this.ongoingEmergencies.set(id, oe);

                // Restore Redis state for each emergency found in Mongo
                redisClient.hset(`emergency:state:${id}`, {
                    status: emergency.status,
                    callopId: emergency.callOp ? emergency.callOp._id.toString() : "",
                    patientIds: JSON.stringify(
                        (emergency.patients || []).map((p) => p._id.toString())
                    ),
                }).catch((err) =>
                    console.error("[Rehydrate] Redis hset error:", err.message)
                );
            }

            console.log(`[Rehydrate] Rehydrated ${emergencies.length} emergenc(y/ies) from MongoDB`);
        } catch (err) {
            console.error("[Rehydrate] Failed to rehydrate emergency state:", err.message);
            // Non-fatal: server continues without in-memory state
        }
    }

    // Sync a single emergency into Redis after add/update
    _syncToRedis(emergencyId, emergency) {
        const id = emergencyId.toString();
        const callopId = emergency.callOp
            ? (emergency.callOp._id || emergency.callOp).toString()
            : "";
        const patientIds = JSON.stringify(
            (emergency.patients || []).map((p) => (p._id || p).toString())
        );

        redisClient.hset(`emergency:state:${id}`, {
            status: emergency.status || "pending",
            callopId,
            patientIds,
        }).catch((err) =>
            console.error("[OngoingEmergencyManager] Redis sync error:", err.message)
        );
    }

    // add a new ongoing emergency
    async addEmergency(emergency, nearbyVehicleList) {
        const id = emergency._id.toString();
        this.ongoingEmergencies.set(id, new OngoingEmergency(emergency, nearbyVehicleList));

        // Sync to Redis
        this._syncToRedis(id, emergency);
    }

    // returns the next vehicle id to the patient in the nearVehicleList
    nextNearVehicleId(emergencyId) {
        return this.ongoingEmergencies
            .get(emergencyId.toString())
            .getNextNearVehicleId();
    }

    // add requested vehicle to the OngoingEmergency
    addRequestedVehicle(emergencyId, vehicleId) {
        // check if the emergency exists in the ongoing emergency list
        if (!this.ongoingEmergencies.has(emergencyId.toString())) {
            console.error("Emergency not found");
            throw new Error("Emergency not found");
        }

        const emergency = this.ongoingEmergencies.get(emergencyId.toString());

        emergency.addRequestedVehicle(vehicleId);
    }

    // assign vehicle to a patient of the emergency
    // or if all patients have a vehicle, send a cancel message to the other vehicles
    async handleAcceptEmergency(emergencyId, vehicleId, paramedicId) {
        // check if the emergency exists in the ongoing emergency list

        console.log("handle accept emergency:", paramedicId)
        if (!this.ongoingEmergencies.has(emergencyId.toString())) {
            console.error("Emergency not found");
            throw new Error("Emergency not found");
        }

        const emergency = this.ongoingEmergencies.get(emergencyId.toString());

        // assign vehicle to a patient
        const patient = await emergency.assignVehicle(vehicleId);

        // if all patients have a vehicle
        // send a cancel message to rest of the requested vehicles
        if (emergency.isAssigned()) {
            const otherVehicleIds = emergency.getPendingVehicles();
            for (const vehicleId of otherVehicleIds) {
                this.fleetManager.sendCancelMessage(vehicleId, emergency.id);
                await emergency.cancelVehicleRequest(vehicleId);
            }
        }

        try {
            const response = await fetch(
                `http://localhost:${process.env.PORT}/api/patients/new_patient`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        emergencyId,
                        patient,
                        paramedicID: paramedicId,
                    }),
                }
            );

            const data = await response.json();
            if (!response.ok) {
                throw new Error("404 can't send patient data to paramedic");
            }
        } catch (error) {
            throw new Error(error.message);
        }
        return patient;
    }

    async handlePatientPicked(emergencyId, patientId) {
        // check if the emergency exists in the ongoing emergency list
        if (!this.ongoingEmergencies.has(emergencyId.toString())) {
            console.error("Emergency not found");
            throw new Error("Emergency not found");
        }

        const emergency = this.ongoingEmergencies.get(emergencyId.toString());

        emergency.updatePatientStatus(patientId, "picked");
    }

    async handleRejectEmergency(emergencyId, vehicleId) {
        // check if the emergency exists in the ongoing emergency list
        if (!this.ongoingEmergencies.has(emergencyId.toString())) {
            console.error("Emergency not found");
            throw new Error("Emergency not found");
        }

        const emergency = this.ongoingEmergencies.get(emergencyId.toString());

        await emergency.cancelVehicleRequest(vehicleId);
    }

    // add hospital details to a patient
    async addHospitalToPatient(emergencyId, patientId, hospitalId) {
        const emergency = this.getEmergency(emergencyId);
        emergency.addHospital(patientId, hospitalId)
    }

    async handlePatientDropoff(emergencyId, patientId) {
        const emergency = this.getEmergency(emergencyId)

        // update the patient status 
        await emergency.updatePatientStatus(patientId, "done")

        // if one patient remove from the manager 
        if (!emergency.isDone()) {
            return 
        }

        // update emergency status
        emergency.updateStatus("done") 

        // update the manager 
        this.handleDone(emergencyId)
    }
    getCallopId(emergencyId) {
        const emergency = this.getEmergency(emergencyId)    

        return emergency.getCallopId()
    }

    handleDone(emergencyId) {
        const id = emergencyId.toString();
        this.ongoingEmergencies.delete(id);

        // Remove from Redis — emergency is complete/cancelled
        redisClient.del(`emergency:state:${id}`).catch((err) =>
            console.error("[OngoingEmergencyManager] Redis del error:", err.message)
        );
    }

    getEmergency(emergencyId) {
        // check if the emergency exists in the ongoing emergency list
        if (!this.ongoingEmergencies.has(emergencyId.toString())) {
            console.error("Emergency not found");
            throw new Error("Emergency not found");
        }

        return this.ongoingEmergencies.get(emergencyId.toString());
    }

    // Find the active OngoingEmergency that has this vehicle assigned (status "assigned")
    getEmergencyByVehicleId(vehicleId) {
        const vehicleIdStr = vehicleId.toString();
        for (const [, emergency] of this.ongoingEmergencies) {
            const status = emergency.vehicleRequestStatus[vehicleIdStr];
            if (status === "assigned") {
                return emergency;
            }
        }
        return null;
    }


}

export default OngoingEmergencyManager;
