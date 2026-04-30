import { Router } from 'express'
import {addOtherDetails,updateDetails,updatePatientHospital, getVitalsHistory} from '../controllers/PatientMangControllers.js'
import { paramedicLogin, paramedicLogout } from '../controllers/paramedic.js'
import requireVehicle from '../../VehicleManagement/middleware/requireVehicle.js'
import { getHopsitals } from '../controllers/getHospitals.js'
import Hospital from '../../shared/models/hospitalModel.js'
import patientModel from '../../shared/models/patientModel.js'

const router = Router()


//login
router.post('/paramedic_login/',requireVehicle, paramedicLogin)

//logout



//tasks
router.post('/new_patient/',addOtherDetails)
router.post('/patientDetails/',updateDetails)
router.post('/suggestHospitals/',getHopsitals)
router.post('/requestHospitals/',updatePatientHospital)

// vitals history
router.get('/:id/vitals-history', getVitalsHistory)

// filter patients by hospital and/or status
router.get('/', async (req, res) => {
    const { hospital, status } = req.query
    const filter = {}
    if (hospital) filter.hospital = hospital
    if (status) filter.status = status
    try {
        const patients = await patientModel.find(filter).lean()
        res.json(patients)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
})

// update patient status (hospital staff mark-arrived)
router.patch('/:id/status', async (req, res) => {
    const { status } = req.body
    const valid = ["pending", "assigned", "picked", "onway", "done"]
    if (!valid.includes(status)) {
        return res.status(400).json({ error: "Invalid status value" })
    }
    try {
        const patient = await patientModel.updateStatus(req.params.id, status)
        if (!patient) return res.status(404).json({ error: "Patient not found" })
        res.json(patient)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
})

// hospitals list for paramedic recommendation panel
router.get('/hospitals', async (req, res) => {
    try {
        const hospitals = await Hospital.find({}, {
            name: 1, city: 1, location: 1,
            availableBeds: 1, totalBeds: 1,
            availableICU: 1, totalICU: 1,
            Emergency_Unit: 1, incomingPatients: 1
        }).lean();
        res.json(hospitals);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
})

export default router
