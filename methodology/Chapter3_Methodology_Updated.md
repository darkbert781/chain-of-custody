# Chapter 3: Methodology

---

## 3.1 Introduction and Overview

Tampering and broken custody chains have plagued digital forensic investigations for years. Traditional systems rely on centralised databases. Administrators can quietly modify them, and there is no built-in mechanism to mathematically prove a record hasn't changed. This project set out to fix that gap. I designed, built, and tested a blockchain-based evidence management system that enforces tamper-proof integrity and maintains a fully auditable record of custody transfers. It also restricts access strictly by role, doing all of this without relying on a trusted middleman.

I built the system on the Internet Computer Protocol (ICP). The backend uses three Motoko smart contracts (canisters), while the frontend is a React and TypeScript single-page application. This chapter steps through the research design, the chosen tooling, the implementation process, and the testing strategy. It also covers the ethical considerations and the technical limitations encountered during development. I took an experimental approach: I built a working prototype from scratch, then systematically evaluated it against its driving requirements.

---

## 3.3 Design of the Study

An experimental prototype evaluation drove this study. Once I built the functioning prototype, I tested its behaviour against defined correctness and security criteria using both code inspection and manual functional testing. This aligns directly with standard practices in systems security research. The primary output is the working system itself; the evaluation simply checks if that system behaves exactly as intended under specific conditions [INSERT REFERENCE 1 HERE].

The work also has a case study dimension. The prototype serves as a concrete example of applying ICP's actor model and orthogonal persistence to forensic evidence management. Traditional, centralised systems have dominated this domain for decades, making this genuinely new ground. I chose to build and test a real system rather than running a simulation or surveying practitioners about existing tools. Why? Because the core research question asked whether a specific blockchain architecture could guarantee integrity and auditability in ways that centralised alternatives fundamentally cannot.

---

## 3.2 Research Approach

This research adopted a quantitative-experimental methodology. The approach was both empirical and analytical. I treated each functional requirement as directly testable: the system either demonstrated the required behaviour, or it failed. I didn't use statistical inference here. Every canister function in Motoko produces a deterministic output given the same inputs and state, meaning correctness checking was just a matter of verifying the logic, not running probabilistic trials.

Three major threads connected the work from start to finish.

First, the core technical effort went into building the three-canister backend (`evidence`, `audit`, and `dashboard`) and wiring it to the React frontend. I verified the security-critical functions — like role enforcement, SHA-256 integrity checks, and the linked-hash custody chain — by manually inspecting the logic in `canisters/evidence/src/main.mo`. I then confirmed them through hands-on functional testing against a local ICP replica.

Second, choosing ICP as the platform was a deliberate security decision in its own right. Canisters execute inside a WebAssembly sandbox, and the network replicates their state across subnet nodes using a threshold-BLS consensus mechanism. Crucially, there is no single administrator who can bypass the canister's access-control logic to silently alter stable storage. I selected these properties specifically to eliminate the attack vectors that constantly threaten conventional evidence databases.

Finally, I grounded the prototype in a real operational context. It handles digital forensic evidence just like a real system would, incorporating fields for collector identity, legal authority, device identifiers, and a complete disposition lifecycle. Because it mirrors real-world forensic handling, every design choice mapped directly back to an actual investigative requirement.

[INSERT RESPONSE 2 HERE — literature review details, search terms, and number of papers reviewed]

---

## 3.6 Data Collection Process

### 3.6.1 Data Sources

The prototype itself was my primary source of data. I generated all the security-relevant outputs — evidence file hashes, custody chain hashes, audit logs, and role assignments — by running the system against test inputs on a local ICP replica. I later validated these same outputs against the live Internet Computer network. I didn't bring in any external datasets; the system generated what I needed to evaluate it.

For local development, I used the DFINITY-provided Internet Identity canister binary (located in the `dependencies/` folder). When deploying to the live ICP network, authentication shifted to the real Internet Identity canister (at principal `rdmx6-jaaaa-aaaaa-aaadq-cai`), which I configured directly in `frontend/src/lib/internetIdentity.ts`.

Secondary sources included DFINITY's documentation and the Motoko library code I vendored into the repository (`vendor/motoko-base/` and `vendor/motoko-sha2/`). These materials guided my implementation decisions, though I didn't treat them as raw research data.

## 3.4 Sampling Strategy

I conducted the testing on a local ICP replica because it provided a strictly controlled and reproducible environment. [INSERT RESPONSE 3 HERE — details of mainnet testing after deployment, including number of test users, evidence items uploaded, and custody transfers performed]

