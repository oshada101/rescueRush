import Patient from "../shared/models/patientModel.js";

class OngoingEmergency {
    constructor(emergency, nearbyVehicleList) {
        this.id = emergency._id;
        this.emergency = emergency;
        this.status = "pending";
        this.nearbyVehiclesList = nearbyVehicleList;
        this.vehicleRequestStatus = {};
    }

    getNextNearVehicleId() {
        // send the next vehicle id or undefined if there are no vehicles nearby
        return this.nearbyVehiclesList.shift();
    }

    async assignVehicle(vehicleId) {
        const unassignedPatients = this.emergency.patients.filter(
            (p) => !p.vehicle
        );

        // check if there are unassigned patients
        if (!unassignedPatients.length) {
            throw new Error("All patients have been assigned vehicles");
        }

        // assign vehicle to a patient
        const patient = unassignedPatients[0];
        const updatedPatient = await Patient.updateVehicle(
            patient._id,
            vehicleId
        );
        this.emergency.patients.find((p) => p._id === patient._id).vehicle =
            vehicleId;
        this.vehicleRequestStatus[vehicleId] = "assigned";

        if (this.arePatientsAssigned()) this.status = "assigned";

        return patient;
    }

    async updatePatientStatus(patientId, status) {
        const patient = this.emergency.patients.find(
            (obj) => obj._id == patientId
        );
        if (!patient) {
            throw new Error("patient can't be found:", patientId);
        }

        await Patient.updateStatus(patient._id, status);
        patient.status = status // update the this.emergency.patients
    }

    // check if all patients has a vehicle
    arePatientsAssigned() {
        return this.emergency.patients.filter((p) => !p.vehicle).length === 0;
    }

    // return boolean if all the patients are assigned to a vehicle
    isAssigned() {
        return this.status == "assigned";
    }

    addRequestedVehicle(vehicleId) {
        this.vehicleRequestStatus[vehicleId] = "pending";
    }

    // return pending vehicle list
    getPendingVehicles() {
        return Object.keys(this.vehicleRequestStatus).filter(
            (vehicleId) => this.vehicleRequestStatus[vehicleId] === "pending"
        );
    }

    // cancel vehicle requests
    async cancelVehicleRequest(vehicleId) {
        // check if vehicleId is in the vehicleRequestStatus
        if (!this.vehicleRequestStatus[vehicleId]) {
            throw new Error("hasn't send request to vehicle: ", vehicleId);
        }

        // update vehicle request status
        this.vehicleRequestStatus[vehicleId] = "cancel";

        // if this vehicle was assigned to a patient, clear it so the next vehicle can accept
        const vehicleIdStr = vehicleId.toString();
        const patient = this.emergency.patients.find(
            (p) => p.vehicle && p.vehicle.toString() === vehicleIdStr
        );
        if (patient) {
            patient.vehicle = null;
            if (this.status === "assigned") this.status = "pending";
            await Patient.findByIdAndUpdate(patient._id, {
                $unset: { vehicle: 1 },
                $set: { status: "pending" },
            });
        }
    }

    // add hospita id to a patient 
    async addHospital(patientId, hospitalId) {
        // get paitent
        const idStr = patientId.toString(); // change id to string 
        const patient = this.emergency.patients.find(
            (p) => p._id.toString() === idStr
        );
    
        // check if patient exist 
        if (!patient) {
            throw new Error(`Patient with ID ${patientId} can't be found`);
        }
    
        // update the patient hospital
        patient.hospital = hospitalId;
        await this.updatePatientStatus(patientId, "onway")
    }

    isDone() {
        const remaining = this.emergency.patients.find((p) => p.status !== "done")
        return remaining == null
    } 

    updateStatus(status) {
        this.status = status
    }

    getCallopId() {
        return this.emergency.callOp._id
    }

    getInfo() {
        return {
            id: this.id,
            status: this.status,
            vehicleId: this.vehicleId,
            emergency: this.emergency,
        };
    }
}

export default OngoingEmergency;
