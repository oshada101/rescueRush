import bcrypt from "bcrypt";
import ApiKey from "../../shared/models/apiKeyModel.js";

/**
 * Middleware: validate X-API-Key header against stored bcrypt hashes.
 * On success: attaches req.apiKeyDoc and calls next().
 * On failure: returns 401.
 */
const requireApiKey = async (req, res, next) => {
  const rawKey = req.headers["x-api-key"];

  if (!rawKey) {
    return res.status(401).json({ error: "X-API-Key header required" });
  }

  try {
    // Fetch all active keys — compare via bcrypt (keys are low-volume)
    const keys = await ApiKey.find({ active: true });

    let matchedKey = null;
    for (const keyDoc of keys) {
      const isMatch = await bcrypt.compare(rawKey, keyDoc.keyHash);
      if (isMatch) {
        matchedKey = keyDoc;
        break;
      }
    }

    if (!matchedKey) {
      return res.status(401).json({ error: "Invalid or inactive API key" });
    }

    // Fire-and-forget: update lastUsed and increment requestCount
    ApiKey.findByIdAndUpdate(matchedKey._id, {
      $set: { lastUsed: new Date() },
      $inc: { requestCount: 1 }
    }).catch((err) => {
      console.error("[requireApiKey] Failed to update key usage:", err.message);
    });

    req.apiKeyDoc = matchedKey;
    next();
  } catch (err) {
    console.error("[requireApiKey] Error:", err.message);
    return res.status(500).json({ error: "Internal server error during API key validation" });
  }
};

export default requireApiKey;