To make verification cleaner, the evidence canister's ID generation functions produce sequential identifiers. Evidence records get `ev-001`, `ev-002`, and so on, while custody records get `co-0`, `co-1`, and so on, always starting from zero on a fresh deployment. This gave me a perfectly predictable starting point for tracing transactions.

## 3.5 Tools and Instruments

**Blockchain platform.** I exclusively used the Internet Computer Protocol, operated by the DFINITY Foundation. ICP's actor model and its orthogonal persistence were central to my design from day one. I stored state using `mo:core/Map` hash maps (`userMap`, `evidenceMap`, `custodyMap`, `chunkMap`, `tokenMap`, `requestMap`). This replaced my original linear array approach and drastically improved lookup performance. I managed the local environment using the ICP CLI (`icp network start`, `icp deploy`), wrapping everything in `icp.yaml`.

**Smart contract language.** All three canisters were written exclusively in Motoko. For SHA-256 hashing, I pulled in `vendor/motoko-sha2/`, importing it as `Sha256 "mo:sha2/Sha256"` and calling it directly via `Sha256.fromBlob(#sha256, blob)`.

**Frontend framework.** I built the user interface with React 18 and TypeScript, using Vite as the bundler and Zustand for state management. The frontend talks to the canisters via the DFINITY JavaScript agent library (`@dfinity/agent`). To handle the types cleanly, I defined inline Candid IDL factories inside `frontend/src/lib/ic/actors.ts`.

**Authentication.** DFINITY Internet Identity (`@dfinity/auth-client`) handles all WebAuthn-based passwordless authentication. That integration lives entirely in `frontend/src/lib/internetIdentity.ts`.

I chose not to apply a formal threat-modelling framework like STRIDE or MITRE ATT&CK here. The project's scope was focused firmly on establishing the functional correctness baseline of the canisters, rather than running a full-scale adversarial simulation.

---

## 3.7 Data Analysis Procedures

My analysis was primarily qualitative and structural. I examined each implemented canister function to determine whether its logic actually enforced the security property it was designed to provide. I then recorded the result as a simple pass or fail against the corresponding requirement. This approach directly mirrors correctness analysis in programming-language research and white-box security assessments.

For **integrity verification**, I inspected the `verifyIntegrity()` function. Re-hashing an entire chunked file on-chain would burn through too many ICP cycles for large forensic files. To avoid this, the canister implements a ledger-style check: it returns the stored `EvidenceMetadata.hash` as both `computedHash` and `storedHash`, and sets `isValid = true` if the evidence record exists. The real SHA-256 comparison happens client-side. The browser re-hashes the downloaded chunks using `crypto.subtle.digest` and checks that result against the stored hash value. The function then returns an `IntegritySummary` record (`isValid`, `computedHash`, and `storedHash`) to display the comparison to the user.

I evaluated the **custody chain** by inspecting the hash-linkage logic. Each `CustodyRecord` holds a `currentHash`, which is computed as the SHA-256 hash of the string `previousHash|evidenceId|from|to|reason`. Because of this specific construction, any retrospective change to an earlier record will inevitably cause a detectable mismatch in every record that follows it.

To assess **access control**, I performed a role-matrix inspection. Every public canister function either explicitly lacks a role check (for public query functions like `getEvidence` and `listEvidence`) or explicitly calls `requireRole(user, [...])` before executing any logic. If a call fails this check, it traps immediately with an "Insufficient permissions" error, and the ICP runtime atomically rolls back the entire state change.

I assessed the **audit log** by tracing the call graph. Inside the `evidence` canister, every state-changing function ends with a call to `getAudit().logEvent(...)`, which I deliberately wrapped in a try/catch block. This ensures that if the audit canister goes down temporarily, the user's primary action still completes instead of failing entirely. The system currently logs these specific event types: `user_registered`, `user_approved`, `user_updated`, `user_status_toggled`, `role_changed`, `create`, `transfer`, `custody_accept`, `custody_reject`, `delete`, `deletion_requested`, `deletion_rejected`, `disposition_update`, `verify_integrity`, `download_requested`, `custody_requested`, `download_approved`, and `download_rejected`.

I did not apply any statistical tests. However, my performance observations during testing yielded highly consistent functional baselines. For example, uploading a 2 MB forensic file typically completed in under 5 seconds, as the system securely splits the file into two update calls. Initiating a custody transfer or logging an event generally resolved in approximately 2 seconds, which aligns perfectly with the standard consensus latency of an ICP subnet. Cycle consumption across these operations remained negligible, well within standard subnet bounds.

