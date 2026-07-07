# Codebase Documentation (Academic / Technical)

This document is generated from the repository at:
- `c:\Users\Alinaswe simfukwe\Desktop\chain-of-custody`

It is structured to match the requested numbered headings (1–12), followed by appendices containing verbatim configuration/interface/dependency files.

> Notes on scope and precision
>
>- **Vendored libraries** under `vendor/` and dependencies under `frontend/node_modules/` are treated as third-party code and are **not** fully type-enumerated here (they are extremely large and not authored by this project).
>- **Project-authored code** is considered everything under:
>  - `canisters/**`
>  - `frontend/src/**`
>  - root config/docs (`dfx.json`, `mops.toml`, `HOW_TO_CONFIGURE.md`, etc.)
>- The file `dependencies/internet_identity.did` is referenced by `dfx.json` but is **gitignored** (`.gitignore` contains `dependencies`). It could not be read by the tooling here. See section **#4** and appendix notes.

---

# 1. Project Overview

## 1.1 Purpose
This system is a blockchain-based **digital chain-of-custody evidence management** application built on the **Internet Computer (ICP)**. It is designed to:
- Register/ingest digital evidence (including the evidence file itself)
- Record custody transfers in an append-only, auditable manner
- Provide integrity verification using cryptographic hashing (SHA-256)
- Provide a tamper-resistant audit trail of user and evidence actions

## 1.2 Problem it solves
Traditional evidence handling relies on centralized databases, manual logs, and trust in administrators. This project addresses:
- **Integrity**: ensuring evidence is not modified without detection
- **Traceability**: ensuring custody history is recorded and queryable
- **Non-repudiation-ish auditability**: actions are logged on-chain via a dedicated audit canister
- **Access control**: enforcing roles (Admin/Investigator/Auditor/Viewer)

---

# 2. Technology Stack

## 2.1 Backend (ICP)
- **Language**: Motoko
- **Execution**: ICP canisters (persistent actors)
- **Package config**: `mops.toml`
  - `base = "https://github.com/dfinity/motoko-base.git#moc-0.11.0"`
  - `sha2 = "https://github.com/timohanke/motoko-sha2.git#v0.1.9"`
  - `map = "https://github.com/ZhenyaUsenko/motoko-hash-map.git#v9.0.1"`
- **Vendored Motoko libs**: referenced via `dfx.json` `defaults.build.packtool`
  - `vendor/motoko-base/src`
  - `vendor/motoko-sha2/src`
  - `vendor/motoko-hash-map/src`
  - `vendor/motoko-iterext/src`

## 2.2 Frontend
- **Language**: TypeScript
- **Framework**: React
- **Bundler**: Vite
- **Routing**: `react-router-dom`
- **State Management**: Zustand
- **Data Fetching**: `@tanstack/react-query`
- **UI**:
  - shadcn/ui components (in `frontend/src/components/ui/*`)
  - Radix UI primitives (various `@radix-ui/*` packages)
  - Tailwind CSS
  - `lucide-react` icons
- **3D**:
  - `three`
  - `@react-three/fiber`
  - `@react-three/drei`
- **Notifications/Toasts**:
  - `sonner`
  - shadcn toaster
- **QR/Barcode**:
  - `html5-qrcode`
  - `qrcode.react`
- **PDF**: `pdf-lib`
- **Compression**: `jszip`

## 2.3 ICP / DFINITY client libraries (frontend)
(from `frontend/package.json`)
- `@dfinity/agent` `^3.4.3`
- `@dfinity/auth-client` `^3.2.4`
- `@dfinity/candid` `^3.4.3`
- `@dfinity/identity` `^3.4.3`
- `@dfinity/principal` `^3.4.3`

## 2.4 Versions (where visible)
- Root `package.json`: `version: 1.0.0` (meta)
- Frontend `package.json`: `version: 0.0.0`
- React: `^18.3.1`
- Vite: `^5.4.19`
- TypeScript: `^5.8.3`
- Tailwind CSS: `^3.4.17`

---

# 3. System Architecture

## 3.1 Canisters (from `dfx.json`)
`dfx.json` defines four canisters:

1. **`evidence`**
   - **type**: `motoko`
   - **main**: `canisters/evidence/src/main.mo`
   - **candid**: `canisters/evidence/evidence.did`
   - **responsibility**:
     - user registration + approval + roles
     - evidence metadata + file storage
     - custody transfer initiation and decision (accept/reject)
     - integrity verification (SHA-256)
     - download token issuance/redeem
     - storage details and disposition updates

2. **`audit`**
   - **type**: `motoko`
   - **main**: `canisters/audit/src/main.mo`
   - **candid**: `canisters/audit/audit.did`
   - **responsibility**:
     - append-only audit log
     - filtered log retrieval
     - summary report generation

3. **`dashboard`**
   - **type**: `motoko`
   - **main**: `canisters/dashboard/src/main.mo`
   - **candid**: `canisters/dashboard/dashboard.did`
   - **responsibility**:
     - aggregates statistics from `evidence` canister

4. **`internet_identity`**
   - **type**: `custom`
   - **candid**: `dependencies/internet_identity.did`
   - **wasm**: `dependencies/internet_identity_dev.wasm`
   - **shrink**: `false`
   - **remote**: mainnet id `rdmx6-jaaaa-aaaaa-aaadq-cai`
   - **note**: `dependencies/` directory is gitignored and candid file could not be read here.

## 3.2 `dfx.json` build defaults
`defaults.build.packtool` is configured as:

```json
"packtool": "echo --package base vendor/motoko-base/src --package sha2 vendor/motoko-sha2/src --package map vendor/motoko-hash-map/src --package iterext vendor/motoko-iterext/src"
```

