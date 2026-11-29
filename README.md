# 🚄 MAHSR Connect — Integrated High-Speed Rail Passenger Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3+-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6.0+-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4+-38B2AC?style=flat&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Official National High-Speed Rail Passenger Intelligence & Autonomous Wayfinding Platform for the Mumbai–Ahmedabad High-Speed Rail (MAHSR) Bullet Train Corridor.**

---

## 🌟 Executive Overview

**MAHSR Connect** is an end-to-end, full-stack digital transit system designed for the **508 km Mumbai–Ahmedabad High-Speed Rail Corridor**. Powered by Japan's E5 Shinkansen technology adapted for India, the system provides zero-friction passenger operations, cryptographic self-ticketing, dynamic biometric gate validation, AI/ML delay forecasting, and synchronized indoor station navigation.

---

## 🚅 Core Modules & Capabilities

### 1. Two-Step Self-Ticketing & Cryptographic Digital Pass
* **Step 1 (Atomic Hold):** `POST /api/bookings` verifies real-time seat availability across all 8 coaches (A to H, 320 seats total) and places a 10-minute hold lock (`SEAT_LOCKS`). Returns a verification token and SMS/WhatsApp demo OTP.
* **Step 2 (HMAC Verification):** `POST /api/bookings/{bid}/confirm` uses timing-safe `hmac.compare_digest` to verify OTP, processes payment, and issues a cryptographically signed HMAC-SHA256 digital boarding pass with a Base64 QR token (`MH...`).
* **Coaching & Blueprint:** Full 8-coach visual layout (Coaches A–B Executive Class, Coaches C–H Standard Class; 10 rows x 4 seats per coach).

### 2. Biometric Gate Turnstile Access Control
* **Turnstile Tap-In (`POST /api/gate/check-in`):** Validates HMAC signature of the digital boarding pass at concourse gates, preventing duplicate scans or counterfeit passes (`status: "CHECKED_IN"`).
* **Turnstile Tap-Out (`POST /api/gate/check-out`):** Validates exit turnstiles upon destination arrival (`status: "COMPLETED"`).

### 3. Synchronized Indoor Station Navigation (Wayfinding)
* **5-Stage Sequential Wayfinding:**
  1. Concourse Rotunda Entry Gate
  2. Biometric Security Screening (Portal B)
  3. High-Speed Platform Level (Platform 01 / 02)
  4. Train Carriage Stopping Zone (Car Alignment Zone A1)
  5. Reserved Seat Alignment
* **Accessibility-First:** Real-time 100% Step-Free accessibility routing toggle for elderly and passengers with reduced mobility.
* **Geofencing (`POST /api/geofence/check`):** 400m Haversine concourse geofence detection automatically engages station check-in.

### 4. Live Telemetry & Real-Time SSE Stream
* **Server-Sent Events (`GET /api/stream/events`):** High-throughput, zero-polling live stream broadcasting train telemetry, platform reassignment overrides, auto-calculated dynamic ETAs, and speed profiles (up to 320 km/h).
* **Real-Time Notification Drawer:** Push alerts with interactive deep links.

### 5. AI / ML Operational Intelligence
* **Delay Regression Engine (`POST /api/ml/predict-delay`):** Evaluates track occupancy ratio, weather severity index, and platform congestion.
* **Passenger Inflow Forecasting (`GET /api/ml/forecast-inflow`):** Hourly crowd and concourse density forecasting.
* **Kalman Filter Telemetry Smoothing (`POST /api/ml/eta`):** 1-D Kalman filter speed estimation for precise sub-minute arrival predictions.

---

## 🎨 MAHSR Brand Identity Palette

* **Crimson Red (`#D32F2F`)**: Primary brand signature, action buttons, bullet train high-speed accent.
* **Obsidian Charcoal (`#1C1C1C`)**: Deep technical backgrounds and control cards.
* **Warm Alabaster (`#F8F0E6`)**: Crisp, glare-free architectural passenger surface.
* **Gold Accent (`#C2A24F`)**: Premium Executive Class badges and verified cryptographic seals.
* **Ruby Red (`#B71C1C`)**: Urgent priority status alerts.
* **Silver Gray (`#AAAAAA`)**: Secondary text, structural borders, and dividers.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, Tailwind CSS, Heroicons SVG, Native Web Audio API |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, Pydantic v2, QRCode (PIL) |
| **Real-Time** | Server-Sent Events (SSE) EventSource Streaming |
| **Deployment** | **Vercel** (Frontend SPA), **Render** (FastAPI Backend) |

---

## 🚀 Quickstart (Local Development)

### 1. Start Backend Server
```bash
# Install Python dependencies
pip install -r requirements.txt

# Run FastAPI backend with live reload
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
API Documentation will be live at: `http://localhost:8000/docs`

### 2. Start Frontend Server
```bash
# Install dependencies
npm install

# Start Vite dev server
npm run dev
```
Application will be live at: `http://localhost:5173`

### 3. Run Automated Test Suite
```bash
# Run all 19 backend endpoint tests and judge simulator hooks
python test_backend.py
```

---

## 🌐 Production Deployment

Refer to [`DEPLOYMENT_GUIDE.md`](./DEPLOYMENT_GUIDE.md) for detailed instructions on deploying:
* **Backend:** One-click deployment to **Render** via `render.yaml` or `Procfile`.
* **Frontend:** Instant global edge deployment to **Vercel** via `vercel.json`.

---

## 📄 License
This project was developed for the MAHSR High-Speed Rail Innovation Track. Released under the MIT License.
