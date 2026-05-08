import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import fs from 'fs';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        VitePWA({
            registerType: "autoUpdate",
            workbox: {
                globPatterns: ["**/*.{js,css,html,ico,svg}"],
                globIgnores: ["**/section3.png", "**/home-background.png", "**/Rectangle*"],
                runtimeCaching: [
                    {
                        urlPattern: /^http:\/\/localhost:4000\/api\/vehicle/,
                        handler: "StaleWhileRevalidate",
                        options: {
                            cacheName: "vehicle-api-cache",
                            expiration: { maxAgeSeconds: 300 },
                        },
                    },
                ],
            },
            manifest: {
                name: "RescueRush Driver",
                short_name: "RR Driver",
                theme_color: "#0A0E1A",
                background_color: "#0A0E1A",
                display: "standalone",
                icons: [
                    {
                        src: "/icon-192.png",
                        sizes: "192x192",
                        type: "image/png",
                    },
                ],
            },
        }),
    ],
    server: {
        cors: false,
        proxy: {
            "/api": "http://localhost:4000",
        },
        // https: {
        //   key: fs.readFileSync(path.resolve(__dirname, '../certs/key.pem')),
        //   cert: fs.readFileSync(path.resolve(__dirname, '../certs/cert.pem')),
        // },
        // host: true,
    },
});