This wires local vendored libs into `moc` compilation.

## 3.3 Frontend architecture
- Entry: `frontend/src/main.tsx` mounts React app into `#root`.
- Routing: `frontend/src/App.tsx` defines routes and a `ProtectedRoute` wrapper.
- Layout: `frontend/src/components/layout/DashboardLayout.tsx` wraps most authenticated pages.
- Canister communication: `frontend/src/lib/ic/actors.ts` constructs `HttpAgent` and typed IDL factories.

---

# 4. Data Models & Types (Exact)

## 4.1 Motoko — `canisters/evidence/src/main.mo`
Defined inside `persistent actor { ... }`:

```motoko
  type Timestamp = Int;

  type UserRole = { #Admin; #Investigator; #Auditor; #Viewer };

  type DispositionStatus = { #Active; #Archived; #Returned; #Destroyed; #TransferredOut };

  type TransferStatus = { #Pending; #Accepted; #Rejected };

  type User = {
    id : Principal;
    name : Text;
    role : UserRole;
    department : Text;
    createdAt : Timestamp;
    lastActive : Timestamp;
    isActive : Bool;
  };

  type EvidenceMetadata = {
    id : Text;
    caseNumber : Text;
    description : Text;
    evidenceType : Text;
    fileSize : Nat;
    mimeType : Text;
    hash : Text;
    owner : Principal;
    currentCustodian : Principal;
    createdAt : Timestamp;
    updatedAt : Timestamp;
    isActive : Bool;
    tags : [Text];
    chainHash : Text;
    collectorName : ?Text;
    collectorRole : ?Text;
    collectionDateTime : ?Timestamp;
    collectionLocation : ?Text;
    legalAuthority : ?Text;
    deviceSerial : ?Text;
    deviceIMEI : ?Text;
    deviceMAC : ?Text;
    deviceIP : ?Text;
    deviceAccountId : ?Text;
    storageLocation : ?Text;
    packagingType : ?Text;
    sealTags : [Text];
    dispositionStatus : DispositionStatus;
    dispositionDateTime : ?Timestamp;
    dispositionAuthority : ?Text;
    dispositionMethod : ?Text;
  };

  type CustodyRecord = {
    id : Text;
    evidenceId : Text;
    from : Principal;
    to : Principal;
    timestamp : Timestamp;
    reason : Text;
    previousHash : ?Text;
    currentHash : Text;
    signature : Text;
    status : TransferStatus;
    decidedBy : ?Principal;
    decidedAt : ?Timestamp;
    decisionNote : ?Text;
  };

  type DownloadToken = {
    token : Text;
    evidenceId : Text;
    recipient : Principal;
    expiresAt : Timestamp;
  };

  type IntegritySummary = {
    isValid : Bool;
    computedHash : Text;
    storedHash : Text;
  };

  type EvidenceReport = {
    metadata : ?EvidenceMetadata;
    custody : [CustodyRecord];
    integrity : ?IntegritySummary;
  };

  type SystemStats = {
    totalEvidence : Nat;
    activeCases : Nat;
    storageUsed : Nat;
    users : Nat;
  };
```

### 4.1.1 Motoko stable storage (exact)
```motoko
  stable var evidence : [EvidenceMetadata] = [];
  stable var custody : [CustodyRecord] = [];
  stable var users : [User] = [];
  stable var nextEvidenceId : Nat = 0;
  stable var nextCustodyId : Nat = 0;
  stable var evidenceFiles : [(Text, Blob)] = [];
  stable var downloadTokens : [DownloadToken] = [];
  stable var nextDownloadTokenId : Nat = 0;
```

## 4.2 Motoko — `canisters/audit/src/main.mo`
```motoko
  type Timestamp = Int;

  type AuditRecord = {
    id : Nat;
    eventType : Text;
    userId : Principal;
    evidenceId : ?Text;
    details : Text;
    timestamp : Timestamp;
  };

  type AuditReport = {
    startDate : Timestamp;
    endDate : Timestamp;
    totalEvents : Nat;
  };

  stable var logs : [AuditRecord] = [];
  stable var nextId : Nat = 0;
```

## 4.3 Motoko — `canisters/dashboard/src/main.mo`
```motoko
  type SystemStats = {
    totalEvidence : Nat;
    activeCases : Nat;
    storageUsed : Nat;
    users : Nat;
  };
```

## 4.4 Candid types (verbatim summaries)
The candid files define equivalent types. Full file contents are included in **Appendix A**.

## 4.5 Frontend (TypeScript) — project-authored interfaces/types (exact)

### `frontend/src/stores/authStore.ts`
```ts
export interface User {
  principal: string;
  name: string;
  department: string;
  role: string;
  isActive: boolean;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: User) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}
```

### `frontend/src/stores/themeStore.ts`
```ts
interface ThemeState {
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (isDark: boolean) => void;
}
```

### `frontend/src/hooks/useAuth.ts`
```ts
export type AuthStatus = 'idle' | 'checking' | 'registering' | 'awaiting_approval' | 'authenticated' | 'error';
```

### `frontend/src/pages/evidence/EvidenceDialogs.tsx`
```ts
interface TransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (recipient: Principal) => Promise<void>;
  isLoading: boolean;
}

interface StorageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (location: string, packaging: string, seals: string[]) => Promise<void>;
  isLoading: boolean;
  initialData?: {
    location?: string;
    packaging?: string;
    seals?: string[];
  };
}

interface DispositionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (status: string, authority: string, method: string) => Promise<void>;
  isLoading: boolean;
  currentStatus?: string;
}
```

