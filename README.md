# Synthex — Real-Time Collaborative IDE

> A production-grade, fully self-contained collaborative code editor, live web playground, and peer-to-peer voice chat application built on the **MERN stack** (MongoDB · Express · React · Node.js).  
> Zero external APIs. Zero cloud services. Everything runs locally.

---

## ✨ Feature Overview

| Feature | Technology |
|---|---|
| Real-time collaborative editing with named cursors | Yjs CRDT + `y-monaco` + Socket.io |
| Monaco Editor with `synthex-dark` theme | `@monaco-editor/react` |
| Local code execution (Python 3, Java, C, C++) | `child_process.spawn` · 5s kill timeout |
| Live Web Playground (Vanilla + React/Tailwind) | Sandboxed `<iframe>` · postMessage console |
| P2P Voice Chat with active-speaker green rings | WebRTC `RTCPeerConnection` · Web Audio API |
| JWT Auth + Guest sessions | `jsonwebtoken` · `bcryptjs` · `sessionStorage` |
| Host RBAC (Editor/Viewer toggle) | Socket.io room roles |
| Room Chat (persisted to MongoDB) | Socket.io + Mongoose |
| Minimalist dark-mode UI | Tailwind CSS Zinc · shadcn/ui primitives |

---

## 🗂 Project Structure

```
collaborative-editor/
├── server/                        # Node.js + Express backend
│   ├── config/db.js               # Mongoose connection
│   ├── controllers/
│   │   ├── authController.js      # Register / Login / Guest / Me
│   │   └── roomController.js      # Room CRUD + Code Execution
│   ├── middleware/auth.js          # JWT protect & optionalAuth
│   ├── models/
│   │   ├── User.js                # User schema
│   │   └── Room.js                # Room schema (compiler + webdev files)
│   ├── routes/
│   │   ├── auth.js                # /api/auth/*
│   │   └── rooms.js               # /api/rooms/*
│   ├── socket/
│   │   └── roomSocket.js          # Yjs sync, RBAC, Chat, WebRTC signaling
│   ├── utils/
│   │   ├── codeExecutor.js        # child_process runner with 5s timeout
│   │   ├── colors.js              # 10 curated avatar hex colors
│   │   └── roomCode.js            # Crypto-secure 6-char room code generator
│   ├── .env.example
│   ├── package.json
│   └── server.js                  # Express + Socket.io entry point
│
└── client/                        # React (Vite) frontend
    ├── src/
    │   ├── components/
    │   │   ├── ui/                # Reusable shadcn/ui zinc primitives
    │   │   │   ├── Button.jsx
    │   │   │   ├── Input.jsx
    │   │   │   ├── Badge.jsx
    │   │   │   ├── Dialog.jsx
    │   │   │   └── Tabs.jsx
    │   │   ├── CreateRoomDialog.jsx
    │   │   ├── JoinRoomDialog.jsx
    │   │   └── workspace/
    │   │       ├── CollaborativeEditor.jsx  # Monaco + Yjs + cursor CSS injection
    │   │       ├── FileTabBar.jsx           # Multi-file tab switcher
    │   │       ├── RightDrawer.jsx          # Peers tab (RBAC) + Chat tab
    │   │       ├── SharedTerminal.jsx       # Shared execution terminal
    │   │       ├── VoiceControlBar.jsx      # Join/Leave/Mute/Deafen controls
    │   │       └── WebPlayground.jsx        # Sandboxed iframe live preview
    │   ├── context/AuthContext.jsx           # Dual auth: JWT + Guest
    │   ├── hooks/
    │   │   ├── useCollaborativeEditor.js    # Socket.io + Yjs lifecycle
    │   │   └── useVoiceChat.js              # WebRTC mesh + Web Audio API
    │   ├── lib/
    │   │   ├── api.js                       # Axios client with JWT interceptor
    │   │   └── utils.js                     # cn() helper (clsx + tailwind-merge)
    │   └── pages/
    │       ├── LandingPage.jsx
    │       ├── LoginPage.jsx
    │       ├── RegisterPage.jsx
    │       ├── DashboardPage.jsx
    │       └── WorkspacePage.jsx            # Full IDE layout
    ├── index.html
    ├── tailwind.config.js
    ├── vite.config.js
    └── package.json
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18 (v22 recommended)
- **MongoDB** running locally on `mongodb://localhost:27017`
- **Python 3** (for Python execution) — `python3` or `python` on PATH
- **Java JDK** (for Java execution) — `javac` + `java` on PATH
- **gcc / g++** (for C / C++ execution) — `gcc` + `g++` on PATH

