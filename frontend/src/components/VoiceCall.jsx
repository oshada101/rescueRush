import { useEffect, useRef, useState } from "react";
import Peer from "peerjs";

const PEER_CONFIG = { host: 'localhost', port: 9000, path: '/peerjs' };

const VoiceCall = ({ socket, type, receiverId, isOpen, handleCloseOpen }) => {
    const [peerId, setPeerId] = useState("");
    const [remotePeerId, setRemotePeerId] = useState("");
    const [isConnected, setIsConnected] = useState(null);
    const [isVideoEnabled, setIsVideoEnabled] = useState(true);
    const [isAudioEnabled, setIsAudioEnabled] = useState(true);
    const peerInstance = useRef(null);
    const localStream = useRef(null);
    const remoteVideoRef = useRef(null);
    const localVideoRef = useRef(null);

    useEffect(() => {
        const peer = new Peer(undefined, PEER_CONFIG);
        peerInstance.current = peer;

        peer.on("open", (id) => {
            setPeerId(id);
        });

        peer.on("error", (err) => {
            console.error("Peer error:", err);
        });

        if (socket) {
            socket.on("assign_peer", (remoteId) => {
                setRemotePeerId(remoteId);
                initiateCall(remoteId);
            });

            socket.on("disconnect", () => {
                setIsConnected(false);
                setRemotePeerId("");
                if (peerInstance.current) {
                    peerInstance.current.destroy();
                    peerInstance.current = null;
                    setPeerId("");
                }
            });
        }

        return () => {
            if (peerInstance.current) {
                peerInstance.current.destroy();
                peerInstance.current = null;
            }
            if (socket) {
                socket.off("assign_peer");
                socket.off("disconnect");
            }
        };
    }, [socket]);

    const setupReceiveHandler = (peer) => {
        peer.on("call", (call) => {
            navigator.mediaDevices
                .getUserMedia({ audio: true, video: true })
                .then((stream) => {
                    localStream.current = stream;
                    if (localVideoRef.current) localVideoRef.current.srcObject = stream;
                    call.answer(stream);
                    call.on("stream", (remoteStream) => {
                        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
                        setIsConnected(true);
                        setRemotePeerId(call.peer);
                    });
                    call.on("error", (err) => {
                        console.error("Call error:", err);
                        setIsConnected(false);
                    });
                })
                .catch((err) => {
                    console.error(
                        "Failed to get local stream for answering:",
                        err
                    );
                });
        });
    };

    const initiateCall = (remoteId) => {
        if (!remoteId || !peerInstance.current) {
            console.error("Invalid peer ID or peer instance not ready");
            return;
        }
        navigator.mediaDevices
            .getUserMedia({ audio: true, video: true })
            .then((stream) => {
                localStream.current = stream;
                if (localVideoRef.current) localVideoRef.current.srcObject = stream;
                const call = peerInstance.current.call(remoteId, stream);
                if (call) {
                    call.on("stream", (remoteStream) => {
                        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
                        setIsConnected(true);
                    });
                    call.on("error", (err) => {
                        console.error("Call error:", err);
                        setIsConnected(false);
                    });
                } else {
                    console.error("Failed to initiate call");
                }
            })
            .catch((err) => {
                console.error("Failed to get local stream:", err);
            });
    };

    const startCall = () => {
        if (isConnected) {
            console.error("already connected");
            return;
        }

        if (!socket) {
            console.error("socket is not given");
            return;
        }

        if (!peerInstance.current) {
            // Reinitialize PeerJS if destroyed
            const peer = new Peer();
            peerInstance.current = peer;
            peer.on("open", (id) => {
                setPeerId(id);
                // Register peer with signaling server
                socket.emit("register_peer", { peerId: id, type, receiverId });
                // Setup receive handler
                setupReceiveHandler(peer);
            });
            peer.on("error", (err) => {
                console.error("Peer error:", err);
            });
        } else if (peerId) {
            // Peer already initialized, just register
            socket.emit("register_peer", { peerId, type, receiverId });
            setupReceiveHandler(peerInstance.current);
        } else {
            console.error("Peer ID not yet available");
            alert("Waiting for peer initialization");
            return;
        }
    };

    const endCall = () => {
        if (localStream.current) {
            localStream.current.getTracks().forEach((track) => track.stop());
        }
        setIsConnected(false);
        setRemotePeerId("");
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
        if (localVideoRef.current) localVideoRef.current.srcObject = null;
        if (peerInstance.current) {
            peerInstance.current.destroy();
            peerInstance.current = null;
            setPeerId("");
        }
        if (socket) {
            socket.emit("unregister_peer", {
                type,
                receiverId,
                peerId,
            });
        }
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

    return (
        <div className="absolute h-full w-full z-30 flex items-center justify-center">
            <div
                className="absolute h-full w-full bg-black opacity-20 z-0"
                onClick={handleCloseOpen}
            />
            <div className="relative bg-gray-900 rounded-xl shadow-2xl w-96 z-30 overflow-hidden">
                <div className="relative bg-black" style={{ aspectRatio: "16/9" }}>
                    <video ref={remoteVideoRef} autoPlay className="w-full h-full object-cover" />
                    <div className="absolute bottom-2 right-2 w-24 h-18 rounded overflow-hidden border border-gray-700 bg-black">
                        <video ref={localVideoRef} autoPlay muted className="w-full h-full object-cover" />
                    </div>
                </div>
                <div className="p-4">
                    <p className="text-xs text-gray-500 mb-3 text-center">
                        {isConnected ? "Connected" : remotePeerId ? "Connecting…" : "Ready"}
                    </p>
                    <div className="flex items-center justify-center gap-3">
                        <button
                            onClick={toggleAudio}
                            className="w-10 h-10 rounded-full flex items-center justify-center text-sm"
                            style={{ backgroundColor: isAudioEnabled ? "#374151" : "#DC2626", color: "#fff" }}
                        >
                            {isAudioEnabled ? "🎤" : "🔇"}
                        </button>
                        <button
                            onClick={toggleVideo}
                            className="w-10 h-10 rounded-full flex items-center justify-center text-sm"
                            style={{ backgroundColor: isVideoEnabled ? "#374151" : "#D97706", color: "#fff" }}
                        >
                            {isVideoEnabled ? "📹" : "🚫"}
                        </button>
                        <button
                            onClick={startCall}
                            className="px-4 py-2 rounded-lg text-sm text-white"
                            style={{ backgroundColor: isConnected ? "#6B7280" : "#2563EB" }}
                            disabled={isConnected || !socket}
                        >
                            Call
                        </button>
                        <button
                            onClick={endCall}
                            className="px-4 py-2 rounded-lg text-sm text-white"
                            style={{ backgroundColor: isConnected ? "#DC2626" : "#6B7280" }}
                            disabled={!isConnected}
                        >
                            End
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VoiceCall;