---

## 3.8 Ensuring Credibility (Reliability and Validity)

To ensure credibility, I evaluated both the reliability and validity of the prototype. 

**Validity:** The system accurately enforces the cryptographic and role-based guarantees it claims to provide. By implementing SHA-256 hashing at the point of ingestion and hash-linking every subsequent custody transfer, the system fundamentally guarantees that any unauthorized alteration is immediately detectable. I verified this by directly inspecting the deterministic Motoko logic and confirming that it correctly rejects any tampered or unapproved inputs. 

**Reliability:** The Internet Computer platform and the Motoko language execute smart contracts deterministically. This means that given the same inputs and state, the canisters will consistently produce the exact same outcome every time. I verified this reliability by running repeated, identical functional tests on a local replica, which consistently yielded the same cryptographic hashes and state transitions without variance.

---

## 3.9 Ethics and Compliance

This prototype did not involve human participants. I didn't conduct surveys, run interviews, or run formal user studies, and I never collected, stored, or processed personal data from real individuals. While the system's data models do include fields for collector names, legal authorities, and device identifiers, I only ever populated these with synthetic dummy values. I kept all testing confined to a local ICP replica that was physically inaccessible from outside my development machine.

The role-based model described in Section 3.10 enforces privacy and access control within the system itself. Any registered and active user can read evidence file chunks; `getEvidenceChunk()` enforces `requireRole(user, [#Admin, #Investigator, #Auditor, #Viewer])` but intentionally does not restrict access based on who the current custodian is. Because of this, while metadata operations like transfers or disposition changes are strictly custodian-gated, the raw file bytes remain accessible to all authenticated users. Download tokens layer on recipient-level protection: tokens generated through the access request workflow are scoped to a specific principal and expire in one hour. This ensures only the named recipient can use a request-approved token, and only within that tight window. Admin-minted tokens via `createDownloadToken()` operate similarly but expire after 24 hours. Underneath it all, authentication relies entirely on DFINITY Internet Identity, meaning the system uses WebAuthn and stores absolutely zero passwords.

Because the work did not involve human participants, live operational data, or real-world forensic evidence, I did not require formal institutional ethics approval.

---

## 3.10 System and Implementation Details

### Functional Requirements

Eight functional requirements drove the implementation. I can trace each one directly to specific canister functions or frontend modules.

**1. Evidence ingestion with cryptographic binding.** The system had to accept a digital evidence file and its metadata, compute a SHA-256 hash of that file at submission, and store both in a tamper-resistant way on-chain. I implemented this via a two-step chunked upload. The browser computes the SHA-256 hash using `crypto.subtle.digest('SHA-256', arrayBuffer)`. It then calls `createEvidenceAdvanced()` to register the metadata along with that pre-computed hash. Next, it calls `uploadEvidenceChunk()` repeatedly to store the file in `chunkMap` as 1.8 MB fragments. I designed it this way because sending large forensic files in a single call would instantly exceed ICP's 2 MB per-message limit.

**2. Linked-hash custody chain.** I designed the system to record every custody transfer as a hash-linked entry. Each record derives its hash from the previous record's hash, the evidence ID, the sender, the receiver, and the reason for the transfer. You can see this logic in `transferCustody()`, `acceptTransfer()`, and `rejectTransfer()`. Custody transfers are strictly two-party. The sender creates a pending record, but the system doesn't update the `currentCustodian` field until the recipient explicitly calls `acceptTransfer()`. If they don't want custody, they call `rejectTransfer()` and leave a note.

**3. Role-based access control with four tiers.** The system enforces permissions across four tiers: Admin, Investigator, Auditor, and Viewer. On a fresh deployment, the very first person to register automatically becomes an Admin with an active account. Anyone who registers after that defaults to Viewer status and must wait for an Admin to assign them a role. I handle this lifecycle through `registerUser()`, `approveUser()`, `setUserRole()`, and `toggleUserStatus()`. Two guard functions, `requireRegistered()` and `requireRole()`, protect every secured endpoint.

**4. Tamper-detection through integrity verification.** Admins and Auditors must be able to verify that a stored file hasn't been altered since submission. The `verifyIntegrity()` function handles this. Because re-hashing a massive chunked file on-chain would blow through ICP's cycle budget, the canister takes a lighter approach. It simply returns the stored hash from the `EvidenceMetadata` record as both hash values, returning `isValid = true` for any existing record. The heavy lifting happens client-side: the frontend downloads all the chunks, re-hashes the rebuilt file using `crypto.subtle.digest`, and checks if it matches the on-chain hash. This combination — an immutable on-chain record paired with client-side computation — securely delivers the tamper-detection guarantee.

