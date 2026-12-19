<div align="center">
  <img src="public/logo.png" alt="SiloGuard Logo" width="150" />

  <h1>SiloGuard</h1>
  <p><strong>Smart Rice Storage IoT Monitoring &amp; Automated Mold-Prevention Platform</strong></p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=000" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=fff" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=fff" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/Supabase-Realtime-3ECF8E?style=flat-square&logo=supabase&logoColor=000" alt="Supabase Realtime" />
    <img src="https://img.shields.io/badge/ESP32-C%2B%2B%20%2F%20Arduino-E7352C?style=flat-square&logo=espressif&logoColor=fff" alt="ESP32" />
    <img src="https://img.shields.io/badge/Recharts-3-22B5BF?style=flat-square" alt="Recharts 3" />
  </p>
</div>

---

## Overview

Post-harvest rice spoilage in storage silos is primarily driven by undetected spikes in grain moisture, ambient humidity, temperature, and microbial off-gassing. **SiloGuard** is an end-to-end IoT monitoring and control platform that bridges an **ESP32 edge sensor node**, a **Supabase PostgreSQL + Realtime cloud backend**, and a **React 19 operations dashboard** to detect mold-prone conditions early and mitigate them automatically.

The ESP32 continuously samples environmental and grain telemetry, computes a weighted **Mold Risk Index (MRI)** on-device, triggers closed-loop ventilation and audible alarms when thresholds are exceeded, and streams telemetry and risk alerts to the web dashboard in real time while accepting remote operator overrides.

---

## Dashboard Preview

<div align="center">
  <img src="docs/dashboard-preview.png" alt="SiloGuard Real-Time IoT Dashboard" width="100%" />
  <p><em>SiloGuard web dashboard rendered with representative mockup telemetry: 57% Moderate Mold Risk Index with autonomous ventilation fan engaged, live 30-point stream, 1-hour historical recovery curve, and severity-tagged risk alerts.</em></p>
</div>

---

## Key Engineering Highlights

- **Full-Stack IoT Telemetry Pipeline**: Bidirectional cloud loop from ESP32 HTTPS REST calls into Supabase PostgreSQL, pushed to browser clients via `postgres_changes` WebSocket subscriptions (`10 events/sec` throttle).
- **Edge-Computed Mold Risk Index (MRI)**: Multi-factor normalized scoring algorithm combining temperature, relative humidity, and capacitive grain moisture directly on the microcontroller for zero-latency protection even if cloud connectivity drops.
- **Autonomous & Remote Actuator Control**: Supports both **Auto Mode** (closed-loop fan & buzzer control on the ESP32) and **Manual Override** from the dashboard, implemented with optimistic UI updates and automatic state rollback on write errors.
- **Real-Time & Historical Analytics**: Dual Recharts visualizations pairing a rolling 30-point live telemetry feed with selectable historical windows (`1 Hour`, `6 Hours`, `12 Hours`, `24 Hours`) and dynamic time-domain scaling.
- **Event-Driven Alerting**: Detects sudden moisture deltas (`>= 3%`), MQ135 gas spikes, and MRI threshold crossings, persisting structured events to Postgres and surfacing live severity-styled toast notifications (`LOW`, `MODERATE`, `HIGH` / `CRITICAL`).
- **Non-Blocking Embedded Firmware**: Cooperative `millis()` task scheduler on the ESP32 decoupling 2-second sensor acquisition, 2-second realtime sync, 3-second actuator polling, 5-minute archival logging, and automatic Wi-Fi recovery.

---

## System Architecture

```mermaid
flowchart LR
  subgraph Edge["ESP32 Edge Node (esp32/esp32code.ino)"]
    S["Sensors<br/>DHT11 · MQ135 · Moisture"] --> MCU["ESP32 Controller<br/>MRI Engine &amp; Scheduler"]
    MCU --> ACT["Actuators<br/>Ventilation Fan · Buzzer"]
  end

  subgraph Cloud["Supabase Backend (PostgreSQL + Realtime)"]
    DB[("Tables<br/>current_sensor_data<br/>sensor_logs · alerts<br/>mold_risk_logs · actuator_states")]
    RT["Supabase Realtime<br/>postgres_changes"]
    DB --> RT
  end

  subgraph Web["React 19 + Vite Web Dashboard"]
    HOOK["useSiloGuardData Hook<br/>State · Subscriptions · Optimistic Updates"]
    UI["Dashboard UI<br/>KPI Cards · Risk Gauge · Charts · Controls · Alerts"]
    HOOK <--> UI
  end

  MCU -- "HTTPS PATCH / POST (2s / 5m / events)" --> DB
  DB -- "HTTPS GET actuator_states (3s)" --> MCU
  RT -- "WebSocket Push" --> HOOK
  HOOK -- "Actuator Overrides &amp; History Queries" --> DB
```

---

## Mold Risk Index (MRI) & Automation Logic

On every 2-second sampling cycle, the ESP32 normalizes sensor readings and evaluates a weighted risk score emphasizing grain moisture as the primary driver of fungal growth:

```text
T_norm  = Temperature / 40.0
RH_norm = Humidity / 90.0
MC_norm = clamp((4095 - ADC_moisture) / (4095 - 3000), 0.0, 1.0)

MRI = (0.20 × T_norm) + (0.30 × RH_norm) + (0.50 × MC_norm)
```

| Risk Level | MRI Range | Auto Ventilation Fan | Auto Alarm Buzzer | Alert Trigger |
| :--- | :--- | :--- | :--- | :--- |
| **LOW** | `< 0.40` | OFF *(unless MQ135 > 2500)* | OFF | None |
| **MODERATE** | `0.40 – 0.69` | **ON** | OFF | Warning alert when MRI `>= 0.55` |
| **CRITICAL** | `>= 0.70` | **ON** | **ON** | High-severity alert & risk log |