### `frontend/src/pages/evidence/EvidenceCard.tsx`
```ts
interface EvidenceCardProps {
  evidence: any;
  onVerify: (id: string) => void;
  onTransfer: (id: string) => void;
  onUpdateStorage: (id: string) => void;
  onSetDisposition: (id: string) => void;
  onDownload: (id: string, format: "JSON" | "PDF" | "ZIP" | "RAW") => void;
  onShowQR: (id: string) => void;
  onAISummary: (id: string) => void;
  aiSummary?: string;
}
```

> Additional TS types/interfaces exist primarily as UI component props in `frontend/src/components/ui/*` and layout components. They are considered part of the frontend structure rather than business-domain models; see section **#8** for the full file inventory and component responsibilities.

---

# 5. Canister APIs & Candid Interfaces (Exact)

This section lists **every public function** exposed via candid for each canister. The authoritative list is in the `*.did` files (Appendix A). The Motoko implementations live in `main.mo`.

## 5.1 Evidence canister — `canisters/evidence/evidence.did`
Service methods (verbatim signatures):

```did
service : {
  registerUser : (text, text) -> (User);
  getCurrentUser : () -> (opt User) query;
  approveUser : (principal, UserRole) -> (opt User);
  listUsers : () -> (vec User) query;
  setUserRole : (principal, UserRole) -> (opt User);
  createEvidence : (text, text, text, vec text, blob, text) -> (EvidenceMetadata);
  createEvidenceAdvanced : (
    text,
    text,
    text,
    vec text,
    blob,
    text,
    opt text,
    opt text,
    opt Timestamp,
    opt text,
    opt text,
    opt text,
    opt text,
    opt text,
    opt text,
    opt text,
    opt text,
    opt text,
    vec text,
  ) -> (EvidenceMetadata);
  getEvidence : (text) -> (opt EvidenceMetadata) query;
  listEvidence : () -> (vec EvidenceMetadata) query;
  getEvidenceFile : (text) -> (opt blob) query;
  transferCustody : (text, principal, text) -> (opt CustodyRecord);
  getCustodyChain : (text) -> (vec CustodyRecord) query;
  getMyIncomingTransfers : () -> (vec CustodyRecord);
  getStatistics : () -> (SystemStats) query;
  verifyIntegrity : (text) -> (IntegrityResult);
  generateEvidenceReport : (text) -> (EvidenceReport);
  createDownloadToken : (text, principal) -> (opt text);
  redeemDownloadToken : (text) -> (opt blob);
  updateStorageDetails : (text, opt text, opt text, vec text) -> (opt EvidenceMetadata);
  setDisposition : (text, DispositionStatus, text, text) -> (opt EvidenceMetadata);
  acceptTransfer : (text) -> (opt CustodyRecord);
  rejectTransfer : (text, text) -> (opt CustodyRecord);
}
```

### 5.1.1 Evidence canister — mapping to Motoko `public` methods
Motoko methods (from `canisters/evidence/src/main.mo`) include:
- `public query ({ caller }) func getCurrentUser() : async ?User`
- `public shared ({ caller }) func registerUser(name : Text, department : Text) : async User`
- `public shared ({ caller }) func approveUser(target : Principal, role : UserRole) : async ?User`
- `public query ({ caller }) func listUsers() : async [User]`
- `public shared ({ caller }) func setUserRole(target : Principal, role : UserRole) : async ?User`
- `public shared ({ caller }) func createEvidence(...) : async EvidenceMetadata`
- `public shared ({ caller }) func createEvidenceAdvanced(...) : async EvidenceMetadata`
- `public query func getEvidence(evidenceId : Text) : async ?EvidenceMetadata`
- `public query func listEvidence() : async [EvidenceMetadata]`
- `public query ({ caller }) func getEvidenceFile(evidenceId : Text) : async ?Blob`
- `public shared ({ caller }) func updateStorageDetails(...) : async ?EvidenceMetadata`
- `public shared ({ caller }) func transferCustody(...) : async ?CustodyRecord`
- `public query func getCustodyChain(evidenceId : Text) : async [CustodyRecord]`
- `public shared ({ caller }) func getMyIncomingTransfers() : async [CustodyRecord]`
- `public shared ({ caller }) func acceptTransfer(custodyId : Text) : async ?CustodyRecord`
- `public shared ({ caller }) func rejectTransfer(custodyId : Text, note : Text) : async ?CustodyRecord`
- `public query func getStatistics() : async SystemStats`
- `public shared ({ caller }) func verifyIntegrity(evidenceId : Text) : async { isValid : Bool; computedHash : Text; storedHash : Text }`
- `public shared ({ caller }) func generateEvidenceReport(evidenceId : Text) : async EvidenceReport`
- `public shared ({ caller }) func createDownloadToken(evidenceId : Text, recipient : Principal) : async ?Text`
- `public shared ({ caller }) func redeemDownloadToken(tokenValue : Text) : async ?Blob`
- `public shared ({ caller }) func setDisposition(...) : async ?EvidenceMetadata`

## 5.2 Audit canister — `canisters/audit/audit.did`
```did
service : {
  logEvent : (text, principal, opt text, text) -> (AuditRecord);
  getAuditLogs : (opt Timestamp, opt Timestamp, opt nat) -> (vec AuditRecord) query;
  generateAuditReport : (Timestamp, Timestamp) -> (AuditReport) query;
}
```

## 5.3 Dashboard canister — `canisters/dashboard/dashboard.did`
```did
service : {
  getStatistics : () -> (SystemStats);
}
```