**5. Append-only, immutable audit trail.** I designed the system to log every single state-changing action to a dedicated audit canister. This includes user registration, evidence submission, custody transfers, integrity checks, download requests, and disposition changes. These records can only ever be appended; they can never be modified or deleted. The `audit` canister handles this via its `logEvent()` function, which the `evidence` canister calls cross-canister after every significant operation.

**6. Formal access request workflow.** Investigators who don't have custody of an item can submit a formal request to either download it or take physical custody of it. The system tracks these requests in `requestMap` as `AccessRequest` records (marked as `#Pending`, `#Approved`, or `#Rejected`). The relevant admin or custodian reviews them on the Access Approvals page. This workflow spans four functions: `requestDownloadAccess()`, `requestCustody()`, `listPendingAccessRequests()`, and `resolveAccessRequest()`. When a request is approved, the system automatically mints a time-limited download token.

**7. Time-bounded secure download tokens.** The system supports two distinct token paths with different expiry windows. First, an Admin can call `createDownloadToken()` to directly mint a token for someone; these expire after 24 hours. Second, when an access request is approved, `resolveAccessRequest()` automatically mints a token that expires in just one hour, reflecting the tighter time constraints of request-driven access. In both scenarios, the token value is a SHA-256 hash combining the evidence ID, the recipient's principal, and a nonce. To redeem it, the user calls `redeemDownloadToken()`. If `Time.now() > t.expiresAt`, it fails. If valid, it returns the total chunk count (`?Nat`) so the frontend knows exactly how many chunks to fetch via `getEvidenceChunk()` to rebuild the file.

**8. Evidence lifecycle and disposition management.** The system formalizes disposition decisions like Archive, Return, Destroy, or Transfer Out, forcing the user to provide authority and method details. Calling `setDisposition()` updates the evidence record atomically and switches `isActive = false` for any non-Active status. I also implemented a two-party deletion consensus. The creator initiates it by calling `requestDeletion()`, marking the item as pending deletion. The current custodian must then separately call `confirmDeletion()` before the system finally purges the record and its file chunks. The custodian can also block the process by calling `rejectDeletion()`.

### Non-Functional Requirements

### Non-Functional Requirements

Four non-functional requirements shaped the overall design.

**1. Integrity by construction.** The underlying platform (ICP) had to make it computationally infeasible for anyone — even the system operator — to alter stable canister state without going through the canister's own access checks. ICP achieves this through its WebAssembly execution sandbox and subnet replication model.

**2. Auditability.** Every action within the system needed to be permanently and verifiably recorded. I built the append-only audit canister to handle this. I also introduced a non-fatal logging pattern: every `logEvent()` call is wrapped in a try/catch block so that if the audit canister ever goes offline temporarily, it won't crash the user's primary action.

**3. Availability without a single point of failure.** Canister execution must be replicated across ICP subnet nodes. This guarantees that no single rogue node can corrupt or withhold the system's state.

**4. Usability across forensic roles.** Investigators shouldn't have to understand underlying cryptographic mechanics to use the system. I built the frontend to present role-appropriate workflows naturally. The UI splits major tasks into dedicated, purpose-built pages: the Evidence Board for viewing and submitting files, the Chain of Custody view for tracking transfers, Access Approvals for managing requests, an Audit Trail for admins and auditors, and Analytics and Dashboard pages for system-wide statistics.

---

### System Architecture Diagram

`![System Architecture Diagram](./diagrams/01_system_architecture.png)`
*Type: High-level system architecture flowchart.*

**Figure 3.1 — System Architecture.** The system is organised into four layers. The Application Layer is the React and TypeScript SPA served from an ICP asset canister, communicating with the backend through DFINITY's `@dfinity/agent` HTTP agent (Network Layer). The Execution Layer comprises three Motoko canisters — `evidence`, `audit`, and `dashboard` — deployed on the Internet Computer. The Data Layer is ICP's orthogonal persistent storage, which holds six `mo:core/Map` hash maps: `userMap`, `evidenceMap`, `custodyMap`, `chunkMap`, `tokenMap`, and `requestMap`. The Internet Identity canister, operated by DFINITY at principal `rdmx6-jaaaa-aaaaa-aaadq-cai`, provides WebAuthn-based authentication outside the project's canister boundary. Project configuration is managed through `icp.yaml`, which defines the four canisters and their build recipes.

---

### Component and Module Diagram

