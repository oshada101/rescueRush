/**
 * Seed 10 drivers + 10 paramedicss + 10 vehicles into MongoDB.
 * Vehicles pre-assigned to paramedicss; drivers assigned via driver_login in simulate.js.
 *
 * Usage:  npm run seed
 * Reset:  npm run reset
 */

import mongoose from "mongoose";
import bcrypt from "bcrypt";

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error("MONGO_URI not set. Run: npm run seed (uses --env-file=../backend/.env)");
  process.exit(1);
}

const SIM_PASSWORD = "Simul@t0r1";
const SIM_EMAIL_SUFFIX = "@sim.rescuerush";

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

// Minimal schemas — mirrors backend models exactly
const userSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  email: { type: String, unique: true },
  password: String,
  role: String,
});

const vehicleSchema = new mongoose.Schema({
  vin: { type: String, unique: true },
  location: {
    type: { type: String, default: "Point" },
    coordinates: [Number],
  },
  status: { type: String, default: "offline" },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  paramedic: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  lastSeen: { type: Date, default: null },
});
vehicleSchema.index({ location: "2dsphere" });

const User = mongoose.models.User || mongoose.model("User", userSchema);
const Vehicle = mongoose.models.Vehicle || mongoose.model("Vehicle", vehicleSchema);

async function upsertUser(first, last, email, role) {
  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`  ~ user exists: ${email}`);
    return existing;
  }
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(SIM_PASSWORD, salt);
  const user = await User.create({ firstName: first, lastName: last, email, password: hash, role });
  console.log(`  + created ${role}: ${email} (${user._id})`);
  return user;
}

async function upsertVehicle(vin, coords, paramedicId) {
  const existing = await Vehicle.findOne({ vin });
  if (existing) {
    await Vehicle.updateOne(
      { vin },
      { $set: { paramedic: paramedicId, status: "offline", driver: null, location: { type: "Point", coordinates: coords } } }
    );
    console.log(`  ~ vehicle exists, updated: ${vin}`);
    return existing;
  }
  const vehicle = await Vehicle.create({
    vin,
    location: { type: "Point", coordinates: coords },
    status: "offline",
    driver: null,
    paramedic: paramedicId,
  });
  console.log(`  + vehicle: ${vin} @ [${coords}]  paramedic: ${paramedicId}`);
  return vehicle;
}

async function main() {
  console.log("=== RescueRush Simulator Seed ===\n");
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB.\n");

  const paramedicIds = [];
  console.log("Creating 10 paramedics...");
  for (let i = 1; i <= 10; i++) {
    const u = await upsertUser(
      "SimPara", String(i),
      `sim_paramedic_${i}${SIM_EMAIL_SUFFIX}`,
      "paramedic"
    );
    paramedicIds.push(u._id);
  }

  console.log("\nCreating 10 drivers...");
  for (let i = 1; i <= 10; i++) {
    await upsertUser(
      "SimDriver", String(i),
      `sim_driver_${i}${SIM_EMAIL_SUFFIX}`,
      "driver"
    );
  }

  console.log("\nCreating 10 vehicles...");
  for (let i = 1; i <= 10; i++) {
    const vin = `simv${String(i).padStart(3, "0")}`;
    await upsertVehicle(vin, LOCATIONS[i - 1].coords, paramedicIds[i - 1]);
  }

  console.log("\n=== Seed complete ===");
  console.log("Driver credentials:   sim_driver_N@sim.rescuerush / Simul@t0r1");
  console.log("Paramedic creds:      sim_paramedic_N@sim.rescuerush / Simul@t0r1");
  console.log("Vehicle VINs:         simv001 – simv010\n");
  console.log("Next: npm run simulate");

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});
