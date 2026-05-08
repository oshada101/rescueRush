import Vehicle from "../VehicleManagement/models/vehicleModel.js";
import Patient from "../shared/models/patientModel.js";
import Hospital from "../shared/models/hospitalModel.js";
import { redisClient } from "../shared/redis.js";
import GpsHistory from "../shared/models/gpsHistoryModel.js";
import { getETA, haversineFallback } from "../shared/osrm.js";
import { sendToUser } from "../PatientManagement/ChatSocket.js";

import FleetSocket from "./FleetSocket.js";
import OngoingEmergencyManager from "./OngoingEmergencyManager.js";
import AIEngine from "../CommandCenter/AIEngine.js";

class FleetManager {
    constructor(io) {
        console.log("fleet manager started");
        if (FleetManager.instance) {
            return FleetManager.instance;
        }
        FleetManager.instance = this;

        this.emergencyManager = new OngoingEmergencyManager(this);
        this.fleetSocket = new FleetSocket(io, this);

        this.socketToVehicle = {};
        this.activeVehicles = new Map();

        this.socketToCallop = {};
        this.activeCallop = new Map();

        // AI engine — needs commandNs from FleetSocket
        this.aiEngine = new AIEngine(
            this.fleetSocket.getCommandNamespace(),
            redisClient
        );
        this.aiEngine.startHotspotScheduler();
    }

    async addActiveCallop(socketId, user) {
        try {
            // check if call op
            if (user.role != "callop" && user.role != "admin") {
                throw new Error("not a call op");
            }

            this.socketToCallop[socketId] = user._id;
            this.activeCallop.set(user._id.toString(), { socketId });

            this.fleetSocket.sendMessage(socketId, "fleet_connected", ""); // send confirm message
        } catch (error) {
            this.fleetSocket.sendMessage(
                socketId,
                "callop_connect_error",
                error.message
            );
        }
    }

    // update database
    // set all vehicles offline
    async setAllVehiclesOffline() {
        console.log("setting all vehicle offline");
        await Vehicle.setAllVehiclesOffline();
    }

    // get fleetmanagement instance
    static getInstance() {
        if (FleetManager.instance) {
            return FleetManager.instance;
        }
        throw new Error("FleetManager is not intialized yet");
    }

    //  add active vehicles to fleetmanager when comes online
    // to keep track of all the vehicles and their sockets
    async addActiveVehicle(socketId, vehicle, user) {
        this.socketToVehicle[socketId] = vehicle._id;
        this.activeVehicles.set(vehicle._id.toString(), { socketId, vehicle });
        try {
            await Vehicle.updateOne(
                { vin: vehicle.vin },
                { $set: { status: "active", driver: user._id } }
            );
            this.fleetSocket.sendMessage(socketId, "fleet_connected", vehicle); // send error message
        } catch (error) {
            this.fleetSocket.sendMessage(
                socketId,
                "fleet_connection_error",
                error.message
            ); // send error message
        }
        console.log("new active vehicle: ", vehicle.id);
    }

    // handle new paramedic login
    // if vehicle is online send data to the vehicle
    async handleParamedicLogin(vehicle, paramedic) {
        console.log("sending paramedic details: ", vehicle._id);
        console.log("handle paramedic vehicle:", vehicle);

        // check if vehicle is online
        if (this.activeVehicles.get(vehicle._id.toString()) == null) {
            console.log("vehicle is offline");
            return;
        }

        const socketId = this.activeVehicles.get(
            vehicle._id.toString()
        ).socketId; // get socket id from vehicle id

        this.activeVehicles.set(vehicle._id.toString(), { socketId, vehicle }); // update the activeVehicles

        // send message to the vehicle
        this.fleetSocket.sendMessage(socketId, "paramedic_login", paramedic);
    }

