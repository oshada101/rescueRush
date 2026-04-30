import User from '../../shared/models/userModel.js'
import Vehicle from '../../VehicleManagement/models/vehicleModel.js'
import jwt from 'jsonwebtoken'

// create a jwt for admin
const createToken = (_id) => {
    return jwt.sign({_id}, process.env.SECRET, {expiresIn: '6h'})
}

export const maintainerLogin = async(req, res) => {
    const { email, password } = req.body

    try { 
        const user = await User.login(email, password)
        console.log(user.role)
        if (user.role !== 'admin' && user.role !== 'maintainer') {
            return res.status(403).json({error: "Permission denied"})
        }

        // create token
        const token = createToken(user._id)

        const safeUser = user.toObject()
        delete safeUser.password

        res.status(200).json({...safeUser, token})
    } catch (error) {
        res.status(400).json({error: error.message})
    }
}

export const registerVehicle = async(req, res) => {
    const {vin, status, location} = req.body

    try {
        const vehicle = await Vehicle.registerVehicle(vin, location, status)

        res.status(200).json({msg: "vehicle is registered"})
    } catch(error) {
        res.status(400).json({error: error.message})
    }
}

export const updateVehicleStatus = async (req, res) => {
    const { vin } = req.params;
    const { status } = req.body;
    const allowed = ["active", "offline", "broken"];
    if (!allowed.includes(status)) {
        return res.status(400).json({ error: "Invalid status. Must be active, offline, or broken." });
    }
    try {
        const vehicle = await Vehicle.findOneAndUpdate({ vin }, { status }, { new: true });
        if (!vehicle) return res.status(404).json({ error: "Vehicle not found" });
        res.status(200).json(vehicle);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};