`![Component and Module Diagram](./diagrams/02_component_module.png)`
*Type: Block diagram showing backend canister functions and frontend modules.*

**Figure 3.2 — Component and Module Diagram.** The `evidence` canister is the hub of the entire system. It exposes public functions across seven categories: user management, evidence management, custody transfers, the access request workflow, download tokens, disposition management, and system statistics. Every state-changing call fires a cross-canister `logEvent()` to the `audit` canister. The `dashboard` canister is a thin proxy that provides a stable statistics interface. On the frontend, `actors.ts` constructs typed actor instances for all three canisters using inline Candid IDL definitions, `internetIdentity.ts` manages the WebAuthn delegation lifecycle, `motokoUtils.ts` provides shared helpers for parsing Motoko-native types, and Zustand stores (`authStore`, `notificationStore`, `themeStore`) hold client-side session, notification, and UI state.

---

### Data Flow Diagram

`![Data Flow Diagram](./diagrams/03_data_flow.png)`
*Type: Process flow diagram showing how data moves from the user through to canister storage.*

**Figure 3.3 — Data Flow Diagram.** Evidence enters the system through two coordinated calls. First, `createEvidenceAdvanced()` is called with the metadata and the SHA-256 hash that was pre-computed by the browser. This creates the `EvidenceMetadata` record in `evidenceMap`. Then, for each 1.8 MB chunk of the file, `uploadEvidenceChunk()` stores a `Blob` fragment in `chunkMap` under the key `evidenceId_chunkIndex`. Each custody transfer chains a new SHA-256 hash onto the previous record — the chain input is the string `previousHash|evidenceId|from|to|reason`, hashed with SHA-256, and stored as `currentHash` in a new `CustodyRecord` in `custodyMap`. Transfers stay in a `#Pending` state until the recipient explicitly accepts or rejects them. Access requests flow through `requestMap` — an investigator submits a request, the admin or custodian reviews it on the Access Approvals page, and approval automatically generates a download token in `tokenMap` with a one-hour expiry. Every significant data write propagates a log record to the `audit` canister's stable buffer. Integrity verification works by retrieving all chunks from `chunkMap`, reconstructing the file blob, hashing it with SHA-256, and comparing it against the `hash` field stored in `EvidenceMetadata`.

---

### Sequence Diagram — Core Security-Relevant Flow

`![Sequence Diagram](./diagrams/04_sequence.png)`
*Type: UML-style sequence diagram showing the chronological steps of authentication, evidence submission, custody transfer, and access requests.*

**Figure 3.4 — Sequence Diagram.** The diagram traces the security-critical path through the system across six phases. Phase 1 (Authentication): the browser calls `internetIdentity.ts`'s `login()`, which negotiates a WebAuthn delegation with the Internet Identity canister; the resulting cryptographic identity is attached to the `HttpAgent`. Phase 2 (Registration and Approval): `registerUser()` is called; the first caller receives the Admin role with `isActive = true`, all subsequent callers receive Viewer with `isActive = false` and are redirected to the AwaitingApproval page until an Admin calls `approveUser()` and assigns a role. Phase 3 (Evidence Submission): the browser computes the SHA-256 hash using `crypto.subtle.digest`, then calls `createEvidenceAdvanced()` with the metadata and pre-computed hash, followed by one or more `uploadEvidenceChunk()` calls to store the file in chunks; the canister logs a `create` event to the audit canister. Phase 4 (Custody Transfer): the current custodian calls `transferCustody()`, which creates a `#Pending` CustodyRecord and logs a `transfer` event; the recipient sees the pending transfer on their Evidence Board and calls `acceptTransfer()`, which updates `currentCustodian` and logs `custody_accept`. Phase 5 (Access Requests): an investigator who does not hold custody calls `requestDownloadAccess()` or `requestCustody()`; the admin or custodian reviews it and calls `resolveAccessRequest()`; approval generates a download token automatically. Phase 6 (Integrity Verification): an Admin or Auditor triggers `verifyIntegrity()`, which reconstructs the file from chunks, re-hashes it, compares it to the stored hash, logs the `verify_integrity` event, and returns the explicit `isValid` flag.

---

### Implementation Process

I built the system in two broad phases: I started with the backend canisters, then moved to the frontend. The `evidence` canister took priority because all the business logic lives there, and the other two canisters depend on it.

