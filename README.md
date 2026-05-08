# RescueRush

**Real-time ambulance dispatch, fleet tracking, and hospital coordination platform.**

**[Project Page](https://oshada.dev/projects/rescue-rush)**

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Setup](#setup)
- [Commands](#commands)

---

## Overview

RescueRush is an ambulance management and emergency response system built for government and private hospitals. It handles real-time dispatch, GPS fleet tracking, patient data handoff to hospitals, and resource management — from the moment a patient calls to arrival at the right facility.

**Emergency flow:**

```
Patient calls → Call operator dispatches nearest ambulance
             → Paramedic records patient data en route
             → System recommends best hospital by condition
             → Hospital staff receives data before arrival
             → Ambulance marked available on completion
```

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Backend | Node.js, Express, MongoDB, Mongoose |
| Real-time | WebSocket (ws), Socket.io |
| Frontend | React 19, Vite, Tailwind CSS |
| Maps | Leaflet, react-leaflet |
| Voice | PeerJS (WebRTC) |
| Auth | JWT |
| Reports | jsPDF |

---

## Architecture

### Backend

`server.js` starts **6 servers**:

| Port | Purpose |
|------|---------|
| 4000 | Main REST API + MongoDB |
| 4500 | Fleet Management WebSocket |
| 4444 | Call/Dispatch WebSocket |
| 4600 | Patient Management Socket.io |
| 4700 | Chat Service Socket.io |
| 4400 | Call Operator WebSocket (legacy) |

Feature modules:

```
backend/
├── FleetManagement/        # Fleet state, ongoing emergencies
├── VehicleManagement/      # Vehicle records, GPS tracking
├── PatientManagement/      # Patient records, paramedic chat
├── CallOperatorManagement/ # Dispatch center
├── HospitalManagement/     # Hospital coordination
├── ResourcesManagement/    # Staff/equipment scheduling
├── admin/                  # Admin operations
└── shared/                 # Models, auth middleware, call socket
```

> `vehicleModel.js` lives at `backend/VehicleManagement/models/vehicleModel.js`, not in `shared/`.

### Frontend

Context API for global state (no Redux): `AuthContext`, `VehicleContext`, `PatientContext`, `HospitalContext`, `CallopContext`.

| Role | Dashboard |
|------|-----------|
| Admin | Fleet overview, user management |
| CallOperator | Emergency dispatch, live map |
| Driver | Navigation, trip status |
| Paramedic | Patient intake, hospital selection |
| HospitalStaff | Incoming patient data |
| ResourcesManager | Scheduling, inventory |
| CommandCenter | System-wide view |
| Patient | Status tracking |

---

## Setup

**Prerequisites:** Node.js 18+, MongoDB

### 1. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
MONGO_URI=mongodb://...
PORT=4000
SECRET=your_jwt_secret
```

```bash
npm run dev
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev   # → http://localhost:5173
```

Frontend proxies `/api` → `http://localhost:4000`.

---

## Commands

```bash
# Backend
cd backend && npm run dev       # nodemon — starts all ports

# Frontend
cd frontend && npm run dev      # Vite dev server, port 5173
cd frontend && npm run build    # production build
cd frontend && npm run lint     # ESLint
```
