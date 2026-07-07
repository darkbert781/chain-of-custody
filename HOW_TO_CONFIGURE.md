# ForensicChain — Complete Configuration Guide

> **ForensicChain** is a blockchain-powered, immutable chain-of-custody evidence management system built on the [Internet Computer (ICP)](https://internetcomputer.org) using Motoko canisters and a React/Vite frontend with AI features powered by Google Gemini.

---

## Prerequisites

Install all required tools before starting.

| Tool | Version | Install |
|---|---|---|
| [Node.js](https://nodejs.org) | 18+ (LTS recommended) | `winget install OpenJS.NodeJS.LTS` |
| [npm](https://npmjs.com) | 9+ (bundled with Node) | — |
| [DFX (DFINITY SDK)](https://internetcomputer.org/docs/current/developer-docs/getting-started/install/) | 0.22+ | see below |
| [Git](https://git-scm.com) | any modern | `winget install Git.Git` |

### Install DFX (DFINITY SDK)

**macOS / Linux:**
```bash
sh -ci "$(curl -fsSL https://internetcomputer.org/install.sh)"
```

**Windows:**
```powershell
# Run in PowerShell as Administrator — installs via WSL2
wsl --install         # Enable WSL2 first if not already done
# Then inside WSL:
sh -ci "$(curl -fsSL https://internetcomputer.org/install.sh)"
```

Verify:
```bash
dfx --version
# Expected: dfx 0.22.x or later
```

---

## 1. Clone the Repository

```bash
git clone https://github.com/darkbert781/chain-of-custody.git
cd chain-of-custody
```

---

## 2. Frontend — Install Dependencies

```bash
cd frontend
npm install
```

This installs all packages listed in `package.json`, including:

| Category | Key Packages |
|---|---|
| **UI Framework** | React 18, React DOM, React Router DOM v6 |
| **UI Components** | Radix UI (full suite), Shadcn UI, Lucide React icons |
| **Styling** | Tailwind CSS v3, Tailwind Animate, clsx, tailwind-merge |
| **3D Visualization** | `three`, `@react-three/fiber`, `@react-three/drei` |
| **Animations** | Framer Motion |
| **ICP Blockchain** | `@dfinity/agent`, `@dfinity/auth-client`, `@dfinity/candid`, `@dfinity/identity`, `@dfinity/principal` |
| **Forms** | React Hook Form, Zod, @hookform/resolvers |
| **PDF Generation** | `pdf-lib` |
| **QR Codes** | `qrcode.react`, `html5-qrcode` |
| **State Management** | Zustand |
| **Data Fetching** | @tanstack/react-query |
| **File Compression** | JSZip |
| **Charting** | Recharts |
| **Build Tool** | Vite 5 + @vitejs/plugin-react-swc |
| **Type Checking** | TypeScript 5 |

---

## 3. Environment Variables

### 3.1 Create `.env.local` (Secrets — never commit)

```
cd frontend
```

Create `frontend/.env.local`:

```env
# ─── Google Gemini AI ───────────────────────────────────────────────────────
# Get your key from: https://aistudio.google.com/apikey
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# ─── ICP Canister IDs (filled after dfx deploy, see Section 5) ─────────────
VITE_EVIDENCE_CANISTER_ID=
VITE_AUDIT_CANISTER_ID=
VITE_DASHBOARD_CANISTER_ID=

# ─── ICP Host (local dev) ────────────────────────────────────────────────────
VITE_IC_HOST=http://127.0.0.1:4943
```

### 3.2 `.env` (Already Committed — Safe Values Only)

`frontend/.env` contains:

```env
# Internet Identity — uses official DFINITY mainnet endpoint
VITE_II_URL=https://identity.ic0.app

# Switch to local II canister for fully offline dev:
# VITE_II_URL=http://rdmx6-jaaaa-aaaaa-aaadq-cai.localhost:4943
```

> [!IMPORTANT]
> **Never put your `VITE_GEMINI_API_KEY` in `.env`** — only in `.env.local` which is gitignored.

---

## 4. Obtain Google Gemini API Key

The AI Consultant, AI Forensic Reports, AI Evidence Summaries, and AI Anomaly Detection all use Google Gemini.

1. Go to [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy the key
5. Paste it into `frontend/.env.local`:
   ```
   VITE_GEMINI_API_KEY=AIza...your_key_here
   ```

The following AI features use this key:
- **AI Evidence Summary** — Auto-generates professional summaries when submitting evidence
- **AI Technical Report** — Full forensic report in Markdown format exported from evidence
- **AI Chat** — Evidence-specific Q&A via the EvidenceCard chat panel
- **AI Anomaly Detection** — Scans audit logs for suspicious custody patterns

---

## 5. Backend — DFINITY Local Replica Setup

### 5.1 Start Local Replica

```bash
# From the project root (not /frontend)
dfx start --clean --background
```

This starts a local Internet Computer replica at `http://127.0.0.1:4943`.

> [!NOTE]
> `--clean` resets the local state. Omit it if you want to keep existing canisters between restarts.

### 5.2 Deploy Canisters

```bash
dfx deploy
```

This compiles and deploys 4 canisters defined in `dfx.json`:

| Canister | Language | Role |
|---|---|---|
| `evidence` | Motoko | Main evidence registry, custody transfers, file storage |
| `audit` | Motoko | Immutable audit event ledger |
| `dashboard` | Motoko | System statistics aggregator |
| `internet_identity` | Prebuilt WASM | Local authentication (dev only) |

### 5.3 Get Canister IDs

After `dfx deploy`, copy the printed canister IDs:

```
evidence canister:   br5f7-7uaaa-aaaaa-qaaca-cai  (example)
audit canister:      bkyz2-fmaaa-aaaaa-qaaaq-cai  (example)
dashboard canister:  be2us-64aaa-aaaaa-qaabq-cai   (example)
```

Or look them up any time:

```bash
dfx canister id evidence
dfx canister id audit
dfx canister id dashboard
```

### 5.4 Set Canister IDs in `.env.local`

```env
VITE_EVIDENCE_CANISTER_ID=br5f7-7uaaa-aaaaa-qaaca-cai
VITE_AUDIT_CANISTER_ID=bkyz2-fmaaa-aaaaa-qaaaq-cai
VITE_DASHBOARD_CANISTER_ID=be2us-64aaa-aaaaa-qaabq-cai
```

---

## 6. Authentication — Internet Identity

ForensicChain uses **DFINITY Internet Identity (II)** for authentication. The app is configured to use the **official mainnet II** endpoint even during local development, which avoids certificate verification errors.

```
Authentication Endpoint: https://identity.ic0.app/#authorize
```

### How it works

1. User clicks **"Sign In with Internet Identity"**
2. App opens `https://identity.ic0.app/#authorize` in a popup
3. User authenticates using their II anchor (passkey / biometric / security key)
4. App receives a delegation identity scoped to this app's canister
5. The identity is used to sign all IC canister requests

### Why mainnet II in local dev?

Using the local II canister (`rdmx6-jaaaa-aaaaa-aaadq-cai`) during development can cause **"Query response did not contain any node signatures"** errors due to clock drift between the frontend and local replica. The mainnet II avoids this by handling its own time verification.

### Local Replica Time Sync Fix

The `HttpAgent` in `actors.ts` automatically calls **`agent.syncTime()`** on local replicas to fix the common `Invalid request expiry` error:

```typescript
// actors.ts — auto time sync for local replica
if (isLocalHost) {
  await agent.fetchRootKey();
  await agent.syncTime();
}
```

If you still see `Specified ingress_expiry not within expected range`, ensure `dfx start` is running.

---

## 7. Run the Frontend

```bash
cd frontend
npm run dev
```

App starts at: **http://localhost:8080**

The Vite dev server proxies `/api` requests to the local replica at `http://127.0.0.1:4943`.

```typescript
// vite.config.ts
proxy: {
  '/api': {
    target: 'http://127.0.0.1:4943',
    changeOrigin: true,
  },
}
```

---

## 8. Motoko Vendor Dependencies

The Motoko canisters use vendored Motoko libraries declared in `dfx.json`:

```json
"packtool": "echo --package base vendor/motoko-base/src
                   --package sha2 vendor/motoko-sha2/src
                   --package map vendor/motoko-hash-map/src
                   --package iterext vendor/motoko-iterext/src"
```

| Library | Purpose |
|---|---|
| `motoko-base` | Standard library (Array, Text, Time, etc.) |
| `motoko-sha2` | SHA-256 hashing for evidence integrity |
| `motoko-hash-map` | Efficient HashMap for evidence storage |
| `motoko-iterext` | Iterator extensions |

These are vendored locally — no extra package manager needed.

---

## 9. Canister Architecture

```
┌─────────────────────────────────────┐
│         React Frontend (Vite)       │
│  - Evidence Management              │
│  - Custody Transfers                │
│  - Analytics (3D DNA visualization) │
│  - AI Features (Gemini API)         │
└────────────┬────────────────────────┘
             │ HTTPS / Internet Identity
    ┌────────▼──────────────────────────┐
    │     Internet Computer (ICP)       │
    │                                   │
    │  ┌─────────┐  ┌───────┐           │
    │  │evidence │  │ audit │           │
    │  │canister │  │canister│          │
    │  └─────────┘  └───────┘           │
    │       ┌──────────────┐            │
    │       │  dashboard   │            │
    │       │  canister    │            │
    │       └──────────────┘            │
    └───────────────────────────────────┘
```

---

## 10. Complete Environment Variables Reference

| Variable | Where | Required | Description |
|---|---|---|---|
| `VITE_GEMINI_API_KEY` | `.env.local` | **Yes** | Google Gemini API key |
| `VITE_EVIDENCE_CANISTER_ID` | `.env.local` | **Yes** | From `dfx canister id evidence` |
| `VITE_AUDIT_CANISTER_ID` | `.env.local` | **Yes** | From `dfx canister id audit` |
| `VITE_DASHBOARD_CANISTER_ID` | `.env.local` | **Yes** | From `dfx canister id dashboard` |
| `VITE_IC_HOST` | `.env.local` | No | Defaults to `http://127.0.0.1:4943` |
| `VITE_II_URL` | `.env` (committed) | No | Defaults to `https://identity.ic0.app` |

---

## 11. Full Setup Checklist

```
[ ] 1. Clone repository
[ ] 2. Install Node.js 18+ and DFX SDK
[ ] 3. cd frontend && npm install
[ ] 4. Get Google Gemini API key from aistudio.google.com
[ ] 5. Create frontend/.env.local with VITE_GEMINI_API_KEY
[ ] 6. Start local replica: dfx start --clean --background
[ ] 7. Deploy canisters: dfx deploy
[ ] 8. Copy canister IDs into frontend/.env.local
[ ] 9. Run frontend: npm run dev
[ ] 10. Open http://localhost:8080
[ ] 11. Sign in with Internet Identity (mainnet)
[ ] 12. Register your user account (Admin role required for first user)
```

---

## 12. All Application Pages & Routes

| Route | Page | Description |
|---|---|---|
| `/dashboard` | Dashboard | System KPIs, statistics, recent activity |
| `/evidence` | Evidence Registry | Full evidence list with search, filter, AI tools |
| `/submit` | Case Entry | Submit new evidence to the chain |
| `/cases` | Case Management | Evidence grouped by case number with PDF export |
| `/search` | Forensic Search | Full-text search across all evidence |
| `/verify` | Verification | Integrity verification of uploaded files |
| `/analytics` | Analytics | 3D DNA topology, evidence charts |
| `/timeline` | Evidence Timeline | Gantt-style zoomable timeline |
| `/anomaly` | AI Anomaly Detection | Gemini AI scans audit logs for suspicious patterns |
| `/custody` | Custody Matrix | Custody transfer overview |
| `/transfer` | Transfer Protocol | Initiate custody transfers |
| `/audit` | Audit Trail | Immutable event log timeline |
| `/notes` | Investigator Notes | Per-evidence local forensic annotations |
| `/retention` | Retention Policy | Configurable evidence age/action rules |
| `/reports` | Final Reports | CSV, JSON, PDF exports |
| `/explorer` | CoC Explorer | Blockchain-style chain-of-custody verifier |
| `/notifications` | Notifications | Pending transfers and alerts |
| `/scan` | QR Scanner | Scan QR codes to find evidence |
| `/settings` | Settings | User and system settings |
| `/help` | Support | Help documentation |

---

## 13. Troubleshooting

### `Invalid request expiry` during local dev
**Cause:** System clock is out of sync with local replica.
**Fix:** The app calls `agent.syncTime()` automatically. Ensure `dfx start` is running.

### `Query response did not contain any node signatures`
**Cause:** Using local II canister with mainnet delegation.
**Fix:** The app enforces `https://identity.ic0.app` as the II URL — this is correct. Ensure `VITE_II_URL` is not accidentally overridden.

### `VITE_EVIDENCE_CANISTER_ID is not set`
**Fix:** Run `dfx deploy` and copy the canister IDs to `frontend/.env.local`.

### `Gemini API key is missing`
**Fix:** Create `frontend/.env.local` with `VITE_GEMINI_API_KEY=your_key_here`.

### 3D charts fail to render
**Fix:** Ensure `three`, `@react-three/fiber`, and `@react-three/drei` are installed (`npm install` in the `frontend/` folder).

### `html5-qrcode` not found during build
**Fix:** Run `npm install html5-qrcode` inside the `frontend/` directory.

---

## 14. Production Deployment

```bash
# Build frontend
cd frontend
npm run build

# Deploy to ICP mainnet (requires ICP cycles)
cd ..
dfx deploy --network ic
```

For production, update `frontend/.env.local`:
```env
VITE_IC_HOST=https://ic0.app
VITE_II_URL=https://identity.ic0.app
```

And use mainnet canister IDs from `dfx canister id evidence --network ic`.

---

## 15. Technology Stack Summary

| Layer | Technology |
|---|---|
| Blockchain | Internet Computer (ICP) — Motoko canisters |
| Authentication | DFINITY Internet Identity |
| Frontend | React 18 + Vite 5 + TypeScript 5 |
| 3D Visualization | Three.js + React Three Fiber + Drei |
| AI | Google Gemini 2.0 Flash (REST API) |
| Styling | Tailwind CSS + Radix UI + ShadCN |
| Animations | Framer Motion |
| State | Zustand |
| PDF | pdf-lib |
| QR | qrcode.react + html5-qrcode |
| Compression | JSZip |