    // handle new emergency
    async addEmergency(emergency) {
        console.log("adding a new emergency");

        // check if there are any active vehiles
        if (!this.activeVehicles.size) {
            console.log("No active vehicles available");
            //todo: notify call op
        }

        // get the vehicle id list ordered by the distance to patient
        const [lng, lat] = emergency.location.coordinates;
        const nearestVehicles = await Vehicle.getNearestVehicleIds(lng, lat);
        const nearestVehicleIds = nearestVehicles.map((v) => v._id);

        // check if there are any nearby vehicles
        if (!nearestVehicleIds.length) {
            console.log("No active vehicles available");
            return { message: "No active vehicles" };
        }

        // add new emergency to the emergency manager
        await this.emergencyManager.addEmergency(emergency, nearestVehicleIds);

        // Fire-and-forget AI recommendation
        this.aiEngine.computeRecommendations(emergency._id.toString())
            .catch((err) => console.error("[AIEngine] computeRecommendations error:", err.message));

        // Notify up to 5 vehicles nearby
        for (let i = 0; i < 5; i++) {
            const vehicleId = this.emergencyManager.nextNearVehicleId(
                emergency._id
            );

            // if there aren't any more nearby vehicles stop sending requests
            if (vehicleId == undefined) {
                break;
            }

            // send request to vehicle
            this.sendNewRequest(vehicleId, emergency);
            this.emergencyManager.addRequestedVehicle(
                emergency._id.toString(),
                vehicleId
            );
        }
    }

    // handle accept emegency message from the vehicle
    async handleAcceptEmergency(socketId, emergencyId) {
        const vehicleId = this.socketToVehicle[socketId]; // get vehicle if from socketId
        const vehicle = this.activeVehicles.get(vehicleId.toString());
        console.log(vehicle);
        const paramedic = vehicle.vehicle.paramedic;
        console.log("paramedic: ", paramedic);

        try {
            const patient = await this.emergencyManager.handleAcceptEmergency(
                emergencyId,
                vehicleId,
                paramedic._id
            );

            //update the vehicle status
            await Vehicle.findByIdAndUpdate(vehicleId, { status: "working" });

            // Check coverage gaps after vehicle becomes working
            this.aiEngine.checkCoverageGaps(vehicleId.toString())
                .catch((err) => console.error("[AIEngine] checkCoverageGaps error:", err.message));

            //todo: error handling

            // send to the callop
            const callopId = this.emergencyManager.getCallopId(emergencyId);
            console.log("callopId", callopId);
            const callSock = this.getCallopSockFromId(callopId);
            console.log("callSock", callSock);

            const vehicleWithDriver = await vehicle.vehicle.populate([
                {
                    path: "driver",
                    model: "User",
                    select: "firstName lastName email",
                },
            ]);

            this.fleetSocket.sendMessage(callSock, "vehicle_assign", {
                emergencyId,
                patientId: patient._id,
                vehicle: vehicleWithDriver,
            });

            // push last known location immediately so callop map doesn't wait 15s
            if (callSock) {
                const vehicleIdStr = vehicleId.toString();
                redisClient.hgetall(`vehicle:location:${vehicleIdStr}`)
                    .then((loc) => {
                        if (loc?.lat && loc?.lng) {
                            this.fleetSocket.sendMessage(callSock, "vehicle_location_update", {
                                vehicleId: vehicleIdStr,
                                coords: { lat: parseFloat(loc.lat), lng: parseFloat(loc.lng) },
                                updatedAt: loc.updatedAt || new Date().toISOString(),
                            });
                        }
                    })
                    .catch(() => {});
            }

            this.fleetSocket.sendMessage(socketId, "assigned", {
                emergencyId,
                patient,
            }); // send assign confimation message
        } catch (error) {
            this.fleetSocket.sendMessage(
                socketId,
                "accept_error",
                error.message
            ); // send error message
        }
    }

    // get callop socket from id
    getCallopSockFromId(callopId) {
        console.log(this.activeCallop);
        if (this.activeCallop.get(callopId.toString())) {
            return this.activeCallop.get(callopId.toString()).socketId;
        }
    }

