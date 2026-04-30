export const colors = {
    emergency: { red: '#FF3B3B', orange: '#FF8C00', yellow: '#FFD700', green: '#00C853' },
    triage:    { RED: '#FF3B3B', YELLOW: '#FFD700', GREEN: '#00C853', BLACK: '#1F2937' },
    surface:   { dark: '#0A0E1A', card: '#111827', border: '#1F2937', hover: '#1E2736' },
    text:      { primary: '#F9FAFB', secondary: '#9CA3AF', muted: '#4B5563' },
    accent:    { blue: '#3B82F6', purple: '#8B5CF6' },
    status: {
        active:   '#00C853',
        working:  '#FF8C00',
        offline:  '#4B5563',
        broken:   '#FF3B3B'
    }
};

export const mapTiles = {
    dark:     'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    standard: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
};
