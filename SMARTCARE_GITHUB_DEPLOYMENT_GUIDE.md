# 📘 SmartCare – Comprehensive GitHub, Deployment & Hardware Documentation Guide

> **Project:** SmartCare – IoT-Based Real-Time Health & Fall Monitoring System  
> **Tech Stack:** ESP32 / IoT Sensors • Node.js / Express / Socket.io • MongoDB Atlas • React / Vite / Tailwind CSS  
> **Target Audience:** Project Reviewers, Recruiters, Examiners, and Team Collaborators  

---

## 📑 Table of Contents
1. [Repository Structure (Monorepo Architecture)](#1-repository-structure-monorepo-architecture)
2. [What to Push vs. What NEVER to Push](#2-what-to-push-vs-what-never-to-push)
3. [The Master `.gitignore` Configuration](#3-the-master-gitignore-configuration)
4. [Hardware Section: What to Include & How to Protect Secrets](#4-hardware-section-what-to-include--how-to-protect-secrets)
5. [Demo Video & Visual Proof in GitHub README](#5-demo-video--visual-proof-in-github-readme)
6. [Complete Step-by-Step Deployment Guide](#6-complete-step-by-step-deployment-guide)
   - [Phase A: Cloud Database (MongoDB Atlas)](#phase-a-cloud-database-mongodb-atlas)
   - [Phase B: Backend & WebSockets (Render / Railway)](#phase-b-backend--websockets-render--railway)
   - [Phase C: Frontend Web Application (Vercel / Netlify)](#phase-c-frontend-web-application-vercel--netlify)
   - [Phase D: Pointing ESP32 Hardware to Live Server](#phase-d-pointing-esp32-hardware-to-live-server)
7. [Recommended GitHub README.md Blueprint](#7-recommended-github-readmemd-blueprint)

---

## 1. Repository Structure (Monorepo Architecture)

For full-stack IoT systems, having a **single consolidated GitHub repository** (monorepo) is the industry standard. It allows reviewers and examiners to evaluate the entire pipeline—from sensor hardware to the cloud backend and UI dashboard—in one place.

### Recommended Directory Layout:
```text
Smartcare-Project/
├── .gitignore                      <-- Master Git ignore for the whole repo
├── README.md                       <-- Main project showcase (Video, Badges, Architecture)
├── backend/                        <-- Node.js / Express API + Socket.io Server
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/                    <-- Test scripts, DB seeders, simulations
│   ├── services/
│   ├── socket/
│   ├── utils/
│   ├── .env.example                <-- Clean template WITHOUT real passwords
│   ├── .gitignore                  <-- Backend specific ignores
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
│
├── frontend/                       <-- React + Vite Dashboard
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example                <-- Template: VITE_API_BASE_URL
│   ├── .gitignore                  <-- Frontend specific ignores
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
└── hardware/                       <-- IoT Hardware & Embedded Firmware
    ├── firmware/
    │   ├── smartcare_esp32.ino     <-- Arduino / PlatformIO sketch
    │   ├── config.example.h        <-- Wi-Fi / API endpoint template
    │   └── libraries_list.txt      <-- Required Arduino libraries & versions
    ├── schematics/
    │   ├── circuit_diagram.png     <-- Visual breadboard / PCB schematic
    │   └── circuit_schematic.pdf   <-- High-res wiring diagram (Fritzing/EasyEDA)
    └── docs/
        ├── PINOUT_MAPPING.md       <-- Pin-by-pin sensor connection table
        └── BOM.md                  <-- Bill of Materials (Sensors, Cost, Specifications)
```

---

## 2. What to Push vs. What NEVER to Push

### ✅ What YOU MUST PUSH to GitHub:

| Category | Files / Folders | Reason |
| :--- | :--- | :--- |
| **Backend Source** | `server.js`, `routes/`, `controllers/`, `models/`, `middleware/`, `services/`, `socket/`, `scripts/` | Core server logic, REST endpoints, and WebSocket events. |
| **Backend Config Templates** | `package.json`, `package-lock.json`, `.env.example` | Specifies exact dependencies and environment keys needed to run the app. |
| **Frontend Source** | `src/`, `public/`, `index.html` | UI components, Leaflet maps, Chart.js telemetry, styling. |
| **Frontend Config** | `package.json`, `package-lock.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js` | Build pipeline and styling rules. |
| **Hardware Firmware** | `.ino` or PlatformIO source files, `config.example.h` | Demonstrates actual embedded firmware logic, fall detection thresholds, sensor reading loops. |
| **Hardware Schematics** | PNG/PDF circuit diagrams, Pinout tables, Bill of Materials | Critical proof that the physical device works as designed. |
| **Documentation & Media** | `README.md`, architecture diagrams, demo GIF/video link | First visual that visitors, evaluators, and recruiters see. |

---

### ❌ What YOU MUST NEVER PUSH (CRITICAL SECURITY):

| Item | Why to Exclude | What Happens If You Push It |
| :--- | :--- | :--- |
| **`.env` (in backend & frontend)** | Contains MongoDB Atlas passwords, JWT Secret, Gmail App Passwords, API tokens. | Bots constantly crawl public GitHub commits. Within minutes, compromised credentials will be abused or databases wiped. |
| **`node_modules/`** | Contains thousands of downloaded external library files (often > 300MB). | Makes repo huge, slow to clone, and can break across operating systems (Windows vs Linux). |
| **`dist/` or `build/`** | Frontend production build artifacts. | Redundant generated code. Cloud deployment platforms (Vercel/Render) build automatically from source. |
| **Hardware Wi-Fi & Passwords** | Private Wi-Fi SSIDs and passwords in Arduino `.ino` files. | Exposes your home or college network credentials. |
| **System & Log Files** | `*.log`, `.DS_Store` (Mac), `Thumbs.db` (Windows), `.vscode/` or `.idea/` workspace files. | Clutters the repository with developer-specific cache files. |

---

## 3. The Master `.gitignore` Configuration

Create a `.gitignore` at the **root** of the repository so Git automatically shields sensitive files:

### Root `.gitignore`:
```gitignore
# ==========================================
# Dependencies & Package Managers
# ==========================================
node_modules/
package-lock.json.bak
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*

# ==========================================
# Environment Variables & Secrets (CRITICAL)
# ==========================================
.env
.env.local
.env.development.local
.env.test.local
.env.production.local
backend/.env
frontend/.env
*.pem
*.key

# ==========================================
# Build Artifacts
# ==========================================
dist/
dist-ssr/
build/
*.tsbuildinfo

# ==========================================
# Operating System & IDE Caches
# ==========================================
.DS_Store
Thumbs.db
Desktop.ini
.vscode/
!.vscode/extensions.json
.idea/
*.swp
*.swo

# ==========================================
# Hardware / Embedded Secrets
# ==========================================
hardware/firmware/config.h
hardware/**/.pio/
hardware/**/.vscode/
```

> 💡 **Golden Rule:** Always commit `.env.example` (with dummy values) and gitignore the real `.env`.

---

## 4. Hardware Section: What to Include & How to Protect Secrets

### ❓ Question: "Does the hardware part also need to be pushed?"
**Answer:** **YES, 100% YES.**  
For an IoT project like SmartCare, omitting the hardware folder makes it look like just another generic web dashboard. The hardware firmware and schematics prove that you built a genuine end-to-end cyber-physical system!

### What to include in the `hardware/` folder:

#### 1. Sensor Firmware (`hardware/firmware/smartcare_esp32.ino`)
Push the code that runs on the ESP32:
- MPU6050 Accelerometer / Gyroscope reading & fall detection threshold calculation ($> 2.5g - 3.0g$).
- MAX30100 / MAX30102 Pulse Oximeter & Heart Rate reading.
- NEO-6M GPS NMEA sentence parsing (`TinyGPS++`).
- HTTP POST / MQTT data transmission payload formatting.

#### 2. Safe Credentials Management for Arduino
**Never** hardcode your Wi-Fi credentials into `smartcare_esp32.ino`. Instead:

1. Create a `config.example.h`:
```cpp
// hardware/firmware/config.example.h
// Rename this file to config.h and fill in your details

#ifndef CONFIG_H
#define CONFIG_H

// Wi-Fi Credentials
const char* WIFI_SSID = "YOUR_WIFI_SSID_HERE";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD_HERE";

// Server API Endpoint
// For local testing: "http://192.168.1.50:5000/api/telemetry"
// For production: "https://your-smartcare-backend.onrender.com/api/telemetry"
const char* API_ENDPOINT = "https://your-smartcare-backend.onrender.com/api/telemetry";

// Device Configuration
const char* DEVICE_ID = "SmartCare_C3_01";

#endif
```

2. Add `hardware/firmware/config.h` to `.gitignore`.
3. In `smartcare_esp32.ino`:
```cpp
#include "config.h"

void setup() {
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    // ...
}
```

#### 3. Circuit Diagrams & Schematics (`hardware/schematics/`)
Include an export of your wiring:
- Export your Fritzing, EasyEDA, or Proteus diagram as `circuit_diagram.png`.
- If you made a physical breadboard or PCB, include a clear photo of the wired hardware (`hardware_prototype.jpg`).

#### 4. Sensor Pinout & Connection Table (`hardware/docs/PINOUT_MAPPING.md`)
| Sensor / Module | Sensor Pin | ESP32 GPIO Pin | Protocol / Description |
| :--- | :--- | :--- | :--- |
| **MPU6050** | VCC | 3.3V | Power |
| **MPU6050** | GND | GND | Ground |
| **MPU6050** | SDA | GPIO 21 | I2C Data |
| **MPU6050** | SCL | GPIO 22 | I2C Clock |
| **MAX30102** | SDA / SCL | GPIO 21 / GPIO 22 | Shared I2C Bus |
| **NEO-6M GPS** | TX | GPIO 16 (RX2) | Hardware Serial UART |
| **NEO-6M GPS** | RX | GPIO 17 (TX2) | Hardware Serial UART |
| **Piezo Buzzer** | (+) | GPIO 25 | Active Low / High Alert Buzzer |
| **Emergency Button** | Pin 1 | GPIO 4 | Hardware Interrupt with Pull-up |

---

## 5. Demo Video & Visual Proof in GitHub README

### ❓ Question: "Do we need to attach demo video with README in GitHub?"
**Answer:** **Yes, it is one of the highest-impact elements of a GitHub repository.**  
Recruiters, examiners, and visitors will rarely clone the repo, flash an ESP32, and start a Node server just to see if your project works. A 30–60 second video or animated preview provides **instant proof** of functionality.

### Recommended Approaches:

#### Option 1: Animated GIF or Short Clip Directly in README (Best for Immediate Attention)
- Record a 15–20 second clip of:
  1. Tilting/dropping the sensor (fall simulation).
  2. The dashboard immediately flashing a RED alert badge with live GPS map coordinates.
  3. The audible buzzer and email alert arrival.
- Convert it to `.gif` (or high-efficiency `.mp4`) and place it directly under the README title banner.
- Size limit tip: Keep GIF under **10MB** to ensure fast loading on mobile and desktop.

#### Option 2: Clickable YouTube / Loom Video Thumbnail (Best for Full Walkthrough)
Embed a thumbnail that links directly to a hosted 2-3 minute YouTube or Loom demonstration:

```markdown
### 🎥 Watch Full Hardware & Dashboard Demonstration (3 Mins)

[![SmartCare Live Demo Video](https://img.youtube.com/vi/YOUR_YOUTUBE_VIDEO_ID/maxresdefault.jpg)](https://www.youtube.com/watch?v=YOUR_YOUTUBE_VIDEO_ID)
```

#### Option 3: GitHub Direct Asset Hosting (No 3rd Party Needed)
1. Go to any GitHub Issue or Pull Request draft on your repository.
2. Drag and drop your `.mp4` or `.webm` video file (up to 100MB).
3. GitHub generates a permanent CDN link:  
   `https://github.com/user/repo/assets/xxxx/video.mp4`
4. Copy that markdown link and paste it into your `README.md`!

---

## 6. Complete Step-by-Step Deployment Guide

Deploying SmartCare consists of 4 clear phases:

```mermaid
flowchart LR
    ESP32[ESP32 Hardware] -->|HTTPS POST| Backend[Node.js Backend on Render]
    Backend <-->|Mongoose URI| DB[(MongoDB Atlas Cloud)]
    Frontend[React Vite UI on Vercel] <-->|REST API + Socket.io| Backend
    User[Doctor / Caregiver] -->|Browser| Frontend
```

---

### Phase A: Cloud Database (MongoDB Atlas)

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) and sign in.
2. Create a **Free Shared Cluster (M0 Sandbox)** in your nearest region (e.g., AWS Mumbai / Frankfurt / N. Virginia).
3. **Database Access:** Create a database user (e.g., `smartcare_admin` with a strong password).
4. **Network Access:** Add IP Address -> Select **`Allow Access from Anywhere` (`0.0.0.0/0`)** so your cloud backend (Render/Railway) can connect.
5. Click **Connect** -> **Drivers** -> Copy the connection string:
   ```text
   mongodb+srv://smartcare_admin:<password>@cluster0.abcde.mongodb.net/smartcare?retryWrites=true&w=majority
   ```

---

### Phase B: Backend & WebSockets (Render or Railway)

The backend uses Express and **Socket.io** (WebSockets). Free platforms like **Render.com** or **Railway.app** support WebSockets natively.

#### Deploying on Render:
1. Push your repository to GitHub.
2. Go to [render.com](https://render.com) and create a **New Web Service**.
3. Connect your GitHub repository.
4. Set the build settings:
   - **Root Directory:** `backend`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
5. Add **Environment Variables** in Render's dashboard:
   - `NODE_ENV`: `production`
   - `PORT`: `10000` (Render assigns automatically, but 10000 is default)
   - `MONGODB_URI`: *Your MongoDB Atlas connection string*
   - `CLIENT_URL`: *Your Vercel frontend URL (e.g. `https://smartcare-health.vercel.app`)*
   - `JWT_SECRET`: *A secure random string (e.g. `c78a9d80f8e12a3b4...`)*
   - `JWT_EXPIRES_IN`: `7d`
   - `ENABLE_EMAIL_ALERTS`: `true`
   - `SMTP_HOST`: `smtp.gmail.com`
   - `SMTP_PORT`: `587`
   - `SMTP_SECURE`: `false`
   - `SMTP_USER`: *your_email@gmail.com*
   - `SMTP_PASS`: *Your Google 16-character App Password*
   - `EMAIL_FROM`: `"SmartCare Emergency Alerts" <your_email@gmail.com>`
   - `ALERT_EMAIL_RECIPIENTS`: *caregiver@gmail.com*
6. Click **Deploy Web Service**.
7. Once deployed, Render gives you a public URL:  
   👉 `https://smartcare-backend.onrender.com`

---

### Phase C: Frontend Web Application (Vercel or Netlify)

Vercel provides the fastest hosting with built-in CDN for React + Vite.

#### Deploying on Vercel:
1. Go to [vercel.com](https://vercel.com) and click **Add New Project**.
2. Import your GitHub repository.
3. Configure the project:
   - **Framework Preset:** `Vite`
   - **Root Directory:** Select `frontend` (Click Edit and select the `frontend` directory).
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add **Environment Variables**:
   - `VITE_API_BASE_URL`: `https://smartcare-backend.onrender.com/api`
5. Click **Deploy**.
6. **Important Fix for React Router Refresh on Vercel:**  
   To prevent 404 errors when refreshing routes like `/dashboard` or `/history`, create a `vercel.json` file inside `frontend/`:
   ```json
   {
     "rewrites": [
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```
7. Vercel provides your live frontend URL:  
   👉 `https://smartcare-health.vercel.app`

> 🔄 **CORS Sync:** Now update `CLIENT_URL` in the Backend Render environment variables to match `https://smartcare-health.vercel.app`, and restart the backend!

---

### Phase D: Pointing ESP32 Hardware to Live Server

Once the backend is live on Render:

1. Open `hardware/firmware/config.h`.
2. Change the API endpoint from local IP to the cloud URL:
   ```cpp
   // Before (Local testing on same Wi-Fi):
   // const char* API_ENDPOINT = "http://192.168.1.100:5000/api/telemetry";

   // After (Live Cloud Production):
   const char* API_ENDPOINT = "https://smartcare-backend.onrender.com/api/telemetry";
   ```
3. Flash the code to your ESP32 using the Arduino IDE or PlatformIO.
4. Now, whenever the ESP32 is powered on (even via portable power bank or mobile hotspot), it pushes vitals directly to the cloud, and your live web dashboard updates in real time!

---

## 7. Recommended GitHub README.md Blueprint

Here is a ready-to-use template for your main repository README:

```markdown
# 🏥 SmartCare – IoT Real-Time Health & Fall Monitoring System

[![Node.js](https://img.shields.io/badge/Backend-Node.js%20Express-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/Frontend-React%2019%20Vite-blue.svg)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20Atlas-brightgreen.svg)](https://www.mongodb.com/atlas)
[![Hardware](https://img.shields.io/badge/Hardware-ESP32%20%7C%20MPU6050%20%7C%20MAX30102-red.svg)](#hardware-architecture)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)

> A smart healthcare wearable system that detects patient falls via tri-axial accelerometer data, monitors real-time heart rate, tracks GPS location, dispatches instant email emergency alerts, and streams live vitals to caregivers via WebSockets.

---

## 📺 Live Demonstration

![SmartCare Real-Time Alert Demonstration](./hardware/docs/smartcare_demo.gif)
*(Click [here](https://youtube.com/...) to watch the full 3-minute physical prototype demo)*

---

## 🌟 Key Features
- **🚨 Instant Fall Detection:** Multi-stage impact detection algorithm running on ESP32 ($>3.0g$ spike + orientation shift).
- **💓 Continuous Heart Rate Monitoring:** Optical pulse readings streamed via I2C to web dashboard.
- **📍 Live GPS Tracking:** Interactive OpenStreetMap/Leaflet integration tracking patient coordinates.
- **⚡ Zero-Latency WebSockets:** Socket.io room broadcasting updates directly to active caregiver views.
- **📧 Automated Emergency Dispatch:** Nodemailer SMTP integration sends alert emails with precise Google Maps link upon fall confirmation.
- **🔐 Secure Authentication:** JWT-based caregiver authentication with OTP password recovery.

---

## 🛠️ System Architecture

```text
[ Patient Wearable Device ]
   ├── ESP32 Microcontroller
   ├── MPU6050 Accelerometer / Gyroscope (Fall Trigger)
   ├── MAX30102 Heart Rate Sensor
   └── NEO-6M GPS Module
            │ (WiFi / HTTPS POST)
            ▼
[ Cloud Backend (Node.js / Express / Socket.io) ]
            │
            ├── MongoDB Atlas (Telemetry History & Patient Logs)
            ├── Nodemailer (Emergency Email Alerts)
            │ (WebSockets / REST)
            ▼
[ Caregiver Web Dashboard (React / Vite / Tailwind / Leaflet) ]
```

---

## 🔌 Hardware Setup & Pin Mapping

| Sensor | ESP32 Pin | Function |
| :--- | :--- | :--- |
| MPU6050 (SDA / SCL) | GPIO 21 / GPIO 22 | Fall & Impact Acceleration |
| MAX30102 (SDA / SCL)| GPIO 21 / GPIO 22 | Vitals & Pulse Measurement |
| NEO-6M GPS (TX / RX)| GPIO 16 / GPIO 17 | Location Telemetry |
| Emergency Buzzer    | GPIO 25           | Audible Warning |

Detailed wiring diagrams and BOM available in [`/hardware`](./hardware).

---

## 🚀 Quick Start (Local Development)

### 1. Clone Repository
```bash
git clone https://github.com/your-username/smartcare-project.git
cd smartcare-project
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and Gmail App credentials
npm run dev
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env
npm run dev
```

---

## 📄 License
This project is licensed under the MIT License.
```

---

## 📌 Summary Checklist Before Pushing

1. [ ] **Verify `.gitignore`** includes `.env` and `node_modules/` in both backend and frontend.
2. [ ] **Create `.env.example`** with placeholder values in backend and frontend.
3. [ ] **Ensure hardware Wi-Fi credentials** are isolated into `config.example.h`.
4. [ ] **Export circuit diagrams** as images into `hardware/schematics/`.
5. [ ] **Prepare a short demo GIF or video link** for the `README.md`.
6. [ ] **Deploy MongoDB Atlas**, then **Render (Backend)**, and finally **Vercel (Frontend)**.
7. [ ] **Test live end-to-end telemetry** from hardware or simulation script to the deployed web dashboard!