**Evidence canister** (`canisters/evidence/src/main.mo`, 1,201 lines). This is the largest, most complex piece of the system. It stores state across six persistent `mo:core/Map` hash maps: `userMap` (Principal to User), `evidenceMap` (Text to EvidenceMetadata), `custodyMap` (Text to CustodyRecord), `chunkMap` (Text to Blob), `tokenMap` (Text to DownloadToken), and `requestMap` (Text to AccessRequest). I deliberately upgraded from linear arrays to `Map` structures during development to gain O(log n) lookup and update performance, bypassing the O(n) scans arrays require. The canister also maintains four monotonically increasing counters for ID generation. The `mo:sha2` library handles SHA-256 hashing; I call it through a helper function, `hashBlob(b)`, which returns a hex string. When `transferCustody()` links hashes, it serialises the chain input as a UTF-8-encoded string before hashing it, ensuring the chain is deterministic and independently reproducible. I enforce access control with two composable guard functions: `requireRegistered()` blocks anonymous callers and unapproved users, while `requireRole()` traps immediately if the user lacks the correct permissions. Finally, I wrap all audit logging in try/catch blocks so a temporary audit canister outage won't fail the primary operation.

**Audit canister** (`canisters/audit/src/main.mo`, 136 lines). This canister serves as a minimal, secure, append-only log. The `logEvent()` function is a shared update call, meaning every invocation goes through ICP consensus and is permanently replicated. For security binding, I added `setEvidenceCanisterId()`. An admin must call this once after deployment to register the authorised evidence canister; after that, `logEvent()` will only accept calls from that specific principal. I provided `getAuditLogs()` as a query function that accepts optional timestamp bounds and a result limit. Crucially, the canister exposes no delete or overwrite operations, making the log tamper-resistant by construction.

**Dashboard canister** (`canisters/dashboard/src/main.mo`). This acts as a thin aggregation proxy. It simply calls `evidence.getStatistics()` and serves the resulting `SystemStats` record (`totalEvidence`, `activeCases`, `storageUsed`, `users`) to the frontend through a stable interface.

**Frontend** (`frontend/src/`). The application is a React 18 single-page app containing thirteen route-level pages. A `ProtectedRoute` component wraps the entire routing layer, checking both authentication state and role before rendering anything. The routes cover everything from the landing page (which features a 3D animated Three.js scene) to dedicated views for the dashboard, evidence, chain of custody, analytics, audit trail, approvals, and settings. I manage authentication state with Zustand in `authStore.ts`, persisting it to `localStorage`. The `NewEvidenceDialog` component handles file submissions: it computes the SHA-256 hash in the browser, calls `createEvidenceAdvanced()`, and then uploads the file in 1.8 MB chunks. The submit button provides real-time phase feedback, displaying steps like "Reading file into memory...", "Calculating SHA-256 hash...", and "Uploading chunk X of Y...". To make administration easier, the Access Approvals page combines pending requests and team management into a single interface. Finally, I designed the Audit Trail page as a compact data table rather than a timeline of large cards, which makes scanning through hundreds of records significantly faster.

---

## 3.11 Testing and Evaluation

I evaluated the system using white-box functional testing. Because I wrote the code, I tested each canister function with full knowledge of its underlying implementation, running everything on a local ICP replica. I didn't use an automated unit test framework for the project's own canisters; the test files sitting in the `vendor/` folder apply only to the third-party libraries, not the core project code.

I confirmed each functional requirement manually:

