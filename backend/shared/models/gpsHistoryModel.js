import mongoose from "mongoose";

const Schema = mongoose.Schema;

const gpsHistorySchema = new Schema(
  {
    vehicle: { type: Schema.Types.ObjectId, ref: "Vehicle", required: true },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true } // [lng, lat]
    },
    emergency: { type: Schema.Types.ObjectId, ref: "Emergency", default: null },
    recordedAt: { type: Date, default: Date.now }
  },
  {
    timestamps: false,
    timeseries: {
      timeField: "recordedAt",
      metaField: "vehicle",
      granularity: "seconds"
    },
    expires: "30d"
  }
);

gpsHistorySchema.index({ location: "2dsphere" });
gpsHistorySchema.index({ vehicle: 1, recordedAt: -1 });

export default mongoose.model("GpsHistory", gpsHistorySchema);