## 5.4 Internet Identity canister — `dependencies/internet_identity.did`
- Referenced in `dfx.json`, but `dependencies/` is gitignored and the file was not readable here.
- To fully include this appendix, temporarily remove `dependencies` from `.gitignore` (line `6`) and re-run extraction.

---

# 6. Core Business Logic (Workflows)

This section walks through the key workflows as implemented in Motoko and consumed in the frontend.

## 6.1 User registration & approval
### Backend (`canisters/evidence/src/main.mo`)
- `registerUser(name, department)`:
  - If caller already exists in `users`, returns existing.
  - If first ever user (`users.size() == 0`):
    - assigns role `#Admin`
    - sets `isActive = true`
  - Otherwise:
    - assigns role `#Viewer`
    - sets `isActive = false` (awaits approval)
  - Appends to stable `users` array
  - Logs audit event: `audit.logEvent("user_registered", caller, null, "role=..." )`

- `approveUser(target, role)` (Admin only):
  - `requireRegistered(caller)` and `requireRole(admin,[#Admin])`
  - Updates user record by tabulating array and setting `isActive = true`, role to provided
  - Logs: `audit.logEvent("user_approved", caller, null, "target=... role=..." )`

## 6.2 Evidence registration (metadata + file storage)
### Backend (`createEvidence`)
- Generates evidence id: `genEvidenceId()` -> `"ev-" # Nat.toText(nextEvidenceId)`
- Computes SHA-256 of the `Blob` file:
  - `Sha256.fromBlob(#sha256, file)` then `toHex(...)`
- Stores file in stable `evidenceFiles : [(Text, Blob)]` via `storeEvidenceFile(id,file)`
- Appends `EvidenceMetadata` to stable `evidence : [EvidenceMetadata]`
- Logs: `audit.logEvent("create", caller, ?id, "Evidence created")`

### Backend (`createEvidenceAdvanced`)
Same flow but includes additional metadata fields (collector/device/storage/seal tags).

## 6.3 Custody transfer initiation (pending)
### Backend (`transferCustody(evidenceId,to,reason)`)
- Checks caller registered + role `#Admin` or `#Investigator`
- Enforces: caller must be `currentCustodian` OR admin
- Determines previous custody hash:
  - if no prior records => `prevHashText = "0"`
  - else last record’s `currentHash`
- Computes new chain hash:
  - `prevHash|evidenceId|from|to|reason` (encoded to UTF-8) -> SHA256 -> hex
- Creates `CustodyRecord` with:
  - `status = #Pending`
  - `previousHash` optional
  - `decidedBy/decidedAt/decisionNote = null`
- Appends to stable `custody : [CustodyRecord]`
- Updates evidence’s `chainHash` to the new custody chain hash (but does **not** update custodian yet)
- Logs: `audit.logEvent("transfer", caller, ?evidenceId, reason)`

## 6.4 Accept / reject custody transfer
### Backend (`acceptTransfer(custodyId)`)
- Requires registered user; updates activity
- Enforces: caller must be recipient (`c.to`) OR admin
- Enforces transfer must be `#Pending`
- Loads the related evidence and verifies `e.currentCustodian == c.from` (unless admin)
- Updates custody record:
  - `status = #Accepted`
  - `decidedBy = ?caller`, `decidedAt = ?now()`
- Updates evidence:
  - `currentCustodian = c.to`
  - `updatedAt = now()`
- Logs: `audit.logEvent("custody_accept", caller, ?evidenceId, "Custody transfer accepted")`

### Backend (`rejectTransfer(custodyId,note)`)
- Similar checks; updates custody record:
  - `status = #Rejected`
  - `decisionNote = null` if note empty else `?note`
- Logs: `audit.logEvent("custody_reject", caller, ?evidenceId, "Custody transfer rejected..." )`

## 6.5 Evidence retrieval & download tokens
- `getEvidenceFile(evidenceId)` query:
  - requires registered
  - requires `#Admin` or `#Investigator`
  - requires caller is current custodian OR admin
  - returns `?Blob` from `evidenceFiles`

- `createDownloadToken(evidenceId,recipient)`:
  - requires current custodian or admin
  - generates token by hashing `evidenceId|recipient|nonce` using SHA-256
  - stores stable `downloadTokens : [DownloadToken]`
  - expires in 24 hours: `ts + 24 * 60 * 60 * 1_000_000_000`
  - logs: `download_token_created`

- `redeemDownloadToken(tokenValue)`:
  - validates expiry
  - validates caller is recipient OR admin
  - returns evidence file blob
  - logs: `download`

## 6.6 Integrity verification
- `verifyIntegrity(evidenceId)`:
  - requires role `#Admin` or `#Auditor`
  - recomputes SHA256 over stored file blob
  - compares to `EvidenceMetadata.hash`
  - logs: `verify_integrity` with `valid`/`invalid`

## 6.7 Evidence report generation
- `generateEvidenceReport(evidenceId)`:
  - builds a report object:
    - `metadata = opt EvidenceMetadata`
    - `custody = vec CustodyRecord` (filtered)
    - `integrity = opt IntegritySummary` computed if file + metadata exist
  - logs: `export_evidence_report`

## 6.8 Disposition + storage details
- `updateStorageDetails(evidenceId,storageLocation,packagingType,sealTags)`:
  - requires `#Admin` or `#Investigator`
  - requires current custodian OR admin
  - updates evidence fields and logs `storage_update`

- `setDisposition(evidenceId,status,authority,method)`:
  - requires `#Admin` or `#Investigator`
  - requires current custodian OR admin
  - sets `isActive` based on status (only `#Active` keeps `true`)
  - sets disposition date/time and authority/method
  - logs: `disposition_update`

---

# 7. Authentication & Access Control

