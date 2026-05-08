/** @type {import('tailwindcss').Config} */
// Note: project uses Tailwind v4 (@tailwindcss/vite).
// Token colors are registered via @theme in src/index.css.
// This file documents the token mapping for reference.
export default {
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
    theme: {
        extend: {
            colors: {
                surface: {
                    dark:   "#0A0E1A",
                    card:   "#111827",
                    border: "#1F2937",
                    hover:  "#1E2736",
                },
                accent: {
                    blue:   "#3B82F6",
                    purple: "#8B5CF6",
                },
            },
        },
    },
    plugins: [],
};