---

### 1. Clone & Install

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

---

### 2. Configure Environment

```bash
# Copy .env.example and fill in values
cp server/.env.example server/.env
```

**`server/.env`:**
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/synthex
JWT_SECRET=your-super-secret-key-change-this-in-production
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

---

### 3. Start the Backend

```bash
cd server
npm run dev
# → Server running on http://localhost:5000
# → MongoDB connected
# → Socket.io ready
```

---

### 4. Start the Frontend

```bash
cd client
npm run dev
# → Vite dev server on http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## 🧪 Usage Walkthrough

1. **Register** or click **"Continue as Guest"** (no sign-up required)
2. From the **Dashboard**, click **"Create New Workspace"**
   - Choose **Compiler Mode** (Python/Java/C/C++) or **Web Dev Playground** (Vanilla / React+Tailwind)
3. Share the **6-character Room Code** with teammates — they can join from the Landing Page or Dashboard
4. **Compiler Mode:** Write code, add stdin, click **Run** — output broadcasts to all collaborators in real time
5. **Web Dev Mode:** Edit HTML/CSS/JS (or App.jsx/index.css) — the right pane updates live with every keystroke
6. Click **"Join Voice"** in the navbar — allow microphone — a green ring pulses around active speakers
7. The **right drawer** shows all participants; the host can toggle anyone between Editor and Viewer mode

---

## 🏗 Architecture Overview

```
Browser (React)
  │
  ├── Yjs Y.Doc ──binary deltas──► Socket.io ──► Node.js roomSocket.js ──► MongoDB (5s debounce)
  │                                                   │
  ├── WebRTC RTCPeerConnection ◄─SDP/ICE─► Socket.io (signaling only)
  │       │
  │       └── Web Audio API (AnalyserNode) → speakingPeers Set → green rings
  │
  └── REST API (axios) ──► Express routes ──► Mongoose ──► MongoDB
                                │
                                └── codeExecutor.js (child_process.spawn, 5s timeout)
```

---

## ⚙️ Tech Stack

**Backend:** Node.js · Express.js · MongoDB · Mongoose · Socket.io · jsonwebtoken · bcryptjs · dotenv · cors  
**Frontend:** React (Vite) · Tailwind CSS · Monaco Editor · Yjs · y-monaco · socket.io-client · axios · react-router-dom · lucide-react · clsx · tailwind-merge  
**Voice/Real-Time:** Native WebRTC (`RTCPeerConnection`) · Web Audio API (`AudioContext`, `AnalyserNode`) · STUN: `stun.l.google.com:19302`  
**Code Execution:** Node.js `child_process.spawn` · `fs/promises` · `os.tmpdir()` · `crypto.randomBytes()`

---

## 📝 Git History (Stages)

| Commit | Stage |
|---|---|
| `d533fa1` | Stage 1 — Schemas, Auth, UI Primitives |
| `23c652b` | Stage 2 — Landing Page, Dashboard, Room CRUD |
| `c09e03c` | Stage 3 — Yjs CRDT, Monaco, Socket.io, RBAC, Chat |
| `fca74ed` | Stage 4 — Local Code Execution Engine |
| `cedd34d` | Stage 5 — Dual-Mode Switcher & Web Playground |
| `65ae694` | Stage 6 — P2P WebRTC Voice Chat |

---

## 📄 License

MIT