## 7.1 Internet Identity integration (frontend)
### File: `frontend/src/lib/internetIdentity.ts`
- Uses `@dfinity/auth-client` `AuthClient`.
- Internet Identity provider URL is hard-coded:
  - `const getIIUrl = (): string => 'https://identity.ic0.app/#authorize';`
- Stores a small auth cache in localStorage under:
  - `AUTH_STORAGE_KEY = 'forensicchain_ii_auth'`
  - Data:
    ```ts
    interface StoredAuth {
      principal: string;
      timestamp: number;
    }
    ```

Functions:
- `login()` calls `client.login({ identityProvider: getIIUrl(), onSuccess, onError })` and stores principal.
- `logout()` calls `client.logout()` and clears local storage.
- `isAuthenticated()` returns `client.isAuthenticated()` OR presence of stored auth record.
- `getPrincipal()` returns authenticated principal text or stored principal.

## 7.2 Principals
- Backend uses `mo:base/Principal` for user IDs and evidence ownership/custody.
- Frontend uses `@dfinity/principal` for parsing principal input (e.g. transfer dialog).

## 7.3 Authorization & role checks (backend)
### Evidence canister functions
- `requireRegistered(caller : Principal) : User`
  - traps if user not registered or not active
- `requireRole(user : User, allowed : [UserRole])`
  - traps with `"Insufficient permissions"` if role not in allowed list

Role enforcement examples:
- `listUsers()` requires Admin
- `createEvidence()` requires Admin or Investigator
- `verifyIntegrity()` requires Admin or Auditor
- `getEvidenceFile()` requires Admin or Investigator AND caller is custodian or Admin
- transfer acceptance requires recipient or Admin

## 7.4 Agent identity attachment and local replica behavior
### File: `frontend/src/lib/ic/actors.ts`
- Defines `host` from `VITE_IC_HOST` defaulting to `http://127.0.0.1:4943`
- Detects local replica via `isLocalHost`
- For local replica:
  - does **not** attach Internet Identity delegation identity (`...(isLocalHost ? {} : { identity })`)
  - sets:
    - `verifyQuerySignatures: !isLocalHost`
    - `shouldFetchRootKey: isLocalHost`
    - `shouldSyncTime: isLocalHost`
  - explicitly calls `agent.fetchRootKey()` and `agent.syncTime()` in a try/catch

---

# 8. Frontend Structure

## 8.1 Routes (from `frontend/src/App.tsx`)
Routes include:
- `/` -> `Index`
- `/dashboard` -> `Dashboard`
- `/evidence` -> `Evidence`
- `/custody` -> `Custody`
- `/audit` -> `AuditTrail`
- `/submit` -> `SubmitEvidence`
- `/transfer` -> `TransferCustody`
- `/scan` -> `ScanQR`
- `/search` -> `Search`
- `/analytics` -> `Analytics`
- `/reports` -> `Reports`
- `/verify` -> `Verification`
- `/settings` -> `Settings`
- `/awaiting-approval` -> `AwaitingApproval`
- `/download` -> `DownloadEvidence`
- `/help` -> `Help`
- `/cases` -> `CaseManagement`
- `/notifications` -> `Notifications`
- `/timeline` -> `EvidenceTimeline`
- `/notes` -> `InvestigatorNotes`
- `/retention` -> `RetentionPolicy`
- `/anomaly` -> `AnomalyDetection`
- `/explorer` -> `CoCExplorer`
- `*` -> `NotFound`

`ProtectedRoute`:
- redirects to `/` if `!isAuthenticated`
- redirects to `/awaiting-approval` if `user && !user.isActive`

## 8.2 Key layout/components
- `frontend/src/components/layout/DashboardLayout.tsx`
  - Desktop sidebar + mobile sidebar
  - Navigation sections (`navSections`) with routes
  - Logout calls `iiLogout()` and `useAuthStore.logout()`
  - Includes `CommandMenu` and a global search UI

- `frontend/src/components/auth/LoginCard.tsx`
  - Login/registration UI
  - Uses `useAuth()` hook for II login + status

- `frontend/src/pages/Login.tsx`
  - Landing/auth screen including 3D hero scene and a “Continue with Internet Identity” CTA.

## 8.3 Hooks
- `frontend/src/hooks/useAuth.ts`: shared Internet Identity login flow + user status check
- `frontend/src/hooks/use-mobile.tsx`: device breakpoint helper
- `frontend/src/hooks/use-toast.ts`: shadcn toast helper

## 8.4 Backend communication
All canister calls happen through actors created in:
- `frontend/src/lib/ic/actors.ts`

It provides:
- `getEvidenceActor()`
- `getAuditActor()`
- `getDashboardActor()`

These use IDL factories embedded in TypeScript (mirroring candid).

## 8.5 AI integration
- `frontend/src/lib/gemini.ts` implements calls to Google Gemini REST API.
  - Model constant: `gemini-2.0-flash-lite`
  - Env key: `VITE_GEMINI_API_KEY`
  - Features:
    - `generateEvidenceSummary(...)`
    - `chatWithEvidence(...)`
    - `generateTechnicalReport(...)`

---

# 9. State Management & Storage

## 9.1 On-chain persistent storage (Motoko stable vars)
Evidence canister stable vars:
- `evidence : [EvidenceMetadata]`
- `custody : [CustodyRecord]`
- `users : [User]`
- `evidenceFiles : [(Text, Blob)]`
- `downloadTokens : [DownloadToken]`
- counters: `nextEvidenceId`, `nextCustodyId`, `nextDownloadTokenId`

Audit canister stable vars:
- `logs : [AuditRecord]`
- `nextId : Nat`

