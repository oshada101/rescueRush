import patientModel from "../../shared/models/patientModel.js";
import VitalsHistory from "../../shared/models/vitalsHistoryModel.js";
import { SetPatientsDetails } from "../PatientSocket.js";
import { computeTriageScore } from "../../TriageAPI/startProtocol.js";

let Eid = null;

//receiving from fleet
const addOtherDetails = async (req, res) => {
    const { emergencyId, patient, paramedicID } = req.body;
    SetPatientsDetails(paramedicID, patient);
    Eid = emergencyId;
    res.json(patient);
};

//updating parameters
const updateDetails = async (req, res) => {
    const { id, pulse, bloodPressure, temperature, recordedBy } = req.body;

    if (isNaN(temperature) || isNaN(pulse)) {
        return res.status(400).json({ error: "Parameters must be numeric" });
    }

    try {
        const updatePatient = await patientModel.findByIdAndUpdate(
            id,
            { $set: { bloodPressure, pulse, temperature } },
            { new: true }
        );

        if (!updatePatient) {
            return res.status(404).json({ error: "Patient not found" });
        }

        await VitalsHistory.create({
            patient: id,
            bloodPressure: bloodPressure ?? null,
            pulse: pulse ?? null,
            temperature: temperature ?? null,
            recordedBy: recordedBy ?? null,
        });

        let triage = null;
        try {
            triage = computeTriageScore({
                breathingRate: 18,
                pulse: Number(pulse),
                consciousness: "alert",
                emergencyType: updatePatient.emergencyType,
            });
        } catch (triageErr) {
            console.error("Triage compute failed:", triageErr.message);
        }

        res.json({ patient: updatePatient, triage });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

//update patient hospital
const updatePatientHospital = async (req, res) => {
    const { Patientid, hospitalid, vin, Token, paramedicId } = req.body;
    try {
        const updatedPatient = await patientModel.findByIdAndUpdate(
            Patientid,
            {
                $set: {
                    hospital: hospitalid,
                },
            },
            { new: true }
        );

        //sending patient details to the driver
        console.log("Sending details to driver788788", Token);
        try {
            const response = await fetch(
                `http://localhost:${process.env.PORT}/api/fleet/patient_hospital`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${Token}`,
                    },
                    body: JSON.stringify({
                        patientId: Patientid,
                        emergencyId: Eid,
                        hospitalId: hospitalid,
                        vin,
                    }),
                }
            );
            if (!response.ok) {
                console.log("Unsuccessful");
                const data = await response.json();
                console.log(data);
            }
        } catch (error) {
            console.error(error);
        }

        res.json(updatedPatient);
    } catch (error) {
        console.error(error);
    }
};

const getVitalsHistory = async (req, res) => {
    const { id } = req.params;
    const limit = parseInt(req.query.limit) || 20;
    try {
        const history = await VitalsHistory.find({ patient: id })
            .sort({ recordedAt: -1 })
            .limit(limit)
            .lean();
        res.json(history);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export { addOtherDetails, updateDetails, updatePatientHospital, getVitalsHistory, Eid };
