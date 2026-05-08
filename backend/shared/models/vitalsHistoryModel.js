import mongoose from "mongoose";

const Schema = mongoose.Schema;

const vitalsHistorySchema = new Schema({
  patient:       { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  bloodPressure: { type: String, default: null },
  pulse:         { type: Number, default: null },
  temperature:   { type: Number, default: null },
  recordedBy:    { type: Schema.Types.ObjectId, ref: "User", default: null },
  recordedAt:    { type: Date, default: Date.now }
});

vitalsHistorySchema.index({ patient: 1, recordedAt: -1 });

export default mongoose.model("VitalsHistory", vitalsHistorySchema);
