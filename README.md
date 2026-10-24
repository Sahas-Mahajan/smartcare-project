# 🏥 SmartCare – IoT-Based Real-Time Health & Fall Monitoring System

[![Node.js](https://img.shields.io/badge/Backend-Node.js%20Express-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/Frontend-React%2019%20Vite-blue.svg)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20Atlas-brightgreen.svg)](https://www.mongodb.com/atlas)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38bdf8.svg)](https://tailwindcss.com/)
[![WebSockets](https://img.shields.io/badge/Real--time-Socket.io-black.svg)](https://socket.io/)
[![Hardware](https://img.shields.io/badge/Hardware-ESP32%20%7C%20MPU6050%20%7C%20MAX30102%20%7C%20NEO--6M-red.svg)](./hardware/docs/PINOUT_MAPPING.md)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)

> **SmartCare** is an end-to-end cyber-physical IoT healthcare platform designed to safeguard elderly and high-risk patients. It pairs an ESP32 wearable device with a cloud-connected Node.js/Socket.io backend and an interactive React web dashboard to deliver real-time vital tracking, instant fall detection, live GPS location mapping, and automated emergency alert dispatch.

---

## 🌟 Key Features

- **🚨 Real-Time Fall Detection:** Tri-axial accelerometer tracking with dual-threshold impact verification ($>3.0g$ spike + stillness analysis).
- **💓 Continuous Vitals Telemetry:** Live optical heart rate monitoring streamed through I2C.
- **📍 Real-Time GPS Tracking:** Live patient coordinate mapping powered by Leaflet and OpenStreetMap.
- **⚡ Zero-Latency WebSocket Updates:** Socket.io room broadcasting updates directly to active caregiver views without browser polling.
- **📧 Emergency Dispatch System:** Automated Nodemailer SMTP emergency emails containing precise Google Maps navigation links upon fall confirmation.
- **🔐 Secure Authentication:** JWT-authenticated caregiver access with OTP-based password recovery.
- **📊 Comprehensive Historical Analytics:** Chart.js telemetry trends for historical analysis and incident reporting.

---

## 🏗️ System Architecture

```text
[ Patient Wearable Unit ]
   ├── ESP32 Microcontroller
   ├── MPU6050 (Tri-axial Accelerometer & Gyroscope)
   ├── MAX30102 (Heart Rate & Pulse Oximeter)
   └── NEO-6M GPS Module
            │ (WiFi / HTTPS POST / Telemetry)
            ▼
[ Cloud Backend (Node.js / Express / Socket.io) ]
            │
            ├── MongoDB Atlas (Telemetry History, Fall Events & Patient Logs)
            ├── Nodemailer (Emergency Email Notifications)
            │ (WebSockets & REST APIs)
            ▼
[ Caregiver Web Application (React / Vite / Tailwind / Leaflet) ]
```

---

## 📁 Repository Structure

```text
Smartcare-Project/
├── backend/                       # Express API, Socket.io Server & MongoDB Models
│   ├── config/                    # Database connection logic
│   ├── controllers/               # Route logic & request handling
│   ├── middleware/                # JWT authentication & validation
│   ├── models/                    # Mongoose Schemas (User, Telemetry, FallEvent)
│   ├── routes/                    # REST API endpoints (/api/auth, /api/telemetry, etc.)
│   ├── scripts/                   # Automated E2E verification & seed scripts
│   ├── services/                  # Email alerting (Nodemailer) & Socket services
│   ├── socket/                    # Socket.io connection handlers
│   └── server.js                  # Main server entrypoint
│
├── frontend/                      # React 19 + Vite Web Application
│   ├── src/                       # Components, Contexts, Pages & Services
│   │   ├── components/            # GpsMap, VitalsCards, Charts, Navbar
│   │   ├── context/               # AuthContext & SocketContext
│   │   └── pages/                 # Dashboard, History, Alerts, Login, Settings
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.js
│
└── hardware/                      # Embedded Firmware & Hardware Schematics
    ├── firmware/                  # ESP32 sketches & configuration templates
    └── docs/                      # Pinout wiring specifications & BOM
```

---

## 🔌 Hardware Setup & Pin Connections

| Module | Sensor Pin | ESP32 GPIO Pin | Protocol | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **MPU6050** | SDA / SCL | GPIO 21 / GPIO 22 | I2C | Impact & Fall Detection |
| **MAX30102** | SDA / SCL | GPIO 21 / GPIO 22 | Shared I2C | Heart Rate & Pulse Monitoring |
| **NEO-6M GPS** | TX / RX | GPIO 16 / GPIO 17 | UART | Latitude & Longitude Telemetry |
| **Buzzer** | (+) | GPIO 25 | Digital OUT | Local Audio Fall Warning |

Detailed wiring specifications are documented in [`hardware/docs/PINOUT_MAPPING.md`](./hardware/docs/PINOUT_MAPPING.md).

---

## 🚀 Quick Start Guide

### 1. Clone the Repository
```bash
git clone https://github.com/Sahas-Mahajan/smartcare-project.git
cd smartcare-project
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Configure your MongoDB URI, JWT_SECRET, and SMTP credentials in .env
npm run dev
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env
# Configure VITE_API_BASE_URL (defaults to http://localhost:5000/api)
npm run dev
```

### 4. Hardware Firmware Setup
1. Navigate to `hardware/firmware/`.
2. Copy `config.example.h` to `config.h`.
3. Input your local Wi-Fi credentials and deployed/local API endpoint.
4. Flash `smartcare_esp32.ino` via Arduino IDE or PlatformIO.

---

## ☁️ Deployment Guide
Full production deployment instructions (MongoDB Atlas + Render Backend + Vercel Frontend) are documented in [`SMARTCARE_GITHUB_DEPLOYMENT_GUIDE.md`](./SMARTCARE_GITHUB_DEPLOYMENT_GUIDE.md).

---

## 📄 License
This project is licensed under the MIT License.