    async handlePatientPicked(socketId, emergencyId, patientId) {
        const vehicleId = this.socketToVehicle[socketId]; // get vehicle if from socketId
        try {
            await this.emergencyManager.handlePatientPicked(
                emergencyId,
                patientId
            );
            this.fleetSocket.sendMessage(
                socketId,
                "picked_confirm",
                emergencyId
            ); // send assign confimation message
        } catch (error) {
            this.fleetSocket.sendMessage(
                socketId,
                "picked_error",
                error.message
            ); // send error message
        }
    }

    // todo: handle the reject request
    async handleRejectRequest(socketId, emergencyId) {
        const vehicleId = this.socketToVehicle[socketId];
        try {
            await this.emergencyManager.handleRejectEmergency(
                emergencyId,
                vehicleId
            );

            await Vehicle.findByIdAndUpdate(vehicleId, { status: "active" });

            // Check coverage gaps after vehicle returns to active
            this.aiEngine.checkCoverageGaps(vehicleId.toString())
                .catch((err) => console.error("[AIEngine] checkCoverageGaps error:", err.message));

            this.fleetSocket.sendMessage(socketId, "reject_confirm", emergencyId);

            // notify callop that vehicle was unassigned
            try {
                const callopId = this.emergencyManager.getCallopId(emergencyId);
                const callSock = this.getCallopSockFromId(callopId);
                if (callSock) {
                    this.fleetSocket.sendMessage(callSock, "vehicle_unassign", {
                        emergencyId,
                        vehicleId: vehicleId.toString(),
                    });
                }
            } catch (_) {}

            const nextVehicleId =
                this.emergencyManager.nextNearVehicleId(emergencyId);
            const emergency = this.emergencyManager.getEmergency(emergencyId);

            // if there aren't any more nearby vehicles stop sending requests
            if (nextVehicleId == undefined) {
                console.log("there are no more vehicles");
                return;
            }

            // send request to vehicle
            this.sendNewRequest(nextVehicleId, emergency);
            this.emergencyManager.addRequestedVehicle(
                emergency._id.toString(),
                nextVehicleId
            );
        } catch (error) {
            this.fleetSocket.sendMessage(
                socketId,
                "reject_error",
                error.message
            ); // send error message
        }
    }

    // send the new emergency request
    sendNewRequest(vehicleId, emergency) {
        console.log("sending new request: ", vehicleId);
        const socketId = this.activeVehicles.get(vehicleId.toString()).socketId; // get socket id from vehicle id

        this.fleetSocket.sendMessage(socketId, "new_request", emergency);
    }

    // if emergency is assinged
    // send a cancel message to the vehicle
    sendCancelMessage(vehicleId, emergencyId) {
        const socketId = this.activeVehicles.get(vehicleId.toString()).socketId; // get socket id from vehicle id

        this.fleetSocket.sendMessage(socketId, "request_cancel", emergencyId);
    }

    // update location of a vehicle
    async updateLocation(socketId, location) {
        const vehicleId = this.socketToVehicle[socketId];
        try {
            const lat = location.lat;
            const lng = location.lng;

            if (lat == null || lng == null) {
                throw new Error("Invalid location: lat and lng required");
            }

            const updatedVehicle = await Vehicle.updateLocation(vehicleId, {
                coordinates: [lng, lat],
            });

            this.fleetSocket.sendMessage(
                socketId,
                "location_update_successful",
                updatedVehicle
            );

            const updatedAt = new Date().toISOString();
            const vehicleIdStr = vehicleId.toString();

            // Fire-and-forget: update Redis location hash
            redisClient.hset(`vehicle:location:${vehicleIdStr}`, {
                lat,
                lng,
                updatedAt,
            }).catch((err) => console.error("[Redis] hset location error:", err.message));

            // Fire-and-forget: publish to fleet:events
            redisClient.publish(
                "fleet:events",
                JSON.stringify({ type: "location", vehicleId: vehicleIdStr, coords: { lat, lng } })
            ).catch((err) => console.error("[Redis] publish location error:", err.message));

            // Fire-and-forget: write GPS history to MongoDB
            const activeEmergency = this.emergencyManager.getEmergencyByVehicleId(vehicleIdStr);
            GpsHistory.create({
                vehicle: vehicleId,
                location: { type: "Point", coordinates: [lng, lat] },
                emergency: activeEmergency ? activeEmergency.id : null,
                recordedAt: new Date(),
            }).catch((err) => console.error("[GpsHistory] create error:", err.message));

            // Emit directly to callop watching this vehicle's emergency
            if (activeEmergency) {
                try {
                    const callopId = activeEmergency.getCallopId();
                    const callopSocketId = this.getCallopSockFromId(callopId);
                    if (callopSocketId) {
                        this.fleetSocket.sendMessage(callopSocketId, "vehicle_location_update", {
                            vehicleId: vehicleIdStr,
                            coords: { lat, lng },
                            updatedAt: new Date(),
                        });
                    }
                } catch (err) {
                    console.error("[FleetManager] callop notify error:", err.message);
                }
            }
        } catch (error) {
            this.fleetSocket.sendMessage(
                socketId,
                "location_update_error",
                error.message
            ); // send error message
        }
    }

