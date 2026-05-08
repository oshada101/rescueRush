import { useEffect, useRef } from "react";
import Peer from "peerjs";
import useVideoCall from "../hooks/useVideoCall";

const PEER_CONFIG = { host: 'localhost', port: 9000, path: '/peerjs' };

/**
 * Observer panel — command center receive-only view.
 * Creates its own Peer, calls remotePeerId, displays the remote stream.
 */
export function VideoObserverPanel({ remotePeerId, onClose }) {
    const remoteVideoRef = useRef(null);
    const peerRef = useRef(null);

    useEffect(() => {
        if (!remotePeerId) return;

        const peer = new Peer(undefined, PEER_CONFIG);
        peerRef.current = peer;

        peer.on("open", () => {
            const call = peer.call(remotePeerId, new MediaStream());
            if (!call) return;
            call.on("stream", (stream) => {
                if (remoteVideoRef.current) remoteVideoRef.current.srcObject = stream;
            });
        });

        peer.on("error", (err) => console.error("[VideoObserver] Peer error:", err));

        return () => {
            peer.destroy();
            peerRef.current = null;
            if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
        };
    }, [remotePeerId]);

    return (
        <div className="relative rounded-lg overflow-hidden" style={{ backgroundColor: "#0A0E1A", border: "1px solid #1F2937" }}>
            <video
                ref={remoteVideoRef}
                autoPlay
                className="w-full block"
                style={{ minHeight: "160px", backgroundColor: "#000" }}
            />
            <div
                className="absolute top-2 left-2 px-2 py-0.5 rounded text-xs font-semibold"
                style={{ backgroundColor: "rgba(59,130,246,0.85)", color: "#fff" }}
            >
                Live Feed
            </div>
            {onClose && (
                <button
                    onClick={onClose}
                    className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded text-xs font-bold"
                    style={{ backgroundColor: "rgba(0,0,0,0.6)", color: "#9CA3AF" }}
                >
                    ✕
                </button>
            )}
        </div>
    );
}

/**
 * Full video call panel — shows local + remote video with controls.
 * Used by paramedic and callop dashboards.
 */
const VideoCallPanel = ({
    isConnected,
    isIncomingCall,
    participant,
    localVideoRef,
    remoteVideoRef,
    isVideoEnabled,
    isAudioEnabled,
    toggleVideo,
    toggleAudio,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    onClose,
}) => {
    return (
        <div
            className="absolute h-full w-full z-30 flex items-center justify-center"
            style={{ top: 0, left: 0 }}
        >
            <div
                className="absolute h-full w-full z-0"
                style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
                onClick={onClose}
            />
            <div
                className="relative z-30 rounded-xl overflow-hidden flex flex-col"
                style={{
                    width: "480px",
                    backgroundColor: "#0A0E1A",
                    border: "1px solid #1F2937",
                    boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
                }}
            >
                {/* Header */}
                <div
                    className="flex items-center justify-between px-4 py-3"
                    style={{ borderBottom: "1px solid #1F2937" }}
                >
                    <div className="flex items-center gap-2">
                        <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: isConnected ? "#00C853" : "#FF8C00" }}
                        />
                        <span className="text-sm font-semibold" style={{ color: "#F9FAFB" }}>
                            {isIncomingCall
                                ? `Incoming call from ${participant?.firstName || "Unknown"}`
                                : isConnected
                                ? "Video Call"
                                : "Connecting…"}
                        </span>
                    </div>
                    {onClose && (
                        <button
                            onClick={onClose}
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-sm"
                            style={{ backgroundColor: "#1F2937", color: "#9CA3AF" }}
                        >
                            ✕
                        </button>
                    )}
                </div>

                {/* Video area */}
                <div className="relative" style={{ backgroundColor: "#000", aspectRatio: "16/9" }}>
                    {/* Remote video (full size) */}
                    <video
                        ref={remoteVideoRef}
                        autoPlay
                        className="w-full h-full object-cover"
                        style={{ display: isConnected ? "block" : "none" }}
                    />

                    {/* Waiting state */}
                    {!isConnected && !isIncomingCall && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="text-center">
                                <div
                                    className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center"
                                    style={{ backgroundColor: "#1F2937" }}
                                >
                                    <span style={{ fontSize: "20px" }}>📹</span>
                                </div>
                                <p className="text-xs" style={{ color: "#4B5563" }}>
                                    Waiting for connection…
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Local video PiP */}
                    <div
                        className="absolute bottom-2 right-2 rounded overflow-hidden"
                        style={{
                            width: "100px",
                            height: "75px",
                            border: "1px solid #1F2937",
                            backgroundColor: "#000",
                        }}
                    >
                        <video
                            ref={localVideoRef}
                            autoPlay
                            muted
                            className="w-full h-full object-cover"
                        />
                        {!isVideoEnabled && (
                            <div
                                className="absolute inset-0 flex items-center justify-center"
                                style={{ backgroundColor: "#111827" }}
                            >
                                <span className="text-xs" style={{ color: "#4B5563" }}>
                                    Cam off
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Controls */}
                <div
                    className="flex items-center justify-center gap-3 px-4 py-4"
                    style={{ borderTop: "1px solid #1F2937" }}
                >
                    {isIncomingCall ? (
                        <>
                            <button
                                onClick={acceptIncomingCall}
                                className="flex-1 py-2.5 rounded-lg text-sm font-bold"
                                style={{ backgroundColor: "#00C853", color: "#fff" }}
                            >
                                Accept
                            </button>
                            <button
                                onClick={rejectIncomingCall}
                                className="flex-1 py-2.5 rounded-lg text-sm font-bold"
                                style={{ backgroundColor: "#FF3B3B", color: "#fff" }}
                            >
                                Reject
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={toggleAudio}
                                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors"
                                style={{
                                    backgroundColor: isAudioEnabled ? "#1F2937" : "#FF3B3B",
                                    color: "#F9FAFB",
                                    border: "1px solid #374151",
                                }}
                                title={isAudioEnabled ? "Mute" : "Unmute"}
                            >
                                {isAudioEnabled ? "🎤" : "🔇"}
                            </button>
                            <button
                                onClick={toggleVideo}
                                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors"
                                style={{
                                    backgroundColor: isVideoEnabled ? "#1F2937" : "#FF8C00",
                                    color: "#F9FAFB",
                                    border: "1px solid #374151",
                                }}
                                title={isVideoEnabled ? "Turn off camera" : "Turn on camera"}
                            >
                                {isVideoEnabled ? "📹" : "🚫"}
                            </button>
                            {isConnected && (
                                <button
                                    onClick={endCall}
                                    className="px-6 py-2.5 rounded-lg text-sm font-bold"
                                    style={{ backgroundColor: "#FF3B3B", color: "#fff" }}
                                >
                                    End
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VideoCallPanel;
