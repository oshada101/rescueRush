import { Router } from "express";
import crypto from "crypto";
import bcrypt from "bcrypt";
import requireAuth from "../../shared/middleware/requireAuth.js";
import ApiKey from "../../shared/models/apiKeyModel.js";

const router = Router();

// All routes require admin JWT
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};

router.use(requireAuth);
router.use(requireAdmin);

/**
 * POST /api/admin/triage/keys
 * Body: { companyName, email }
 * Generates a new API key, stores bcrypt hash, returns raw key once.
 */
router.post("/keys", async (req, res) => {
  const { companyName, email } = req.body;

  if (!companyName || !email) {
    return res.status(400).json({ error: "companyName and email are required" });
  }

  try {
    // Generate raw key: rr_<32 hex chars>
    const rawKey = `rr_${crypto.randomBytes(16).toString("hex")}`;

    // Hash for storage
    const BCRYPT_ROUNDS = 10;
    const keyHash = await bcrypt.hash(rawKey, BCRYPT_ROUNDS);

    const keyDoc = await ApiKey.create({
      companyName,
      email,
      keyHash
    });

    // Return raw key exactly once — it cannot be recovered later
    return res.status(201).json({
      apiKey: rawKey,
      id: keyDoc._id.toString(),
      companyName: keyDoc.companyName,
      email: keyDoc.email,
      createdAt: keyDoc.createdAt,
      message: "Store this API key securely — it will not be shown again"
    });
  } catch (err) {
    console.error("[triageAdmin/keys POST] Error:", err.message);
    return res.status(500).json({ error: "Failed to create API key" });
  }
});

/**
 * GET /api/admin/triage/keys
 * Lists all API keys — never returns the raw key or keyHash.
 */
router.get("/keys", async (req, res) => {
  try {
    const keys = await ApiKey.find({})
      .select("-keyHash")
      .sort({ createdAt: -1 })
      .lean();

    return res.json(keys);
  } catch (err) {
    console.error("[triageAdmin/keys GET] Error:", err.message);
    return res.status(500).json({ error: "Failed to fetch API keys" });
  }
});

/**
 * PATCH /api/admin/triage/keys/:id/deactivate
 * Deactivates an API key.
 */
router.patch("/keys/:id/deactivate", async (req, res) => {
  try {
    const keyDoc = await ApiKey.findByIdAndUpdate(
      req.params.id,
      { $set: { active: false } },
      { new: true }
    ).select("-keyHash");

    if (!keyDoc) {
      return res.status(404).json({ error: "API key not found" });
    }

    return res.json({ ok: true, key: keyDoc });
  } catch (err) {
    console.error("[triageAdmin/keys PATCH] Error:", err.message);
    return res.status(500).json({ error: "Failed to deactivate API key" });
  }
});

export default router;