    // Publish an event to the fleet:events Redis channel (used by command center subscriber)
    notifyCommandCenter(type, payload) {
        redisClient.publish(
            "fleet:events",
            JSON.stringify({ type, ...payload })
        ).catch((err) => console.error("[Redis] notifyCommandCenter error:", err.message));
    }

    // handle hospital selection by patient management
    async handlePatientHospital(vehicle, emergencyId, patientId, hospital) {
        // check the if vehile exists
        if (!this.activeVehicles.get(vehicle._id.toString())) {
            throw new Error("vehicle is not connected to the fleet");
        }

        const socketId = this.activeVehicles.get(
            vehicle._id.toString()
        ).socketId; // socket id of the vehicle

        // update emergency
        await this.emergencyManager.addHospitalToPatient(
            emergencyId,
            patientId,
            hospital._id
        );

        // send message to vehicle
        try {
            this.fleetSocket.sendMessage(
                socketId,
                "hospital_details",
                hospital
            );
        } catch (error) {
            console.log(
                "FLEET MANAGER - can't send message to: ",
                socketId,
                ", event name: hospital_details"
            );
            throw error;
        }

        // Fire-and-forget: push pre-arrival notification to hospital staff via ChatSocket
        this.sendHospitalPreNotification(patientId, vehicle._id, hospital._id)
            .catch((err) => console.error("[PreNotification] Error:", err.message));

        return;
    }