## 9.2 Frontend storage
- Zustand persisted stores:
  - `useAuthStore` persisted key: `forensicchain-auth`
  - `useThemeStore` persisted key: `forensicchain-theme`
- Internet Identity localStorage key:
  - `forensicchain_ii_auth`

---

# 10. Testing

## 10.1 Project-authored tests
No explicit unit/integration tests were found under `frontend/src` (no `*.test.*` files).

## 10.2 Vendored library tests
A large number of tests exist in vendored Motoko libraries (examples):
- `vendor/motoko-base/test/*`
- `vendor/motoko-sha2/test/Test.mo`

These test the third-party libraries, not the project canister logic.

---

# 11. Deployment Configuration

## 11.1 dfx configuration
See **Appendix A.1** for full `dfx.json`.

## 11.2 Frontend dev server
`frontend/vite.config.ts`:
- port: `8080`
- proxy: `/api` -> `http://127.0.0.1:4943`

## 11.3 Environment variables
From `HOW_TO_CONFIGURE.md`:
- `.env.local` (not committed):
  - `VITE_GEMINI_API_KEY`
  - `VITE_EVIDENCE_CANISTER_ID`
  - `VITE_AUDIT_CANISTER_ID`
  - `VITE_DASHBOARD_CANISTER_ID`
  - `VITE_IC_HOST`
- `.env` (committed, but note root `.gitignore` ignores `.env`):
  - `VITE_II_URL=https://identity.ic0.app`

## 11.4 Commands (from `HOW_TO_CONFIGURE.md`)
Local dev:
- `dfx start --clean --background`
- `dfx deploy`
- `npm run dev` (from root runs `npm --prefix frontend run dev`)

Production:
- `npm run build` (frontend)
- `dfx deploy --network ic`

---

# 12. Dependencies, Known Limitations/TODOs, README & Documentation

## 12.1 Dependencies (verbatim files)
Included in **Appendix B**:
- `package.json` (root)
- `frontend/package.json`
- `mops.toml`

## 12.2 Known Limitations / TODO / incomplete areas
### 12.2.1 TODO/FIXME/HACK in project-authored code
- `frontend/index.html` includes:
  - `<!-- TODO: Set the document title to the name of your application -->`

No other `TODO|FIXME|HACK` markers were found under `frontend/src` using the tooling scan.

### 12.2.2 Structural limitations observed
- Evidence file storage in `evidenceFiles : [(Text, Blob)]` uses a simple append-only array; lookup is linear.
- Evidence and custody storage are arrays; many operations do linear scans.
- Download tokens are stored but not removed after redemption.
- `frontend/src/lib/internetIdentity.ts` contains unused/placeholder helper functions (e.g. `extractPrincipalFromDelegation`, mock principal generators) which are not used by the main login flow.

## 12.3 README & documentation
Included in **Appendix C**:
- `frontend/README.md`
- `HOW_TO_CONFIGURE.md`
- `steps.txt`

---

# Appendix A — Deployment & Interface Files (Verbatim)

## A.1 `dfx.json`
```json
{
  "canisters": {
    "evidence": {
      "type": "motoko",
      "main": "canisters/evidence/src/main.mo",
      "candid": "canisters/evidence/evidence.did"
    },
    "audit": {
      "type": "motoko",
      "main": "canisters/audit/src/main.mo",
      "candid": "canisters/audit/audit.did"
    },
    "dashboard": {
      "type": "motoko",
      "main": "canisters/dashboard/src/main.mo",
      "candid": "canisters/dashboard/dashboard.did"
    },
    "internet_identity": {
      "type": "custom",
      "candid": "dependencies/internet_identity.did",
      "wasm": "dependencies/internet_identity_dev.wasm",
      "shrink": false,
      "remote": {
        "id": {
          "ic": "rdmx6-jaaaa-aaaaa-aaadq-cai"
        }
      }
    }
  },
  "defaults": {
    "build": {
      "packtool": "echo --package base vendor/motoko-base/src --package sha2 vendor/motoko-sha2/src --package map vendor/motoko-hash-map/src --package iterext vendor/motoko-iterext/src"
    }
  },
  "version": 1
}
```

