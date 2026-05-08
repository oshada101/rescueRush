import jwt from "jsonwebtoken";
import User from "../shared/models/userModel.js";
import Vehicle from "../VehicleManagement/models/vehicleModel.js";
import { redisSub } from "../shared/redis.js";

// socket to connect vehicles to the fleet manager
class FleetSocket {
    constructor(io, fleetManager) {
        this._io = io; // shared Server instance for creating other namespaces
        this.io = io.of('/fleet');
        this.fleetManager = fleetManager;

        this.setupMiddleware();
        this.listener();
        this.setupCommandNamespace();
    }

    setupMiddleware() {
        // authenticate
        this.io.use(async (socket, next) => {
            try {
                const token =
                    socket.handshake.auth?.token ||
                    socket.handshake.headers.token;

                // if token doesn't exist return error
                if (!token)
                    return next(
                        new Error("Authentication error: No token provided")
                    );

                // verify user
                const { _id } = jwt.verify(token, process.env.SECRET);
                const user = await User.findOne({ _id }).select("_id role");
                if (
                    user.role !== "admin" &&
                    user.role !== "driver" &&
                    user.role !== "callop" &&
                    user.role !== "command"
                ) {
                    return next(
                        new Error("Authentication error: Permission denied")
                    );
                }

                console.log(user);
                // check if the user is assigned to a vehicle
                if (user.role === "driver" || user.role === "admin") {
                    let vehicle = await Vehicle.findOne({ driver: _id });
                    if (!vehicle)
                        return next(
                            new Error("No vehicle assigned to this user")
                        );
                    if (vehicle.paramedic) {
                        vehicle = await vehicle.populate([
                            { path: "paramedic", model: "User" },
                        ]);
                    }
                    socket.vehicle = vehicle;
                }

                socket.user = user;
                next();
            } catch (error) {
                if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" || error.name === "NotBeforeError") {
                    next(new Error("Authentication error: Invalid token"));
                } else {
                    next(new Error("Server error: Temporary failure, retry"));
                }
            }
        });
    }

    listener() {
        this.io.on("connection", (socket) => {
            // Todo: remove ?
            const { user } = socket;
            console.log(user);
            if (user.role == "driver" || user.role == "admin") {
                const { vehicle } = socket;

                this.fleetManager.addActiveVehicle(
                    socket.id,
                    vehicle,
                    socket.user
                ); // add connected vehicle to the fleet manager
                console.log(`Vehicle connected: ${socket.id}`);

                // emergency request accept
                socket.on("accept_request", (emergencyId) => {
                    this.fleetManager.handleAcceptEmergency(
                        socket.id,
                        emergencyId
                    );
                });

                // emergency request rejected
                socket.on("reject_request", (emergencyId) => {
                    this.fleetManager.handleRejectRequest(
                        socket.id,
                        emergencyId
                    );
                });

                // vehicle location update message
                socket.on("location_update", (location) => {
                    this.fleetManager.updateLocation(socket.id, location);
                });

                // patient picked message
                socket.on("patient_picked", (data) => {
                    const { emergencyId, patientId } = data;
                    this.fleetManager.handlePatientPicked(
                        socket.id,
                        emergencyId,
                        patientId
                    );
                });

                // on patient drop off to the hospital
                socket.on("patient_dropoff", (data) => {
                    const { emergencyId, patientId } = data;
                    this.fleetManager.handlePatientDropoff(
                        socket.id,
                        emergencyId,
                        patientId
                    );
                });

                socket.on("schedule_maintainance", (data) => {
                    this.fleetManager.handleScheduleMaintainance(socket.id, data)
                })

                socket.on("inventory_low_report", (data) => {
                    this.commandNs.emit("cmd_inventory_low", {
                        vehicleId: socket.vehicle._id,
                        vin: socket.vehicle.vin,
                        items: data.items,
                        reportedAt: new Date()
                    })
                })

                // handle disconnect
                socket.on("disconnect", () => {
                    this.fleetManager.handleDisconnect(socket.id);
                });
            } else if (user.role == "callop") {
                // connect call op
                this.fleetManager.addActiveCallop(socket.id, user);

                // disconnect call op
            }
        });
    }

    setupCommandNamespace() {
        this.commandNs = this._io.of("/command");

        // JWT auth middleware — only command and admin roles allowed
        this.commandNs.use(async (socket, next) => {
            try {
                const token =
                    socket.handshake.auth?.token ||
                    socket.handshake.headers.token;

                if (!token)
                    return next(new Error("Authentication error: No token provided"));

                const { _id } = jwt.verify(token, process.env.SECRET);
                const user = await User.findOne({ _id }).select("_id role");

                if (!user || (user.role !== "command" && user.role !== "admin")) {
                    return next(new Error("Authentication error: Permission denied"));
                }

                socket.user = user;
                next();
            } catch (error) {
                if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" || error.name === "NotBeforeError") {
                    next(new Error("Authentication error: Invalid token"));
                } else {
                    next(new Error("Server error: Temporary failure, retry"));
                }
            }
        });

        this.commandNs.on("connection", (socket) => {
            const { user } = socket;
            console.log(`[Command] operator connected: ${user._id} (${user.role}) socket=${socket.id}`);

            socket.on("disconnect", () => {
                console.log(`[Command] operator disconnected: socket=${socket.id}`);
            });
        });

        // Subscribe to Redis fleet:events channel once (module-level, outside connection handler)
        redisSub.subscribe("fleet:events", (err) => {
            if (err) {
                console.error("[Command] Failed to subscribe to fleet:events:", err.message);
            } else {
                console.log("[Command] Subscribed to Redis fleet:events channel");
            }
        });

        redisSub.on("message", (channel, msg) => {
            if (channel !== "fleet:events") return;
            try {
                const event = JSON.parse(msg);
                this.commandNs.emit(`cmd_${event.type}`, event);
            } catch (err) {
                console.error("[Command] Failed to parse fleet:events message:", err.message);
            }
        });
    }

    /*
        send message to a connected vehicle
        params:
            socketId - socketId of the vehicle socket
            event - event name
            message
    */
    sendMessage(socketId, event, message) {
        console.log("sending message: ", socketId, event);
        this.io.to(socketId).emit(event, message);
    }

    getCommandNamespace() {
        return this.commandNs;
    }
}

export default FleetSocket;
