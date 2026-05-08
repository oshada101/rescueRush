import Depot from "../models/depotModel.js";

export const listDepots = async (req, res) => {
    try {
        const depots = await Depot.find()
            .populate("vehicles", "vin status lastSeen")
            .populate("manager", "name email");
        res.status(200).json(depots);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const getDepot = async (req, res) => {
    try {
        const depot = await Depot.findById(req.params.id)
            .populate("vehicles", "vin status lastSeen inventory driver")
            .populate("manager", "name email");
        if (!depot) return res.status(404).json({ error: "Depot not found" });
        res.status(200).json(depot);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
