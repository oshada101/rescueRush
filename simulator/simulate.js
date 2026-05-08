/**
 * Simulates 10 ambulances driving around Sri Lanka.
 * Each vehicle:
 *   1. Logs in as its driver via REST API (assigns driver to vehicle in DB)
 *   2. Connects to FleetSocket WebSocket (/fleet namespace, port 4500)
 *   3. Emits location_update every TICK_MS milliseconds, drifting across the map
 *
 * Usage: npm run simulate
 * Ctrl+C to stop all vehicles.
 */

import { io } from "socket.io-client";

const API_BASE   = process.env.SIM_API    || "http://localhost:4000/api";
const WS_URL     = process.env.SIM_WS     || "http://localhost:4000";
const TICK_MS    = parseInt(process.env.SIM_TICK   || "2000");   // location update interval
const DRIFT      = parseFloat(process.env.SIM_DRIFT || "0.003"); // degrees per tick

const SIM_PASSWORD = "Simul@t0r1";
const SIM_EMAIL_SUFFIX = "@sim.rescuerush";

// Starting locations matching seed.js order
const LOCATIONS = [
  { name: "Colombo",      coords: [79.8612, 6.9271] },
  { name: "Kandy",        coords: [80.6337, 7.2906] },
  { name: "Galle",        coords: [80.2170, 6.0535] },
  { name: "Jaffna",       coords: [80.0000, 9.6615] },
  { name: "Negombo",      coords: [79.8383, 7.2092] },
  { name: "Anuradhapura", coords: [80.4036, 8.3114] },
  { name: "Trincomalee",  coords: [81.2167, 8.5667] },
  { name: "Batticaloa",   coords: [81.7000, 7.7167] },
  { name: "Matara",       coords: [80.5353, 5.9549] },
  { name: "Kurunegala",   coords: [80.3647, 7.4867] },
];

// Sri Lanka rough bounding box [lng, lat]
const SL_BOUNDS = { lngMin: 79.5, lngMax: 82.0, latMin: 5.9, latMax: 9.9 };

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function randomDrift() {
  return (Math.random() - 0.5) * 2 * DRIFT;
}

async function driverLogin(index) {
  const vin   = `simv${String(index).padStart(3, "0")}`;
  const email = `sim_driver_${index}${SIM_EMAIL_SUFFIX}`;

  const res = await fetch(`${API_BASE}/vehicle/driver_login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ vin, email, password: SIM_PASSWORD }),
  });

  const data = await res.json();
  if (!res.ok) {
    const hint = data.error?.includes("already has a driver")
      ? " (tip: run `npm run seed` to reset driver assignments)"
      : "";
    throw new Error(`Login failed for driver ${index}: ${JSON.stringify(data)}${hint}`);
  }
  return data.token;
}

function connectVehicle(index, token) {
  const loc = LOCATIONS[index - 1];
  let lng = loc.coords[0];
  let lat = loc.coords[1];
  const label = `[V${String(index).padStart(2, "0")} ${loc.name}]`;

  const socket = io(`${WS_URL}/fleet`, {
    auth: { token },
    transports: ["websocket"],
    forceNew: true,
  });

  socket.on("connect", () => {
    console.log(`${label} connected  socket=${socket.id}`);

    const tick = setInterval(() => {
      lng = clamp(lng + randomDrift(), SL_BOUNDS.lngMin, SL_BOUNDS.lngMax);
      lat = clamp(lat + randomDrift(), SL_BOUNDS.latMin, SL_BOUNDS.latMax);

      socket.emit("location_update", {
        lat: parseFloat(lat.toFixed(6)),
        lng: parseFloat(lng.toFixed(6)),
      });

      console.log(`${label} → [${lng.toFixed(4)}, ${lat.toFixed(4)}]`);
    }, TICK_MS);

    socket.on("disconnect", () => {
      clearInterval(tick);
      console.log(`${label} disconnected`);
    });
  });

  // Fleet events received from server
  socket.on("new_emergency_request", (data) => {
    console.log(`${label} *** NEW EMERGENCY REQUEST:`, JSON.stringify(data));
  });

  socket.on("connect_error", (err) => {
    console.error(`${label} connect error: ${err.message}`);
  });

  return socket;
}

async function main() {
  console.log("=== RescueRush Vehicle Simulator ===");
  console.log(`API:  ${API_BASE}`);
  console.log(`WS:   ${WS_URL}`);
  console.log(`Tick: ${TICK_MS}ms  Drift: ±${DRIFT}°\n`);

  const sockets = [];

  for (let i = 1; i <= 10; i++) {
    try {
      process.stdout.write(`Logging in driver ${i}...`);
      const token = await driverLogin(i);
      process.stdout.write(` OK\n`);
      const socket = connectVehicle(i, token);
      sockets.push(socket);
    } catch (e) {
      console.error(`\nFailed to start vehicle ${i}: ${e.message}`);
    }
    // Stagger connections by 200ms so server isn't hammered simultaneously
    await new Promise((r) => setTimeout(r, 200));
  }

  console.log(`\n${sockets.length}/10 vehicles started. Ctrl+C to stop.\n`);

  process.on("SIGINT", () => {
    console.log("\nStopping simulation...");
    sockets.forEach((s) => s.disconnect());
    process.exit(0);
  });
}

main().catch((e) => {
  console.error("Simulator crashed:", e);
  process.exit(1);
});
