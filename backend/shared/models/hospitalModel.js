import mongoose from "mongoose"


const Schema = mongoose.Schema

const hospitalSchema = new Schema ({
    location: {
        lat: {
            type: Number,
            required: true,
        },
        long: {
            type: Number,
            required: true,
        }
    },
    name: {
        type: String,
        required: true
    },

    city:{
        type: String,
        required: true,
        default:null
    },

    totalBeds:        { type: Number, default: 0 },
    availableBeds:    { type: Number, default: 0 },
    totalICU:         { type: Number, default: 0 },
    availableICU:     { type: Number, default: 0 },
    incomingPatients: { type: Number, default: 0 },
    capacityHistory:  [{ beds: Number, icu: Number, recordedAt: { type: Date, default: Date.now } }],

    Emergency_Unit:{
        type:Boolean,
        required: true,
        default:false
    },
    user_id: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        default:null
    },

},{timestamps:true})


hospitalSchema.statics.createNew = async function(location, name, city, availableBeds, availableICU, Emergency_Unit, user_id){
    // validation
    if(!location || !name || !Emergency_Unit || !user_id || !city){
        throw Error ('All field must be fill');
    }

    //check the data type of Emergency_Unit
    if (typeof Emergency_Unit === 'boolean') {
        console.log("Valid data type");
    } else {
        console.log("Invalid data type");
    }

    const hospital = await this.create({
        location,
        name,
        city,
        availableBeds: availableBeds || 0,
        availableICU: availableICU || 0,
        Emergency_Unit,
        user_id
    })
    return hospital
}

hospitalSchema.statics.updateCapacity = async function(hospitalId, { availableBeds, availableICU }) {
    const hospital = await this.findByIdAndUpdate(
        hospitalId,
        {
            $set: { availableBeds, availableICU },
            $push: {
                capacityHistory: {
                    beds: availableBeds,
                    icu: availableICU,
                    recordedAt: new Date()
                }
            }
        },
        { new: true }
    )
    if (!hospital) {
        throw new Error('Hospital not found')
    }
    return hospital
}

export default mongoose.model("Hospital", hospitalSchema)
