import mongoose from "mongoose";

const Schema = mongoose.Schema;

/**
 * Raw API key format: `rr_<32 random hex chars>`
 * Generated with: crypto.randomBytes(16).toString('hex')
 * Header name: X-API-Key
 */
const apiKeySchema = new Schema({
  companyName:  { type: String, required: true },
  email:        { type: String, required: true },
  keyHash:      { type: String, required: true }, // bcrypt hash of the raw key
  createdAt:    { type: Date, default: Date.now },
  lastUsed:     { type: Date, default: null },
  requestCount: { type: Number, default: 0 },
  active:       { type: Boolean, default: true }
});

export default mongoose.model("ApiKey", apiKeySchema);
