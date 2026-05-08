import { useState, useRef, useEffect } from "react";
import Peer from "peerjs";
import { useAuthContext } from "./useAuthContext";

const PEER_CONFIG = { host: 'localhost', port: 9000, path: '/peerjs' };

const useVideoCall = () => {
    const { user, callSocket: socket } = useAuthContext();
    const [peerId, setPeerId] = useState("");
    const [remotePeerId, setRemotePeerId] = useState(null);
    const [participant, setParticipant] = useState(null);
    const [isIncomingCall, setIsIncomingCall] = useState(false);
    const [incomingCall, setIncomingCall] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isVideoEnabled, setIsVideoEnabled] = useState(true);
    const [isAudioEnabled, setIsAudioEnabled] = useState(true);
    const peerInstance = useRef(null);
    const localStream = useRef(null);
    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);

    useEffect(() => {
        if (!peerInstance.current) {
            const peer = new Peer(undefined, PEER_CONFIG);
            peerInstance.current = peer;

            peer.on("open", (id) => {
                console.log("video peer id", id);
                setPeerId(id);
            });

            peer.on("call", (call) => {
                // Auto-answer observer calls when already in an active call
                if (localStream.current) {
                    call.answer(localStream.current);
                    call.on("stream", () => {});
                } else {
                    setIncomingCall({ call, callerId: call.peer });
                }
            });

            peer.on("error", (err) => console.error("Peer error:", err));
        }

        if (!socket) return;

        socket.on("call_rejected", ({ receiverId }) => {
            alert(`Call rejected by ${receiverId}`);
        });

        socket.on("call_accepted", ({ receiverId, peerId: remPeerId }) => {
            setRemotePeerId(remPeerId);
            initiateCall(remPeerId);
        });

        socket.on("call_request_error", (message) => {
            console.log("call_request_error:", message);
        });

        socket.on("incoming_call", ({ sender, peerId: remPeerId }) => {
            setParticipant(sender);
            setRemotePeerId(remPeerId);
            setIsIncomingCall(true);
        });

        socket.on("call_ended", () => handleCallEnded());

        return () => {
            if (peerInstance.current) {
                peerInstance.current.destroy();
                peerInstance.current = null;
            }
        };
    }, [socket]);

    const attachStream = (ref, stream) => {
        if (ref.current) ref.current.srcObject = stream;
    };

    const handleCallEnded = () => {
        if (localStream.current) {
            localStream.current.getTracks().forEach((t) => t.stop());
            localStream.current = null;
        }
        if (incomingCall?.call) incomingCall.call.close();
        if (peerInstance.current?.connections) {
            Object.values(peerInstance.current.connections).forEach((arr) =>
                arr.forEach((c) => c.close())
            );
        }
        setIsConnected(false);
        setIsIncomingCall(false);
        setRemotePeerId(null);
        setIncomingCall(null);
        setParticipant(null);
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
        if (localVideoRef.current) localVideoRef.current.srcObject = null;
    };

    const acceptIncomingCall = () => {
        socket.emit("accept_call", { senderId: participant._id, peerId });
        navigator.mediaDevices
            .getUserMedia({ audio: true, video: true })
            .then((stream) => {
                localStream.current = stream;
                attachStream(localVideoRef, stream);
                if (incomingCall?.call) {
                    incomingCall.call.answer(stream);
                    incomingCall.call.on("stream", (remoteStream) => {
                        attachStream(remoteVideoRef, remoteStream);
                        setIsConnected(true);
                        setIsIncomingCall(false);
                    });
                    incomingCall.call.on("close", () => {
                        setIsConnected(false);
                        setRemotePeerId("");
                    });
                    incomingCall.call.on("error", () => setIsConnected(false));
                }
            })
            .catch((err) => console.error("Failed to get local stream:", err));
    };

    const rejectIncomingCall = () => {
        socket.emit("reject_call", { senderId: participant._id });
        setIsIncomingCall(false);
        setIsConnected(false);
    };

    const callRequest = (receiverId) => {
        socket.emit("call_request", { receiverId, peerId });
    };

    const initiateCall = (remPeerId) => {
        if (!remPeerId || !peerInstance.current) return;
        navigator.mediaDevices
            .getUserMedia({ audio: true, video: true })
            .then((stream) => {
                localStream.current = stream;
                attachStream(localVideoRef, stream);
                const call = peerInstance.current.call(remPeerId, stream);
                if (call) {
                    call.on("stream", (remoteStream) => {
                        attachStream(remoteVideoRef, remoteStream);
                        setIsConnected(true);
                        setIsIncomingCall(false);
                    });
                    call.on("error", () => setIsConnected(false));
                    call.on("close", () => {
                        setIsConnected(false);
                        setRemotePeerId("");
                    });
                }
            })
            .catch((err) => console.error("Failed to get local stream:", err));
    };

    const endCall = () => {
        socket.emit("end_call", { participant: participant._id, from: user._id });
        handleCallEnded();
    };

    const toggleVideo = () => {
        if (!localStream.current) return;
        localStream.current.getVideoTracks().forEach((t) => { t.enabled = !t.enabled; });
        setIsVideoEnabled((prev) => !prev);
    };

    const toggleAudio = () => {
        if (!localStream.current) return;
        localStream.current.getAudioTracks().forEach((t) => { t.enabled = !t.enabled; });
        setIsAudioEnabled((prev) => !prev);
    };

    return {
        callRequest,
        isIncomingCall,
        rejectIncomingCall,
        acceptIncomingCall,
        participant,
        isConnected,
        endCall,
        localVideoRef,
        remoteVideoRef,
        isVideoEnabled,
        isAudioEnabled,
        toggleVideo,
        toggleAudio,
    };
};

export default useVideoCall;
