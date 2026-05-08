/**
 * Removes all sim_ users and simv vehicles from MongoDB.
 * Usage: npm run reset
 */

import mongoose from "mongoose";

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error("MONGO_URI not set.");
  process.exit(1);
}

async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;

  const users = await db.collection("users").deleteMany({
    email: { $regex: /@sim\.rescuerush$/ },
  });

  const vehicles = await db.collection("vehicles").deleteMany({
    vin: { $regex: /^simv/ },
  });

  console.log(`Deleted ${users.deletedCount} sim users, ${vehicles.deletedCount} sim vehicles.`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