    // Send a pre-arrival notification to the hospital staff connected via ChatSocket.
    // Fetches patient vitals, computes ETA using OSRM (falls back to Haversine), then emits
    // a RecieveMessage event to the hospital's connected staff socket.
    // Fire-and-forget — caller should not await.
    async sendHospitalPreNotification(patientId, vehicleId, hospitalId) {
        try {
            // 1. Fetch patient data
            const patient = await Patient.findById(patientId).lean();
            if (!patient) {
                console.warn(`[PreNotification] Patient ${patientId} not found — skipping`);
                return;
            }

            // 2. Fetch hospital data (need location and staff user_id)
            const hospital = await Hospital.findById(hospitalId).lean();
            if (!hospital) {
                console.warn(`[PreNotification] Hospital ${hospitalId} not found — skipping`);
                return;
            }

            // 3. Fetch vehicle for current location and VIN
            const vehicle = await Vehicle.findById(vehicleId).lean();
            if (!vehicle) {
                console.warn(`[PreNotification] Vehicle ${vehicleId} not found — skipping`);
                return;
            }

            // 4. Compute ETA from vehicle to hospital
            let etaMinutes = null;
            try {
                const vehicleCoords = vehicle.location?.coordinates; // [lng, lat]
                const hospitalCoords = [hospital.location.long, hospital.location.lat]; // [lng, lat]
                if (vehicleCoords && vehicleCoords.length === 2) {
                    const eta = await getETA(vehicleCoords, hospitalCoords);
                    etaMinutes = Math.round(eta.durationSeconds / 60);
                }
            } catch (osrmErr) {
                console.warn(`[PreNotification] OSRM unavailable, using Haversine fallback: ${osrmErr.message}`);
                try {
                    const vehicleCoords = vehicle.location?.coordinates;
                    const hospitalCoords = [hospital.location.long, hospital.location.lat];
                    if (vehicleCoords && vehicleCoords.length === 2) {
                        const fallback = haversineFallback(vehicleCoords, hospitalCoords);
                        // Rough estimate: assume 40 km/h average speed
                        etaMinutes = Math.round((fallback.distanceMeters / 1000 / 40) * 60);
                    }
                } catch (haversineErr) {
                    console.warn(`[PreNotification] Haversine fallback failed: ${haversineErr.message}`);
                }
            }

            // 5. Build pre-arrival payload per CONTRACTS.md § Pre-Arrival Notification
            const payload = {
                type: "pre_arrival",
                patient: {
                    name:          patient.name || null,
                    age:           patient.age || null,
                    emergencyType: patient.emergencyType || null,
                    triageLevel:   null, // task-07c not yet integrated
                    bloodPressure: patient.bloodPressure || null,
                    pulse:         patient.pulse || null,
                    temperature:   patient.temperature || null,
                    etaMinutes:    etaMinutes,
                    ambulanceVin:  vehicle.vin,
                },
            };

            // 6. Look up hospital staff socket via hospital user_id and send
            const hospitalUserId = hospital.user_id?.toString();
            if (!hospitalUserId) {
                console.warn(`[PreNotification] Hospital ${hospitalId} has no user_id — cannot deliver notification`);
                return;
            }

            const delivered = sendToUser(hospitalUserId, "RecieveMessage", payload);
            if (!delivered) {
                console.log(`[PreNotification] Hospital staff (userId=${hospitalUserId}) not connected to ChatSocket — skipping`);
            } else {
                console.log(`[PreNotification] Pre-arrival notification sent to hospital staff (userId=${hospitalUserId})`);
            }
        } catch (err) {
            // Do not rethrow — this is a fire-and-forget notification
            console.error("[PreNotification] Unexpected error:", err.message);
        }
    }

    // handle the patient drop off to the hospital
    async handlePatientDropoff(socketId, emergencyId, patientId) {
        try {
            // update the ongoing emergency manager
            await this.emergencyManager.handlePatientDropoff(
                emergencyId,
                patientId
            );

            // todo: update the vehicle status

            // send confirm message
            this.fleetSocket.sendMessage(socketId, "dropoff_confirm", "");
        } catch (error) {
            this.fleetSocket.sendMessage(
                socketId,
                "dropoff_error",
                error.message
            );
        }
    }

    async handleScheduleMaintainance(socketId, data) {
        try {
            const vehicleId = this.socketToVehicle[socketId]; // get vehicle if from socketId
            if (!vehicleId) {
                throw new Error("vehicle is not registered in fleet manager");
            }

            await Vehicle.findByIdAndUpdate(vehicleId, { status: "broken" });

            // Check coverage gaps after vehicle goes broken
            this.aiEngine.checkCoverageGaps(vehicleId.toString())
                .catch((err) => console.error("[AIEngine] checkCoverageGaps error:", err.message));

            const vehicle = await Vehicle.findById(vehicleId)

            this.fleetSocket.sendMessage(socketId, "maintain_scheduled", {status: "broken"})
        } catch (error) {
            this.fleetSocket.sendMessage(
                socketId,
                "schedule_maintainance_erro",
                error.message
            );
        }
    }

    // remove vehicle from the socketToVehicle and activeVehicle lists
    async handleDisconnect(socketId) {
        const vehicleId = this.socketToVehicle[socketId];
        console.log("disconnecting:", vehicleId, "  .... ");
        await Vehicle.setVehicleOffline(
            this.activeVehicles.get(vehicleId.toString()).vehicle._id
        ); // set vehicle offline

        // delete from activeVehicle lists
        this.activeVehicles.delete(vehicleId.toString());
        delete this.socketToVehicle[vehicleId];
    }
}

export default FleetManager;
