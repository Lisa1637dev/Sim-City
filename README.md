<div align="center">
  <h1>🏙️ City Pulse — Sim City</h1>
  <p><strong>A 3D city simulation with real-time data analytics, forecasting, and urban modeling</strong></p>

  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white"/>
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB"/>
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white"/>
  <img src="https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white"/>
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge"/>

  <br/><br/>
  <a href="https://sim-city-alpha.vercel.app">🌐 Live Demo</a> &nbsp;•&nbsp;
  <a href="https://github.com/kunal202426/Sim-City/issues">🐛 Report Bug</a>
</div>

---

## 📖 Overview

City Pulse is an interactive 3D city simulation built with React, TypeScript, and Three.js. It models urban zones (residential, commercial, industrial) in real time, simulates demand allocation, and provides an analytics dashboard with forecasting and anomaly detection.

---

## ✨ Features

- 🏙️ **3D City Grid** — Interactive zone mesh with dynamic lighting and road network
- 📊 **Analytics Dashboard** — Real-time population, demand, and resource metrics
- 🔮 **Forecast Engine** — Predictive trends for city growth and resource consumption
- ⚠️ **Anomaly Detection** — Automatic flagging of unusual urban patterns
- 📈 **Correlation Analysis** — Cross-metric insights between zones
- 🎛️ **Demand Sliders** — Manual allocation of residential, commercial, and industrial demand
- 💡 **Dynamic Lighting** — Day/night cycle affecting city visuals

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite |
| 3D Rendering | Three.js, React Three Fiber |
| State Management | Zustand |
| Styling | Tailwind CSS |
| Deployment | Vercel |

---

## 🚀 Getting Started

```bash
# Clone the repo
git clone https://github.com/kunal202426/Sim-City.git
cd Sim-City

# Install dependencies
npm install

# Run dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 📁 Project Structure

```
src/
├── engine/          # SimulationEngine, InsightEngine, ForecastEngine
├── scene/           # 3D components (RoadNetwork, ZoneMesh, Lighting)
├── ui/              # HUD, AnalyticsPanel
├── store/           # Zustand state (simStore)
├── config/          # City grid configuration
└── landing/         # Landing page
```

---

## 📄 License

MIT © [Kunal Mathur](https://github.com/kunal202426)
