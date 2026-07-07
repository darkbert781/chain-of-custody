<div align="center">

# 🔗 ForensicChain — Blockchain Chain-of-Custody System

[![Internet Computer](https://img.shields.io/badge/Internet%20Computer-ICP-blue?logo=dfinity&logoColor=white)](https://internetcomputer.org)
[![Motoko](https://img.shields.io/badge/Backend-Motoko-purple)](https://internetcomputer.org/docs/current/motoko/intro/)
[![React](https://img.shields.io/badge/Frontend-React%2018-61DAFB?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6?logo=typescript)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

**A tamper-proof, blockchain-based digital forensic evidence management platform built entirely on the Internet Computer Protocol (ICP).**

[🚀 Live Demo](#) · [📖 Documentation](#architecture) · [🐛 Report Bug](https://github.com/darkbert781/chain-of-custody/issues)

</div>

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Usage](#usage)
- [Canister Reference](#canister-reference)
- [Project Structure](#project-structure)
- [Contributing](#contributing)

---

## Overview

**ForensicChain** is a fully on-chain digital forensic evidence management system that leverages the Internet Computer's unique properties — **immutability, tamper-proof storage, and cryptographic verification** — to provide a trustworthy chain-of-custody record for law enforcement and forensic investigators.

Every piece of digital evidence is tracked from collection to disposition. Every custody transfer, access event, and status change is permanently recorded on-chain, creating an auditable, court-admissible chain of custody.

> **Why ICP?** Traditional forensic systems rely on centralized databases which can be tampered with, suffer data loss, or require third-party audits. On the Internet Computer, the blockchain itself acts as the trusted third party — no central authority required.

---

## Features

### 🔐 Authentication & Access Control
- **Internet Identity** — Passwordless, hardware-backed authentication (WebAuthn / passkeys)
- **Role-Based Access Control** — Admin, Investigator, Auditor, and Viewer roles
- **User approval workflow** — New users require admin approval before gaining access

### 📦 Evidence Management
- **Secure evidence submission** with SHA-256 hash verification
- **Advanced metadata capture** — collector details, legal authority, device identifiers (IMEI, MAC, IP), collection location & datetime
- **File storage on-chain** with chunked upload support for large files
- **Evidence disposition tracking** — Active, Archived, Returned, Destroyed, TransferredOut
- **QR code generation** for physical evidence labels
- **Storage & packaging details** — location, packaging type, seal tags

### 🔄 Chain of Custody
- **Cryptographic custody chain** — each transfer links to the previous hash
- **Pending transfer approval** — recipients must explicitly accept or reject transfers
- **Full custody timeline** — visual history of every custody event
- **Incoming transfer inbox** — investigators see transfers awaiting their action

### 🔍 Verification & Integrity
- **On-chain hash verification** — confirm evidence has not been tampered with
- **Evidence integrity reports** — computed vs stored hash comparison
- **Full evidence report generation** — metadata + custody chain + integrity in one call

### 📊 Analytics & Audit
- **Real-time dashboard** — total evidence, active cases, storage used, registered users
- **Immutable audit trail** — every action logged to the audit canister
- **Audit report generation** by date range
- **AI-powered anomaly detection** (Gemini integration)

### 🎨 Modern UI
- Dark-mode first, glassmorphism design
- 3D animated landing page (Three.js)
- Fully responsive across desktop and mobile
- Command palette (⌘K) for power users

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  Internet Computer (ICP)                 │
│                                                         │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  Evidence   │  │  Dashboard   │  │    Audit      │  │
│  │  Canister   │←→│  Canister    │  │   Canister    │  │
│  │  (Motoko)   │  │  (Motoko)    │  │   (Motoko)    │  │
│  └──────┬──────┘  └──────────────┘  └───────┬───────┘  │
│         │  logs events                       │          │
│         └────────────────────────────────────┘          │
│                                                         │
│  ┌──────────────────┐   ┌────────────────────────────┐  │
│  │ Internet Identity│   │   Frontend Asset Canister  │  │
│  │    Canister      │   │    (React + Vite build)    │  │
│  └──────────────────┘   └────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
            ↑ authenticated calls via @dfinity/agent
       ┌────┴──────────────────────────────────────┐
       │              Browser Client               │
       │  React 18 + TypeScript + Tailwind CSS     │
       └───────────────────────────────────────────┘
```

### Canister Responsibilities

| Canister | Role |
|----------|------|
| `evidence` | Core canister — stores all evidence records, manages users, handles custody transfers, verifies integrity |
| `dashboard` | Aggregates system statistics for the dashboard view |
| `audit` | Append-only audit log — records every system event with timestamp and actor principal |
| `frontend` | Asset canister — serves the compiled React app directly from the blockchain |

---

## Tech Stack

### Backend
| Technology | Purpose |
|-----------|---------|
| [Motoko](https://internetcomputer.org/docs/current/motoko/intro/) | Smart contract language for ICP canisters |
| [mops](https://mops.one) | Motoko package manager |
| [mo:core](https://mops.one/core) | Motoko standard library |
| [mo:sha2](https://mops.one/sha2) | SHA-256 hashing for evidence integrity |

### Frontend
| Technology | Purpose |
|-----------|---------|
| React 18 | UI framework |
| TypeScript | Type-safe JavaScript |
| Vite | Build tool & dev server |
| Tailwind CSS | Utility-first styling |
| Framer Motion | Animations |
| Three.js / React Three Fiber | 3D landing page visuals |
| `@dfinity/agent` | ICP HTTP agent for canister calls |
| `@dfinity/auth-client` | Internet Identity authentication |
| Zustand | Client-side state management |
| React Router v6 | SPA routing |
| Recharts | Dashboard charts |

### Infrastructure
| Technology | Purpose |
|-----------|---------|
| [ICP CLI](https://github.com/dfinity/icp-cli) | Build, deploy, manage canisters |
| Internet Identity | Decentralized, passwordless auth |
| Asset Canister | On-chain static file hosting |

---

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** >= 22 — [Download](https://nodejs.org)
- **ICP CLI** — `npm install -g @icp-sdk/icp-cli @icp-sdk/ic-wasm`
- **mops** — `npm install -g ic-mops`
- **WSL 2** (Windows users) — Run all `icp` commands inside WSL/Ubuntu
- **Git**

> **Note for Windows users:** The `icp` CLI must be run inside WSL (Ubuntu). The frontend dev server can be run from Windows PowerShell or WSL.

---

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/darkbert781/chain-of-custody.git
cd chain-of-custody
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Configure environment variables

The frontend reads canister IDs from `frontend/.env.local`. After your first deployment, this file is already configured. For a fresh setup, copy the template:

```bash
cp frontend/.env.local.example frontend/.env.local
```

Then fill in the canister IDs after your first `icp deploy`.

---

## Usage

### 🟢 Workflow A — Full On-Chain Deployment (Recommended)

This mirrors production. Everything runs on-chain.

```bash
# 1. Start the local ICP network (once per session)
icp network start -d

# 2. Build and deploy ALL canisters + frontend in one command
icp deploy
```

When deployment finishes, you'll see output like:

```
Deployed canisters:
  frontend:  http://<canister-id>.localhost:8000   ← open this
  evidence (Candid UI): http://...localhost:8000/?id=...
  audit    (Candid UI): http://...localhost:8000/?id=...
  dashboard(Candid UI): http://...localhost:8000/?id=...
```

Open the **frontend URL** in your browser. Internet Identity will authenticate against your local II canister.

```bash
# Stop the network when done
icp network stop
```

### 🔵 Workflow B — Dev Server (For active frontend development)

Uses hot-reload for fast iteration while backends remain deployed.

```bash
# 1. Start the network and deploy backends
icp network start -d
icp deploy

# 2. In a separate terminal — run the Vite dev server
npm run dev
# Opens at http://localhost:8080
```

---

## Canister Reference

### Evidence Canister

| Function | Type | Description |
|----------|------|-------------|
| `registerUser(name, department)` | Update | Register the calling principal as a new user |
| `getCurrentUser()` | Query | Get the current user's profile |
| `approveUser(principal, role)` | Update | Admin: approve a pending user |
| `listUsers()` | Query | List all registered users |
| `createEvidence(...)` | Update | Submit new digital evidence |
| `createEvidenceAdvanced(...)` | Update | Submit evidence with full forensic metadata |
| `getEvidence(id)` | Query | Retrieve evidence by ID |
| `listEvidence()` | Query | List all evidence records |
| `transferCustody(evidenceId, to, reason)` | Update | Initiate a custody transfer |
| `acceptTransfer(transferId)` | Update | Accept an incoming custody transfer |
| `rejectTransfer(transferId, note)` | Update | Reject an incoming custody transfer |
| `getCustodyChain(evidenceId)` | Query | Get full custody history |
| `verifyIntegrity(evidenceId)` | Update | Verify evidence hash integrity |
| `generateEvidenceReport(evidenceId)` | Update | Generate full evidence report |
| `setDisposition(id, status, authority, method)` | Update | Update evidence disposition |

### Audit Canister

| Function | Type | Description |
|----------|------|-------------|
| `logEvent(type, userId, evidenceId, details)` | Update | Log an audit event |
| `getAuditLogs(from, to, limit)` | Query | Query audit logs by date range |
| `generateAuditReport(from, to)` | Query | Generate summary audit report |

### Dashboard Canister

| Function | Type | Description |
|----------|------|-------------|
| `getStatistics()` | Update | Get system-wide statistics |

---

## Project Structure

```
chain-of-custody/
├── canisters/
│   ├── evidence/src/main.mo    # Core evidence management canister
│   ├── audit/src/main.mo       # Append-only audit log canister
│   └── dashboard/src/main.mo  # Statistics aggregation canister
├── frontend/
│   ├── public/
│   │   └── .ic-assets.json5   # Asset canister SPA routing config
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   ├── pages/             # Route-level page components
│   │   ├── lib/
│   │   │   ├── ic/actors.ts   # ICP actor factories (canister clients)
│   │   │   └── internetIdentity.ts  # II authentication logic
│   │   └── stores/            # Zustand global state
│   ├── .env.local             # Local canister IDs & config
│   └── vite.config.ts         # Vite build configuration
├── vendor/                    # Vendored Motoko dependencies
├── mops.toml                  # Motoko package configuration
├── icp.yaml                   # ICP CLI project configuration
└── package.json               # Root npm scripts
```

---

## Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## License

This project is licensed under the MIT License.

---

<div align="center">

Built with ❤️ on the [Internet Computer](https://internetcomputer.org) by [darkbert781](https://github.com/darkbert781)

</div>