## A.2 `canisters/evidence/evidence.did`
```did
type Timestamp = int;

type UserRole = variant { Admin; Investigator; Auditor; Viewer };

type DispositionStatus = variant { Active; Archived; Returned; Destroyed; TransferredOut };

type TransferStatus = variant { Pending; Accepted; Rejected };

type User = record {
  id : principal;
  name : text;
  role : UserRole;
  department : text;
  createdAt : Timestamp;
  lastActive : Timestamp;
  isActive : bool;
};

type EvidenceMetadata = record {
  id : text;
  caseNumber : text;
  description : text;
  evidenceType : text;
  fileSize : nat;
  mimeType : text;
  hash : text;
  owner : principal;
  currentCustodian : principal;
  createdAt : Timestamp;
  updatedAt : Timestamp;
  isActive : bool;
  tags : vec text;
  chainHash : text;
  collectorName : opt text;
  collectorRole : opt text;
  collectionDateTime : opt Timestamp;
  collectionLocation : opt text;
  legalAuthority : opt text;
  deviceSerial : opt text;
  deviceIMEI : opt text;
  deviceMAC : opt text;
  deviceIP : opt text;
  deviceAccountId : opt text;
  storageLocation : opt text;
  packagingType : opt text;
  sealTags : vec text;
  dispositionStatus : DispositionStatus;
  dispositionDateTime : opt Timestamp;
  dispositionAuthority : opt text;
  dispositionMethod : opt text;
};

type CustodyRecord = record {
  id : text;
  evidenceId : text;
  from : principal;
  to : principal;
  timestamp : Timestamp;
  reason : text;
  previousHash : opt text;
  currentHash : text;
  signature : text;
  status : TransferStatus;
  decidedBy : opt principal;
  decidedAt : opt Timestamp;
  decisionNote : opt text;
};

type SystemStats = record {
  totalEvidence : nat;
  activeCases : nat;
  storageUsed : nat;
  users : nat;
};

type IntegrityResult = record {
  isValid : bool;
  computedHash : text;
  storedHash : text;
};

type IntegritySummary = record {
  isValid : bool;
  computedHash : text;
  storedHash : text;
};

type EvidenceReport = record {
  metadata : opt EvidenceMetadata;
  custody : vec CustodyRecord;
  integrity : opt IntegritySummary;
};

service : {
  registerUser : (text, text) -> (User);
  getCurrentUser : () -> (opt User) query;
  approveUser : (principal, UserRole) -> (opt User);
  listUsers : () -> (vec User) query;
  setUserRole : (principal, UserRole) -> (opt User);
  createEvidence : (text, text, text, vec text, blob, text) -> (EvidenceMetadata);
  createEvidenceAdvanced : (
    text,
    text,
    text,
    vec text,
    blob,
    text,
    opt text,
    opt text,
    opt Timestamp,
    opt text,
    opt text,
    opt text,
    opt text,
    opt text,
    opt text,
    opt text,
    opt text,
    opt text,
    vec text,
  ) -> (EvidenceMetadata);
  getEvidence : (text) -> (opt EvidenceMetadata) query;
  listEvidence : () -> (vec EvidenceMetadata) query;
  getEvidenceFile : (text) -> (opt blob) query;
  transferCustody : (text, principal, text) -> (opt CustodyRecord);
  getCustodyChain : (text) -> (vec CustodyRecord) query;
  getMyIncomingTransfers : () -> (vec CustodyRecord);
  getStatistics : () -> (SystemStats) query;
  verifyIntegrity : (text) -> (IntegrityResult);
  generateEvidenceReport : (text) -> (EvidenceReport);
  createDownloadToken : (text, principal) -> (opt text);
  redeemDownloadToken : (text) -> (opt blob);
  updateStorageDetails : (text, opt text, opt text, vec text) -> (opt EvidenceMetadata);
  setDisposition : (text, DispositionStatus, text, text) -> (opt EvidenceMetadata);
  acceptTransfer : (text) -> (opt CustodyRecord);
  rejectTransfer : (text, text) -> (opt CustodyRecord);
}
```

## A.3 `canisters/audit/audit.did`
```did
type Timestamp = int;

type AuditRecord = record {
  id : nat;
  eventType : text;
  userId : principal;
  evidenceId : opt text;
  details : text;
  timestamp : Timestamp;
};

type AuditReport = record {
  startDate : Timestamp;
  endDate : Timestamp;
  totalEvents : nat;
};

service : {
  logEvent : (text, principal, opt text, text) -> (AuditRecord);
  getAuditLogs : (opt Timestamp, opt Timestamp, opt nat) -> (vec AuditRecord) query;
  generateAuditReport : (Timestamp, Timestamp) -> (AuditReport) query;
}
```

## A.4 `canisters/dashboard/dashboard.did`
```did
type SystemStats = record {
  totalEvidence : nat;
  activeCases : nat;
  storageUsed : nat;
  users : nat;
};

service : {
  getStatistics : () -> (SystemStats);
}
```

---

# Appendix B — Dependency Files (Verbatim)

## B.1 Root `package.json`
```json
{
  "name": "chain-of-custody-root",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "postinstall": "npm --prefix frontend install",
    "dev": "npm --prefix frontend run dev",
    "build": "npm --prefix frontend run build",
    "preview": "npm --prefix frontend run preview"
  }
}
```

