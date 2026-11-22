# Synthex — Real-Time Collaborative Online IDE, Web Playground & Voice Chat

A complete, production-grade, real-time collaborative development suite built **strictly with the MERN stack (MongoDB, Express, React, Node.js)**, native Browser/Node APIs, and standard npm packages. Zero external cloud services, zero third-party compilation APIs, zero Docker requirements.

---

## 🛠 Tech Stack Overview

- **Backend (`/server`):**
  - **Runtime & Framework:** Node.js + Express.js
  - **Database & ODM:** MongoDB + Mongoose
  - **Real-Time Synchronization & Signaling:** Socket.io
  - **Authentication & Security:** JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
  - **Local Execution Engine:** Built-in `child_process.spawn`, `fs/promises`, `path`, `os`, `crypto` (Enforces 5s timeout & temp cleanup)
- **Frontend (`/client`):**
  - **Framework & Build Tool:** React 18 (Vite)
  - **Design System:** Minimalist dark-mode `shadcn/ui` aesthetic with Tailwind CSS Zinc palette
  - **Icons & Primitives:** `lucide-react`, `clsx`, `tailwind-merge`
  - **Routing & Networking:** `react-router-dom`, `axios`
  - **CRDT & Editor:** `@monaco-editor/react`, `yjs`, `y-monaco`, `socket.io-client`
  - **Live Web Playground:** `@codesandbox/sandpack-react`
  - **P2P Voice Audio:** Native WebRTC (`RTCPeerConnection`) + Web Audio API (`AudioContext`, `AnalyserNode`)

---

## 🚀 Quick Start Guide

### 1. Server Setup
```bash
cd server
npm install
npm run dev # or npm start
```
Runs on `http://localhost:5000`.

### 2. Client Setup
```bash
cd client
npm install
npm run dev
```
Runs on `http://localhost:5173`.

---

## 📂 Project Structure

```
collaborative-editor/
├── server/
│   ├── config/
│   │   └── db.js                 # MongoDB Mongoose connection
│   ├── controllers/
│   │   └── authController.js     # Register, Login, Guest, Me controllers
│   ├── middleware/
│   │   └── auth.js               # JWT bearer protect & optionalAuth
│   ├── models/
│   │   ├── User.js               # User schema (name, email, passwordHash, avatarColor)
│   │   └── Room.js               # Room schema (roomId, hostId, mode, language, code, webFiles, chat)
│   ├── routes/
│   │   └── auth.js               # Auth routes (/api/auth)
│   ├── utils/
│   │   └── colors.js             # Avatar and collaborative cursor colors
│   ├── .env.example
│   ├── .env
│   ├── package.json
│   └── server.js                 # Express + Socket.io server entry
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   └── ui/               # Minimalist shadcn/ui zinc primitives
│   │   │       ├── Badge.jsx
│   │   │       ├── Button.jsx
│   │   │       ├── Dialog.jsx
│   │   │       ├── Input.jsx
│   │   │       └── Tabs.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # Dual Auth (JWT in localStorage + Guest in sessionStorage)
│   │   ├── lib/
│   │   │   ├── api.js            # Axios client with JWT interceptor
│   │   │   └── utils.js          # cn helper & utilities
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx     # Login form + "Continue as Guest" dialog
│   │   │   └── RegisterPage.jsx  # Registration form + instant guest access
│   │   ├── App.jsx               # Application routes
│   │   ├── index.css             # Tailwind + custom dark scrollbar & cursor styles
│   │   └── main.jsx
│   ├── .env.example
│   ├── .env
│   ├── index.html                # Google Fonts (Inter & JetBrains Mono)
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
└── README.md
```
