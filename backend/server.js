import dotenv from "dotenv";
dotenv.config();
import express from "express";
import mongoose from "mongoose";
import http from "http";
import path from "path";
import { PeerServer } from 'peer';
import { Server } from "socket.io";

import cors from "cors";
import FleetManager from "./FleetManagement/FleetManager.js";
import { patientSocket } from "./PatientManagement/PatientSocket.js";
import ChatSocket from "./PatientManagement/ChatSocket.js";

// routes
import fleetRoutes from "./FleetManagement/routes/fleet.js";
import vehicleRoutes from "./VehicleManagement/routes/vehicle.js";
import patientRoutes from "./PatientManagement/routes/patient.js";
import callOpRoutes from "./CallOperatorManagement/routes/callOperator.js";
import resourcesRoutes from "./ResourcesManagement/routes/resources.js";
import hospitalRoutes from "./HospitalManagement/routes/hospital.js";
import adminRoutes from "./admin/routes/admin.js";
import commandRouter, { geocodeRouter } from "./CommandCenter/routes/command.js";
import depotRouter from "./shared/routes/depot.js";
import triageRouter from "./TriageAPI/routes/triage.js";
import triageAdminRouter from "./TriageAPI/routes/triageAdmin.js";
import requireAuth from "./shared/middleware/requireAuth.js";
import CallManager from "./shared/CallManager.js";

const rootDir = path.resolve(process.cwd());

const app = express();
app.use(express.json());
app.use(cors());

// Single shared HTTP server + Socket.io instance
// Namespaces: /fleet, /command, /call, /patient, /chat
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
    cors: { origin: "*" },
});

const fleetManager = new FleetManager(io);
const callManager = new CallManager(io);
patientSocket(io);
const chatsocket = new ChatSocket(io);

// print a message when request is received
app.use((req, res, next) => {
    console.log(req.path, req.method, "got request");
    next();
});

// routing
app.use("/api/fleet", fleetRoutes);
app.use("/api/vehicle", vehicleRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/call_op", callOpRoutes);
app.use("/api/resources", resourcesRoutes);
app.use("/api/hospital", hospitalRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/command", commandRouter);
app.use("/api", geocodeRouter);
app.use("/api/triage", triageRouter);
app.use("/api/admin/triage", triageAdminRouter);
app.use("/api/depot", depotRouter);

app.get("/api/uploads/:filename", (req, res) => {
    const { filename } = req.params;
    const filePath = path.join(rootDir, "uploads", filename);
    res.sendFile(filePath, (err) => {
        if (err) {
            console.error("Error sending file:", err);
            return res.status(404).json({ error: "File not found" });
        }
    });
});

// connect to database
mongoose
    .connect(process.env.MONGO_URI)
    .then(async () => {
        const port = process.env.PORT || 4000;

        // Rehydrate in-memory emergency state from Redis/MongoDB before accepting connections
        try {
            await fleetManager.emergencyManager.rehydrate();
        } catch (err) {
            console.error("[Startup] Emergency rehydration failed:", err.message);
        }

        fleetManager.setAllVehiclesOffline();

        httpServer.listen(port, () => {
            console.log(`Connected to DB and listening on port ${port}!!`);
            console.log(`Socket.io namespaces: /fleet /command /call /patient /chat`);
        });
    })
    .catch((error) => {
        console.error("Database connection failed:", error);
    });

console.log("connecting to database");

// Self-hosted PeerJS signaling server
const peerServer = PeerServer({ port: process.env.PEERJS_PORT || 9000, path: '/peerjs' });
peerServer.on('connection', (client) => console.log(`[PeerJS] client connected: ${client.getId()}`));
peerServer.on('disconnect', (client) => console.log(`[PeerJS] client disconnected: ${client.getId()}`));
console.log(`PeerJS signaling server started on port ${process.env.PEERJS_PORT || 9000}`);
