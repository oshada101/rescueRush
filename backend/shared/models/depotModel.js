import mongoose from "mongoose";

const Schema = mongoose.Schema;

const depotSchema = new Schema(
    {
        name: { type: String, required: true },
        location: { lat: Number, long: Number },
        city: { type: String, required: true },
        inventory: [{
            itemName:     { type: String, required: true },
            quantity:     { type: Number, required: true, default: 0 },
            minThreshold: { type: Number, default: 0 },
            unit:         { type: String, default: "unit" },
            lastUpdated:  { type: Date, default: Date.now }
        }],
        vehicles: [{ type: Schema.Types.ObjectId, ref: "Vehicle" }],
        manager: { type: Schema.Types.ObjectId, ref: "User", default: null }
    },
    { timestamps: true }
);

export default mongoose.model("Depot", depotSchema);
