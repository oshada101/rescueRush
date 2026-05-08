import Patient from "../../shared/models/patientModel.js";
import Emergency from "../../shared/models/emergencyModel.js";

import FleetManager from "../FleetManager.js";
import Hospital from "../../shared/models/hospitalModel.js";
import { redisClient } from "../../shared/redis.js";

export const makeNewEmergency = async (req, res) => {
    const fleetManager = FleetManager.getInstance();

    // make a new emergency
    const user = req.user;
    const {
        emergencyType,
        location,
        patients: patientsData,
        caller,
        details,
    } = req.body;

    // validate patient data
    if (!patientsData) {
        return res.status(400).json({ error: "Must include patient details" });
    }

    try {
        // add each patient data to the database
        let patients = [];
        for await (const data of patientsData) {
            const patient = await Patient.createNew(
                data.name,
                data.age,
                data.emergencyType,
                data.details
            );
            patients.push(patient._id);
        }

        // create a new emergency in the database
        let emergency = await Emergency.createNew(
            caller,
            emergencyType,
            user._id,
            patients,
            location,
            details
        );
        emergency = await emergency.populate([
            { path: "patients", model: "Patient" },
            {
                path: "callOp",
                model: "User",
                select: "firstName lastName email profileImage",
            },
        ]);

        await fleetManager.addEmergency(emergency); // add to emergency to the fleetmanager
        res.status(200).json(emergency);

        // Non-blocking mass casualty detection — 3+ emergencies within 500m in 5 minutes
        ;(async () => {
            try {
                const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
                const nearby = await Emergency.findNearbyRecent(
                    emergency.location,
                    500,
                    fiveMinutesAgo
                ).then(results => results.filter(e => e._id.toString() !== emergency._id.toString()))

                if (nearby.length >= 2) { // 2 others + this one = 3 total
                    const epicenter = emergency.location.coordinates // [lng, lat]
                    redisClient.publish('fleet:events', JSON.stringify({
                        type: 'mass_casualty',
                        emergencies: [emergency._id.toString(), ...nearby.map(e => e._id.toString())],
                        epicenter: { lat: epicenter[1], lng: epicenter[0] }
                    }))
                }
            } catch (mcErr) {
                console.error('[MassCasualty] detection error:', mcErr.message)
            }
        })()
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};


// handle hospital selection request from the patient management system 
export const handlePatientHospitalSelection = async (req, res) => {
    const fleetManager = FleetManager.getInstance()  

    const vehicle = req.vehicle
    const { hospitalId, emergencyId, patientId } = req.body

    // get hospital details
    const hospital = await Hospital.findById(hospitalId) // get from the database 

    // if hospital doesn't exist in the database send error response 
    if (!hospital) {
        return res.status(400).json({error: "hospital doesn't exist"})  
    }
    
    console.log(hospitalId, emergencyId, patientId, hospital, vehicle)
    // send hospital data to the fleet manager 
    try {
        await fleetManager.handlePatientHospital(vehicle, emergencyId, patientId, hospital)
    } catch (error) {
        return res.status(400).json({error: error.message})
    }

    return res.status(200).json({message: "hospital added successfully"}) // successful message 
}