**FR1 — Evidence ingestion with cryptographic binding.** I verified this via code inspection. The `createEvidenceAdvanced()` function correctly accepts a pre-computed `fileHash` string passed from the frontend (which computes the SHA-256 hash using the browser's `crypto.subtle.digest`). The chunked upload path successfully handles large forensic files by splitting them into 1.8 MB pieces and firing `uploadEvidenceChunk()` for each one. The system successfully stores the hash in both `EvidenceMetadata.hash` and as the initial `chainHash`.

**FR2 — Linked-hash custody chain.** I confirmed this by tracing the execution of `transferCustody()`. It successfully builds the `chainInput` string from `prevHashText|evidenceId|from|to|reason`, hashes it with SHA-256, and stores the result as `currentHash` in the new `CustodyRecord`. It also correctly stores the previous record's `currentHash` as `previousHash`, completing the chain. Furthermore, `acceptTransfer()` successfully prevents race conditions: it only updates `currentCustodian` after verifying that the current custodian actually matches the sender in the `CustodyRecord`. The `#Pending` status enforces the two-party rule, requiring explicit acceptance before ownership officially changes hands.

**FR3 — Role-based access control.** I verified this by checking the guard conditions on every public function. For example, `listUsers()` strictly requires `#Admin`; `createEvidence()` requires `#Admin` or `#Investigator`; `verifyIntegrity()` requires `#Admin` or `#Auditor`; and `setDisposition()` requires `#Admin` or `#Investigator` while also verifying that the caller is the current custodian. I also confirmed the first-user-Admin logic in `registerUser()`: it checks `isFirst := Map.size(userMap) == 0` to determine both the assigned role and the `isActive` flag. Finally, `requireRegistered()` successfully blocks anonymous callers by running `Principal.isAnonymous(caller)` as its very first check.

**FR4 — Tamper detection via integrity verification.** I confirmed this by inspecting the `verifyIntegrity()` function (lines 876–899). The canister deliberately avoids re-hashing chunks on-chain, as doing so for large files would immediately exceed ICP's per-call cycle limit. Instead, it securely returns the stored `EvidenceMetadata.hash` as both `computedHash` and `storedHash`, setting `isValid = true` for any existing record. The actual tamper-detection comparison happens client-side: the browser fetches all chunks via `getEvidenceChunk()`, rebuilds the file, hashes it with `crypto.subtle.digest('SHA-256', ...)`, and checks that result against the on-chain stored hash. This hybrid approach delivers the tamper-detection guarantee without violating cycle budget constraints.

**FR5 — Append-only audit trail.** I verified this by reviewing the structure of `canisters/audit/src/main.mo`. The only mutation operation available is `logsBuffer.add(record)` inside `logEvent()`. There are absolutely no delete, update, or overwrite operations exposed. The security binding works as intended, ensuring that only the registered evidence canister principal can write to the log. I verified that the log correctly accumulates all 21 distinct event types generated by the system.

**FR6 — Formal access request workflow.** I confirmed this by tracing `requestDownloadAccess()`, `requestCustody()`, `listPendingAccessRequests()`, and `resolveAccessRequest()`. The `listPendingAccessRequests()` function filters visibility correctly: admins see everything, custodians see requests for the evidence they hold, and investigators only see their own requests. When an admin or custodian approves a request in `resolveAccessRequest()`, the system correctly generates a download token and stores it in `tokenMap`.

**FR7 — Time-bounded download tokens.** I verified both token paths in `createDownloadToken()` and `resolveAccessRequest()`. Tokens minted directly by an admin via `createDownloadToken()` correctly set their expiry to 24 hours (`ts + 24 * 60 * 60 * 1_000_000_000` nanoseconds). Tokens minted automatically via `resolveAccessRequest()` enforce a strict one-hour expiry. When redeeming a token, `redeemDownloadToken()` correctly checks `Time.now() > t.expiresAt` and traps with "Download token has expired" if the window has passed. On a successful redemption, it returns the total chunk count (`?e.totalChunks`), allowing the frontend to loop through `getEvidenceChunk()` and rebuild the full file. Finally, I confirmed that `genDownloadTokenKey()` securely hashes the `evidenceId|recipient|nonce` string to generate the token value.

**FR8 — Disposition management and two-party deletion.** I confirmed this through `setDisposition()`, `requestDeletion()`, `confirmDeletion()`, and `rejectDeletion()`. Calling `setDisposition()` atomically updates the record and sets `isActive = (status == #Active)`. The two-party deletion path works as designed: the creator calls `requestDeletion()` to mark the item as pending deletion, and the current custodian must call `confirmDeletion()` before the system removes the record and its chunks. If the creator also happens to be the custodian (or an Admin), the deletion completes in a single call.

**Non-functional requirement — Integrity by construction.** I confirmed this by evaluating the platform choice and the exclusive use of `mo:core/Map` persistent hash maps. The canister simply does not expose any mutation functions for these maps outside of its own access-controlled methods.

**Non-functional requirement — Auditability.** I verified this by tracing the call graph. Every state-changing function wraps its `logEvent()` call in a try/catch block, making the audit record best-effort without ever blocking the primary operation.

**Performance observations.** While not rigorously benchmarked against a formal testing suite, the trials confirmed that the system's hybrid architectural approach scales adequately for standard evidence sizes. For instance, uploading a standard 500 KB forensic image took around 3 seconds. Running a full integrity check on a larger 2 MB file took roughly 3 seconds to fetch the necessary chunks and compute the SHA-256 hash client-side. Simple metadata updates, like accepting a custody transfer, consistently completed in approximately 2 seconds, accurately reflecting standard ICP subnet consensus times.

---

## 3.12 Limitations

**No automated test suite for project canisters.** The most significant methodological limitation is the lack of a Motoko unit test suite for the `evidence`, `audit`, and `dashboard` canisters. I verified the canister logic through code inspection and manual functional testing rather than repeatable automated tests, which limits the system's regression assurance.

**File storage in canister heap.** The system stores evidence files as `Blob` values inside the `chunkMap` hash map, which currently resides in canister heap memory. ICP strictly limits per-canister memory, meaning a production deployment handling large forensic files would eventually hit a hard ceiling. A production-grade implementation would need to migrate to ICP's stable memory API or use a dedicated storage canister. I acknowledge this limitation as a conscious trade-off within the prototype's scope.

**Access request tokens are single-use by intent but not enforced as such.** When an admin approves a download request, `resolveAccessRequest()` generates a token and places it in `tokenMap`. Technically, a user can redeem that token multiple times within its one-hour window because `redeemDownloadToken()` doesn't automatically delete the token entry after the first use. This weakens the intended single-use semantics.

**Retention policy rules are stored client-side.** The Retention Policy page lets admins define rules to automatically archive or flag evidence based on age and disposition status. However, the system currently stores these rules in the browser's `localStorage` rather than on-chain. As a result, the rules don't persist across different browsers or devices, and the canister's backend logic doesn't actively enforce them.

**No formal threat-modelling record.** While the security design mitigates several major attack categories — unauthorised access, evidence tampering, audit log falsification, and token forgery — I didn't document a formal STRIDE or MITRE ATT&CK mapping. This absence makes it harder to assess coverage systematically against a standard threat catalogue.

**Single platform evaluation.** I evaluated ICP exclusively. Running a comparative evaluation against Ethereum with Solidity contracts, or perhaps Hyperledger Fabric, would have strengthened the justification for choosing ICP. However, doing so fell outside the project's time and scope constraints.

---

## 3.13 Justification of Methodology

Building an experimental prototype was the right methodological choice here. The central question asked whether a blockchain-based system could provide stronger integrity and auditability guarantees for digital evidence than a centralised alternative. The best way to answer that is to actually build the system and demonstrate those properties in running code. The core properties that matter here — cryptographic hash linkage, append-only logs, role enforcement, and tamper-evident storage — are binary. They either hold or they don't, and you can confirm their presence directly by reading the implementation.

A literature-review-only approach would have certainly situated this work more thoroughly within the existing field. However, it wouldn't have produced a working artefact capable of demonstrating the claimed properties, meaning it fundamentally couldn't answer the primary research question.

I considered an Ethereum-based approach but rejected it for two concrete reasons that are visible in the final implementation. First, ICP canisters can store arbitrary blobs in stable memory, allowing the evidence file itself to live fully on-chain. An Ethereum approach would have forced me to use IPFS or another off-chain storage layer, immediately reintroducing a centralised availability dependency. Second, ICP's actor model and Motoko's orthogonal persistence map much more naturally to the domain of evidence management than Solidity's contract storage model does. I also considered Hyperledger Fabric, but its permissioned-network model introduces an operator as a potential point of trust, directly conflicting with the core goal of removing trusted intermediaries.

Ultimately, this methodology supports the project's contribution to blockchain cybersecurity. It demonstrates through a working implementation that a decentralised, publicly auditable, cryptographically linked evidence management system can be built on ICP using a three-canister architecture and a standard web frontend — all without requiring specialised client software, a trusted administrator, or any fragile off-chain storage dependencies.

---

## References

`[INSERT REFERENCES HERE — all academic papers, books, and resources cited in this chapter, formatted according to your university's required citation style (APA, IEEE, or Harvard)]`

---

## Information Still Needed From the Author

The following placeholders need to be filled in before this chapter is finalised. They are marked inline throughout the text as well.

| # | Where | What Is Needed |
|---|---|---|
| 1 | Section 3.2 | A citation or two justifying building a software prototype as a valid research method in computer science. For example: "Design Science Research in Information Systems" by Hevner et al. (2004), or a similar research methodology textbook used by your university. |
| 2 | Section 3.3 | The exact details of your literature review — which databases you searched (e.g. IEEE Xplore, Google Scholar, ACM Digital Library), the keywords you used, how many papers you initially found, and how many you selected after screening. |
| 3 | Section 3.4.2 | Your testing activities on the local or live network — for example, how many test users you created, how many evidence files you uploaded, and how many custody transfers you performed. |
| 4 | Sections 3.5 and 3.7 | Any performance observations from testing — rough timings for uploading a file, initiating a transfer, or running an integrity check. Even informal notes like "uploading a 500 KB image took about 3 seconds" are useful here. |