Additional anomaly detectors independently log events when grain moisture jumps by `>= 3%` between cycles or MQ135 gas readings reach `>= 3200` (12-bit ADC).

---

## Hardware Configuration (ESP32)

| Component | ESP32 Pin | Interface | Purpose |
| :--- | :--- | :--- | :--- |
| **DHT11** | `GPIO 4` | Digital | Ambient silo temperature (°C) & relative humidity (%) |
| **MQ135 Gas Sensor** | `GPIO 33` | 12-bit ADC (`ADC_11db`) | Air quality & spoilage/fermentation gas detection |
| **Grain Moisture Sensor** | `GPIO 34` | 12-bit ADC (`ADC_11db`) | Rice moisture percentage (`0–100%` mapped & clamped) |
| **Ventilation Fan** | `GPIO 23` | Digital Output | Automated/manual airflow & moisture mitigation |
| **Alarm Buzzer** | `GPIO 22` | Digital Output | Audible alert during critical mold-risk conditions |

**Task Cadence**: Sensor read + MRI + auto control (`2s`) · Realtime state sync (`2s`) · Cloud actuator poll (`3s`) · Historical log insert (`5m`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, Recharts 3, Lucide React |
| **Backend / Data** | Supabase (PostgreSQL, PostgREST API, Realtime WebSockets) |
| **Embedded / IoT** | ESP32 (Arduino C++), `WiFiClientSecure`, `HTTPClient`, `ArduinoJson`, `DHT` |
| **Tooling** | ESLint 10, Vite React & Tailwind plugins |

---

## Database Schema (Supabase)

SiloGuard interacts with five PostgreSQL tables exposed via Supabase REST & Realtime:

| Table | Role |
| :--- | :--- |
| `current_sensor_data` | Single-row live snapshot (`id = 1`) updated every 2s via `PATCH`; subscribed by the dashboard |
| `sensor_logs` | Time-series historical archive written every 5 minutes and queried across `1h–24h` windows |
| `actuator_states` | Shared control state (`auto_mode`, `fan`, `buzzer`) written by the UI and polled by the ESP32 |
| `alerts` | Event log (`title`, `message`, `severity`, `created_at`) powering the Risk Events panel and live toasts |
| `mold_risk_logs` | Snapshots captured whenever moisture deltas, gas spikes, or MRI thresholds trigger |

---

## Project Structure

```text
siloguard/
├── docs/
│   └── dashboard-preview.png      # Full-page UI preview with mockup telemetry
├── esp32/
│   └── esp32code.ino              # ESP32 firmware: sensors, MRI engine, actuators, REST sync
├── public/
│   └── logo.png                   # SiloGuard brand icon
├── src/
│   ├── components/
│   │   ├── ActuatorControls.jsx   # Auto Mode / Fan / Buzzer toggles with auto-mode lock
│   │   ├── AlertsPanel.jsx        # Severity-styled Risk Events feed
│   │   ├── Charts.jsx             # Reusable Recharts multi-series line chart
│   │   ├── Navbar.jsx             # Brand header, live connection indicator, clock
│   │   ├── RiskGauge.jsx          # Animated SVG semi-circular Mold Risk Index gauge
│   │   ├── SensorCard.jsx         # Glassmorphic KPI card with status badges & timestamps
│   │   ├── Skeleton.jsx           # Loading skeleton cards
│   │   └── Toast.jsx              # Realtime floating alert notification
│   ├── hooks/
│   │   └── useSiloGuardData.js    # Data fetching, Realtime channels, optimistic mutations
│   ├── lib/
│   │   └── supabase.js            # Supabase client initialization & config guard
│   ├── utils/
│   │   └── formatters.js          # Date/time formatting, MRI normalization, severity styles
│   ├── App.jsx                    # Dashboard layout & state orchestration
│   ├── index.css                  # Tailwind CSS 4 theme & animations
│   └── main.jsx                   # React root entry point
├── .env.example                   # Environment variable template
├── package.json
└── vite.config.js
```

---

## Getting Started

### 1. Web Dashboard Setup

**Prerequisites**: Node.js `>= 18` and a Supabase project with the schema tables and Realtime enabled for `current_sensor_data` and `alerts`.

```bash
# Clone the repository
git clone https://github.com/loki-099/siloguard.git
cd siloguard

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
```

Update `.env` with your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Run the development server or create a production build:

```bash
npm run dev      # Start local Vite dev server
npm run build    # Build optimized production bundle
npm run preview  # Preview production build locally
npm run lint     # Run ESLint checks
```

### 2. ESP32 Firmware Setup

1. Open [`esp32/esp32code.ino`](esp32/esp32code.ino) in the Arduino IDE (with the **ESP32 board package** installed).
2. Install required libraries via Library Manager:
   - `ArduinoJson`
   - `DHT sensor library` (Adafruit)
3. Update `ssid`, `password`, `SUPABASE_URL`, and `SUPABASE_KEY` to match your network and Supabase project.
4. Select your ESP32 board & COM port, then flash at `115200` baud.

> **Production Security Note**: For production deployments, rotate keys out of source files, restrict Supabase table access with Row-Level Security (RLS) policies, and enable TLS certificate pinning on the ESP32 instead of `client.setInsecure()`.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Launches Vite development server with HMR |
| `npm run build` | Bundles the application for production into `dist/` |
| `npm run preview` | Serves the production build locally for verification |
| `npm run lint` | Runs ESLint across the project |
