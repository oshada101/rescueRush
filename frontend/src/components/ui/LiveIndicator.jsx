/**
 * LiveIndicator — pulsing dot showing socket connection status.
 * Props:
 *   connected: Boolean
 *   label?: String (optional label text)
 */
const LiveIndicator = ({ connected, label }) => {
    return (
        <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
                {connected && (
                    <span
                        className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                        style={{ backgroundColor: "#00C853" }}
                    />
                )}
                <span
                    className="relative inline-flex rounded-full h-2.5 w-2.5"
                    style={{
                        backgroundColor: connected ? "#00C853" : "#FF3B3B",
                    }}
                />
            </span>
            {label && (
                <span
                    className="text-xs font-medium"
                    style={{ color: connected ? "#00C853" : "#FF3B3B" }}
                >
                    {label}
                </span>
            )}
        </div>
    );
};

export default LiveIndicator;
