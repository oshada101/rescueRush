import jwt from 'jsonwebtoken';
import { addOtherDetails, updateDetails } from '../PatientManagement/controllers/PatientMangControllers.js';
let connectedClients = {}
let patientData ={}

export const patientSocket = (io) => {
    const ns = io.of('/patient');

    console.log("inside backend socket function");
    ns.use((socket, next) => {
        console.log("inside socket auth");
        const token = socket.handshake.auth?.token || socket.handshake.headers.token
        console.log("inside socket auth",token);
        if (!token) {
            return next(new Error("Authentication error: Token required"));
        }

        try {
            console.log("token try",token);
            console.log(process.env.SECRET)
            const jwtpayload = jwt.verify(token,process.env.SECRET);
            console.log("token try 2 ",jwtpayload);
            socket.userId = jwtpayload._id;
            console.log("token verified");
            console.log(socket.userId);
            console.log("finished socket auth");
            next();
        } catch (err) {
            return next(new Error("Authentication error: Invalid token"));
        }


    });

    ns.on('connection', (socket) => {
        console.log('A user connected:', socket.id);
        connectedClients[socket.userId] = socket.id;

        console.log("saved user");

        socket.on('ClientToSocket', (data) => {

            if(data && data.name === 'patientform')
            {
                console.log('data received');
                ns.to(socket.id).emit('SocketToClient', patientData[socket.userId]);
                console.log('data sent');
            }
        })

        socket.on('disconnect', () => {
          console.log('User disconnected:', socket.id);
          delete connectedClients[socket.userId]
        });

      });
}

export const SetPatientsDetails = (PId, object) => {

    patientData[PId] = object
    console.log("setID", PId, object)
}