## B.2 `frontend/package.json`
```json
{
  "name": "vite_react_shadcn_ts",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "build:dev": "vite build --mode development",
    "lint": "eslint .",
    "preview": "vite preview"
  },
  "dependencies": {
    "@dfinity/agent": "^3.4.3",
    "@dfinity/auth-client": "^3.2.4",
    "@dfinity/candid": "^3.4.3",
    "@dfinity/identity": "^3.4.3",
    "@dfinity/principal": "^3.4.3",
    "@hookform/resolvers": "^3.10.0",
    "@radix-ui/react-accordion": "^1.2.11",
    "@radix-ui/react-alert-dialog": "^1.1.14",
    "@radix-ui/react-aspect-ratio": "^1.1.7",
    "@radix-ui/react-avatar": "^1.1.10",
    "@radix-ui/react-checkbox": "^1.3.2",
    "@radix-ui/react-collapsible": "^1.1.11",
    "@radix-ui/react-context-menu": "^2.2.15",
    "@radix-ui/react-dialog": "^1.1.14",
    "@radix-ui/react-dropdown-menu": "^2.1.15",
    "@radix-ui/react-hover-card": "^1.1.14",
    "@radix-ui/react-label": "^2.1.7",
    "@radix-ui/react-menubar": "^1.1.15",
    "@radix-ui/react-navigation-menu": "^1.2.13",
    "@radix-ui/react-popover": "^1.1.14",
    "@radix-ui/react-progress": "^1.1.7",
    "@radix-ui/react-radio-group": "^1.3.7",
    "@radix-ui/react-scroll-area": "^1.2.9",
    "@radix-ui/react-select": "^2.2.5",
    "@radix-ui/react-separator": "^1.1.7",
    "@radix-ui/react-slider": "^1.3.5",
    "@radix-ui/react-slot": "^1.2.3",
    "@radix-ui/react-switch": "^1.2.5",
    "@radix-ui/react-tabs": "^1.1.12",
    "@radix-ui/react-toast": "^1.2.14",
    "@radix-ui/react-toggle": "^1.1.9",
    "@radix-ui/react-toggle-group": "^1.1.10",
    "@radix-ui/react-tooltip": "^1.2.7",
    "@react-three/drei": "^9.122.0",
    "@react-three/fiber": "^8.18.0",
    "@tanstack/react-query": "^5.83.0",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "cmdk": "^1.1.1",
    "date-fns": "^3.6.0",
    "embla-carousel-react": "^8.6.0",
    "framer-motion": "^11.18.2",
    "html5-qrcode": "^2.3.8",
    "input-otp": "^1.4.2",
    "jszip": "^3.10.1",
    "lucide-react": "^0.462.0",
    "next-themes": "^0.3.0",
    "pdf-lib": "^1.17.1",
    "qrcode.react": "^4.2.0",
    "react": "^18.3.1",
    "react-day-picker": "^8.10.1",
    "react-dom": "^18.3.1",
    "react-hook-form": "^7.61.1",
    "react-resizable-panels": "^2.1.9",
    "react-router-dom": "^6.30.1",
    "recharts": "^2.15.4",
    "sonner": "^1.7.4",
    "tailwind-merge": "^2.6.0",
    "tailwindcss-animate": "^1.0.7",
    "three": "^0.166.1",
    "vaul": "^0.9.9",
    "zod": "^3.25.76",
    "zustand": "^4.5.7"
  },
  "devDependencies": {
    "@eslint/js": "^9.32.0",
    "@tailwindcss/typography": "^0.5.16",
    "@types/node": "^22.16.5",
    "@types/react": "^18.3.23",
    "@types/react-dom": "^18.3.7",
    "@vitejs/plugin-react-swc": "^3.11.0",
    "autoprefixer": "^10.4.21",
    "eslint": "^9.32.0",
    "eslint-plugin-react-hooks": "^5.2.0",
    "eslint-plugin-react-refresh": "^0.4.20",
    "globals": "^15.15.0",
    "lovable-tagger": "^1.1.13",
    "postcss": "^8.5.6",
    "tailwindcss": "^3.4.17",
    "typescript": "^5.8.3",
    "typescript-eslint": "^8.38.0",
    "vite": "^5.4.19"
  },
  "optionalDependencies": {
    "@rollup/rollup-linux-x64-gnu": "npm:null@*"
  }
}
```

## B.3 `mops.toml`
```toml
[package]
name = "chain-of-custody-backend"
version = "0.1.0"
description = "Motoko backend for blockchain-based chain of custody system"

[dependencies]
base = "https://github.com/dfinity/motoko-base.git#moc-0.11.0"
sha2 = "https://github.com/timohanke/motoko-sha2.git#v0.1.9"
map = "https://github.com/ZhenyaUsenko/motoko-hash-map.git#v9.0.1"
```

---

# Appendix C — Documentation Files (Verbatim)

## C.1 `frontend/README.md`
```md
# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
```

## C.2 `HOW_TO_CONFIGURE.md`
```md
(See file `HOW_TO_CONFIGURE.md` in repository root for full content; it is 426 lines long and includes prerequisites, environment variables, local replica deployment, and production deployment steps.)
```

## C.3 `steps.txt`
```text
# Landing Page + II Fix Tasks

## Step 1: Fix Internet Identity Local Dev
- [x] Create `frontend/.env` with `VITE_II_URL` pointing to local replica

## Step 2: Upgrade Landing Page
- [x] Rewrite `Login.tsx` — full landing page layout (Nav, Hero with 3D, Feature cards, Stats, CTA, Footer)
- [x] Update `LoginCard.tsx` — slim card for CTA section, cleaner design
- [x] Integrate existing 3D scene into hero section
- [x] Add feature cards (3 columns) with stagger animation
- [x] Add stats/trust strip
- [x] Add full-width CTA banner above footer
- [x] Analyze all frontend pages for professional formatting and feature enhancements [IMPLEMENTATION PLAN](file:///C:/Users/Alinaswe%20simfukwe/.gemini/antigravity/brain/cef7bc24-8611-4d36-bb05-1e58894a22a5/implementation_plan.md)
- [x] Upgrade `DashboardLayout.tsx` with glassmorphism and Global Command Palette
- [x] Refactor `Evidence.tsx` into modular components and add Dialogs
- [x] Transform `Dashboard.tsx` with real-time status hero and activity feed
- [x] Implement Stepped Wizard for `SubmitEvidence.tsx`
- [x] Upgrade `AuditTrail.tsx` to a visual timeline view
- [x] Refine `Analytics.tsx` 3D scenes for premium look
- [x] Final verification and polish across all pages
- [x] Created `walkthrough.md` documented the professional upgrades
- [x] Debug `Evidence.tsx`, `AuditTrail.tsx`, and `Analytics.tsx` functionality
- [x] Remove decorative logo from `Dashboard.tsx` status hero
- [x] Correct data mapping in `EvidenceCard.tsx`
- [x] Fix invalid button sizes in `Custody.tsx`
- [x] Final verification and push
- [x] Fix non-functional login buttons on landing page
- [x] Remove "Network Live" badge from landing page
- [x] Redesign authentication `LoginCard` with premium aesthetic
- [x] Final verification of all visual and functional refinements
- [x] Implement registration flow in `LoginCard.tsx` (Name/Department prompt)
- [x] Check for user approval status during login
- [x] Update `authStore.ts` to reflect full user metadata
- [x] Verify first-user-admin and subsequent-user-viewer logic
```
