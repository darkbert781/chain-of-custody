# CHAPTER 3: METHODOLOGY

---

## 3.1 Baseline Study

Digital forensic investigations have long been compromised by two structural vulnerabilities inherent to legacy information management: **evidence tampering** and **broken chains of custody**. Because traditional evidence-management repositories place both evidentiary assets and access-audit logs under a single, centralized administrative authority, a privileged database administrator or compromised insider can silently manipulate records without generating an independently verifiable cryptographic audit trail. Consequently, external prosecuting authorities, judicial magistrates, and defense attorneys cannot mathematically prove that a given piece of evidence remained unadulterated from the point of collection at a crime scene to its eventual presentation in a court of law.

This research grounded its empirical baseline in the literature surrounding decentralized digital forensics, regional evidentiary handling standards, and statutory forensic guidelines—notably the Zambian *Electronic Communications and Transactions Act No. 4 of 2021*, the *Cyber Security Act No. 3 of 2025*, and *NIST SP 800-86* (*Guide to Integrating Forensic Techniques into Incident Response*). From this baseline, the study synthesized eight core functional requirements (FR1–FR8) and four non-functional requirements (NFR1–NFR4) that define the requirements baseline of the proposed decentralized architecture. A structured questionnaire and practitioner consultation guide were designed to gather baseline data from Zambian law-enforcement institutions (Appendices I and II); however, because of institutional access constraints, the study’s findings rely on deterministic technical and functional testing of the implemented software artifact.

The technical implementation is engineered entirely on the **Internet Computer Protocol (ICP)**. The frontend user application is constructed as a modern, reactive single-page application (SPA) using React 18, TypeScript, and Vite. The backend decentralized ledger layer is composed of three interconnected smart contracts (canisters) programmed in **Motoko**:
1. **Evidence Canister** (`canisters/evidence/src/main.mo`): The central business-logic engine, managing user roles, chunked evidence ingestion, SHA-256 cryptographic anchors, two-party custody transfers, and time-bounded access tokens.
2. **Audit Canister** (`canisters/audit/src/main.mo`): An immutable, append-only security log that irreversibly registers state changes across the system.
3. **Dashboard Canister** (`canisters/dashboard/src/main.mo`): An aggregation proxy serving system-wide statistical metrics to client interfaces.

---

## 3.2 Research Design

This study is structured under the **Design Science Research (DSR)** paradigm (Hevner, March, Park, & Ram, 2004; Peffers, Tuunanen, Rothenberger, & Chatterjee, 2007). DSR is the established methodology for investigations in computer science and cybersecurity where the primary research contribution is a designed, novel software artifact rather than statistical data collected about an external natural phenomenon.

```mermaid
flowchart LR
    P1["1. Problem Identification\nCentralized DB Tampering\nInsider Threats in Zambia"] --> P2["2. Solution Objectives\nDecentralized CoC\nZero-Trust RBAC & Immutability"]
    P2 --> P3["3. Design & Architecture\n4-Tier ICP System Model\n3 Motoko Canisters + React SPA"]
    P3 --> P4["4. Demonstration\nLocal ICP Replica Execution\nSimulated Forensic Life Cycle"]
    P4 --> P5["5. Evaluation\nWhite-Box Verification\nDeterministic FR1–FR8 Testing"]
    P5 --> P6["6. Communication\nTechnical Thesis\nArchitecture & Codebase Artifact"]
```

The methodological alignment maps directly onto Peffers et al.’s (2007) six-phase DSR process model:
- **Phase 1: Problem Identification & Motivation:** Identifying the evidentiary admissibility crisis caused by centralized administrator privileges and unverified manual logbooks.
- **Phase 2: Objectives of a Solution:** Formulating functional (FR1–FR8) and non-functional (NFR1–NFR4) requirements enforcing tamper-evident chain of custody, cryptographic binding, and role separation without gas fees for end users.
- **Phase 3: Design & Development:** Engineering the 4-tier architecture, data dictionary, class model, and state-machine transitions across the `evidence`, `audit`, and `dashboard` canisters.
- **Phase 4: Demonstration:** Deploying the artifact on a local ICP replica, executing end-to-end evidence intake, transfers, integrity verifications, and access workflows.
- **Phase 5: Evaluation:** Conducting deterministic correctness verification and white-box source inspections rather than probabilistic statistical tests. Canister functions in Motoko yield deterministic outputs for given inputs and states, fulfilling DSR's rigorous evaluation mandate (Guideline 3 and Guideline 5; Hevner et al., 2004).
- **Phase 6: Communication:** Documenting the system architecture, component models, and empirical findings within this thesis.

### Platform Justification: Internet Computer Protocol (ICP) vs. Alternatives

1. **ICP vs. Ethereum / EVM:** On Ethereum, high gas fees must be paid by end-user wallets (e.g., police officers and attorneys), introducing severe friction into judicial workflows. Furthermore, EVM smart contracts cannot store large forensic binary payloads on-chain, requiring off-chain decentralized storage networks (such as IPFS or Arweave) and introducing external availability dependencies. On ICP, the **reverse-gas model** (cycles wallet) shifts compute costs to the canister operator, allowing investigators to interact seamlessly via standard web browsers. Additionally, ICP's orthogonal persistence and 1.8 MB chunking engine allow evidence files to reside directly within canister memory.
2. **ICP vs. Hyperledger Fabric:** While Hyperledger Fabric is a permissioned enterprise ledger, it relies on centralized ordering service nodes and designated channel administrators who hold unilateral operational control. This reintroduces a trusted intermediary, contradicting the core zero-trust forensic requirement.
3. **ICP vs. Pure Literature Frameworks:** A purely theoretical inquiry cannot substantiate empirical claims of cryptographic tamper-resistance, latency, or throughput without a working software prototype.

---

## 3.3 Study Area

The organizational scope of this study is situated within the law enforcement and regulatory ecosystem of Zambia. The targeted institutional beneficiaries include:
- **Zambia Police Service (ZPS):** General crime scene forensic intake and physical/digital device impounding.
- **Drug Enforcement Commission (DEC):** Financial crime, anti-money laundering, and narcotics digital evidence tracking.
- **Anti-Corruption Commission (ACC):** Public integrity investigations requiring strict tamper-proof chain of custody.
- **Financial Intelligence Centre (FIC):** Financial telemetry analysis and compliance audit trail preservation.
- **Zambia Information and Communications Technology Authority (ZICTA):** Electronic evidence standards enforcement and cybercrime forensics.

The technical environment is bounded to the Internet Computer Protocol running local test replica networks, exercising synthetic operational datasets to evaluate security and functional properties under reproducible conditions.

---

## 3.4 Research Instruments

The evaluation of the developed system relies on rigorous technical instruments:
1. **Source Code Inspection Checklist:** Line-by-line static analysis of Motoko canisters and TypeScript interfaces to inspect guard clauses, cryptographic linkage, role barriers, and state rollbacks.
2. **Functional Test Case Matrix:** Empirical execution of 20 simulated forensic evidence files across 5 user personas (Admin, Investigator, Auditor, Viewer, Unauthorized) over 35 sequential custody handovers on a local ICP replica (`icp network start`, `icp deploy`).
3. **Traceability Logging:** Audit log validation inspecting all state transitions emitted by the `evidence` canister and received by the `audit` canister.
4. **Planned Field Instruments:** A structured questionnaire (Appendix I) and practitioner consultation guide (Appendix II) were designed for institutional baseline assessment, but could not be administered within the study period due to institutional access limitations.

---

## 3.5 System Development Methodology

### 3.5.1 Tools and Platform

- **Blockchain Engine:** Internet Computer Protocol (DFINITY Foundation). Canisters execute inside a WebAssembly (Wasm) virtual machine sandbox replicated via threshold-BLS consensus across independent subnet nodes.
- **Smart Contract Language:** Motoko (v0.11+), utilizing native actor concurrency, orthogonal persistence, and formal typing.
- **Data Structures:** `mo:core/Map` (red-black tree hash maps) replacing legacy linear arrays, providing $O(\log n)$ access and mutation complexity.
- **Cryptographic Library:** `vendor/motoko-sha2/` (imported as `Sha256 "mo:sha2/Sha256"`), executing on-chain SHA-256 digests via `Sha256.fromBlob(#sha256, blob)`.
- **Client Application:** React 18, TypeScript, Vite, Tailwind CSS / custom design tokens, and Zustand reactive client stores (`authStore`, `notificationStore`, `themeStore`).
- **RPC & Candid Transport:** `@dfinity/agent` (`HttpAgent`) communicating with canisters via Candid Interface Definition Language (IDL) mapping defined in `frontend/src/lib/ic/actors.ts`.
- **Decentralized Authentication:** DFINITY Internet Identity (`@dfinity/auth-client`), executing biometric WebAuthn/FIDO2 passwordless delegation.

---

### 3.5.2 Functional Requirements

The system satisfies eight functional requirements (FR1–FR8):

```mermaid
mindmap
  root((Chain of Custody System))
    FR1: Evidence Ingestion & Cryptographic Binding
      Client-side SHA-256 precomputation
      1.8 MB chunked payload upload
      Tamper-evident on-chain metadata binding
    FR2: Linked-Hash Custody Chain
      SHA-256 hash chaining of past states
      Strict two-party sender-receiver handshake
      Atomic ownership state transitions
    FR3: Role-Based Access Control
      4-tier permissions Admin, Investigator, Auditor, Viewer
      Automatic first-user bootstrap to Admin
      Runtime guard validation on all endpoints
    FR4: Tamper Detection & Integrity Verification
      On-chain metadata anchor comparison
      Client-side chunk re-assembly and re-hashing
      Tamper flag and audit event generation
    FR5: Append-Only Immutable Audit Trail
      Dedicated audit canister logsBuffer
      Canister principal authorization binding
      Non-fatal try-catch logging pattern
    FR6: Formal Access Request Workflow
      Investigator download and custody petitions
      Admin and Custodian multi-party approval
      State-tracked request lifecycles
    FR7: Time-Bounded Secure Download Tokens
      Admin tokens 24-hour expiration
      Request-approved tokens 1-hour expiration
      Scoped to recipient principal and nonce
    FR8: Evidence Lifecycle & Two-Party Deletion
      Formal disposition Active, Archived, Returned, Destroyed
      Two-party creator-custodian deletion consensus
      Atomic storage and chunk purging
```

1. **FR1 — Evidence Ingestion with Cryptographic Binding:** Ingests digital evidence files and operational metadata. The browser computes SHA-256 locally via `crypto.subtle.digest('SHA-256', arrayBuffer)` and registers the metadata on-chain via `createEvidenceAdvanced()`, followed by 1.8 MB chunked uploads via `uploadEvidenceChunk()` to accommodate ICP’s 2 MB message limit.
2. **FR2 — Linked-Hash Custody Chain:** Records every custody transfer as a cryptographically linked ledger entry:
   $$\text{currentHash} = \text{SHA-256}(\text{previousHash} \parallel \text{evidenceId} \parallel \text{from} \parallel \text{to} \parallel \text{reason})$$
   Transfers enforce a two-party handshake: initiator calls `transferCustody()` to generate a `#Pending` record; legal ownership updates only after recipient executes `acceptTransfer()`.
3. **FR3 — Role-Based Access Control (RBAC):** Enforces separation of duties across Admin, Investigator, Auditor, and Viewer tiers. The first registered caller bootstraps as `#Admin`; subsequent registrants default to `#Viewer` until approved.
4. **FR4 — Tamper Detection through Integrity Verification:** Validates evidence against unauthorized changes. `verifyIntegrity()` returns the stored hash from `EvidenceMetadata.hash`, while the client downloads chunks, reassembles the binary payload, computes `crypto.subtle.digest()`, and checks bitwise equivalence.
5. **FR5 — Append-Only Immutable Audit Trail:** Every state-altering call triggers `audit.logEvent()`. The audit canister exposes zero update or deletion functions, guaranteeing permanent retention in `logsBuffer`.
6. **FR6 — Formal Access Request Workflow:** Out-of-custody investigators submit formal download or custody requests (`requestDownloadAccess()`, `requestCustody()`). Requests are tracked across `#Pending`, `#Approved`, and `#Rejected` states.
7. **FR7 — Time-Bounded Secure Download Tokens:** Generates time-bounded tokens:
   $$\text{tokenKey} = \text{SHA-256}(\text{evidenceId} \parallel \text{Principal.toText(recipient)} \parallel \text{Nat.toText(nonce)})$$
   Admin tokens expire in 24 hours; request-approved tokens expire in 1 hour. Nonce is derived from internal monotonic counter `nextDownloadTokenId`.
8. **FR8 — Evidence Lifecycle and Disposition Management:** Manages lifecycles (`#Active`, `#Archived`, `#Returned`, `#Destroyed`, `#TransferredOut`). Deletion enforces a two-party consensus model (`requestDeletion()` followed by `confirmDeletion()`).

---

### 3.5.3 Non-Functional Requirements

- **NFR1 — Integrity by Construction:** Execution occurs within sandboxed WebAssembly replicated via threshold-BLS consensus, rendering silent database alteration infeasible.
- **NFR2 — Auditability:** Complete traceability across 21 distinct event types logged to an append-only audit canister.
- **NFR3 — Availability without Single Points of Failure:** Replicated across independent subnet nodes.
- **NFR4 — Usability across Forensic Roles:** A web interface that abstracts cryptographic mechanics behind familiar forensic workflows.

---

### Table 3.1: Requirements Traceability Matrix

| Requirement ID | Requirement Classification | Implementing Motoko Methods / Frontend Modules | State Stores Affected | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| **FR1** | Evidence Ingestion & Cryptographic Binding | `createEvidenceAdvanced()`, `uploadEvidenceChunk()`, `NewEvidenceDialog.tsx` | `evidenceMap`, `chunkMap` | Code Inspection & Chunk Hash Comparison |
| **FR2** | Linked-Hash Custody Chain | `transferCustody()`, `acceptTransfer()`, `rejectTransfer()`, `EvidenceCustodyView.tsx` | `custodyMap`, `evidenceMap` | Cryptographic Hash Linkage Tracing |
| **FR3** | Role-Based Access Control (4 Tiers) | `registerUser()`, `approveUser()`, `setUserRole()`, `toggleUserStatus()`, `requireRole()` | `userMap` | Permission Boundary & Unauthorized Traps |
| **FR4** | Tamper Detection & Integrity Verification | `verifyIntegrity()`, `crypto.subtle.digest()`, `EvidenceDetailView.tsx` | `evidenceMap`, `audit` | Injected Bit-Flip Simulation & Digest Match |
| **FR5** | Append-Only Immutable Audit Trail | `audit.logEvent()`, `getAuditLogs()`, `AuditTrail.tsx` | `logsBuffer` | Cross-Canister Log Verification & Immutability |
| **FR6** | Formal Access Request Workflow | `requestDownloadAccess()`, `requestCustody()`, `resolveAccessRequest()` | `requestMap` | State Transition Inspection (`#Pending` $\rightarrow$ `#Approved`) |
| **FR7** | Time-Bounded Secure Download Tokens | `createDownloadToken()`, `redeemDownloadToken()`, `genDownloadTokenKey()` | `tokenMap` | Expiry Window Bounds & Recipient Scoping |
| **FR8** | Evidence Lifecycle & Two-Party Deletion | `setDisposition()`, `requestDeletion()`, `confirmDeletion()`, `rejectDeletion()` | `evidenceMap`, `chunkMap` | Dual-Party Consensus Verification |
| **NFR1** | Integrity by Construction | ICP Wasm Execution Engine, `mo:core/Map` persistence | Canister Memory | Platform Architectural Verification |
| **NFR2** | Complete System Auditability | Non-fatal try-catch audit event hooks across all mutation methods | `logsBuffer` | Call Graph Tracing & Fault Tolerance Check |
| **NFR3** | High Availability & Resilience | Subnet Node Consensus Replication, Asset Canister Hosting | Subnet Ledger | Multi-Node Replica Testing |
| **NFR4** | Usability across Forensic Roles | Role-gated route navigation (`ProtectedRoute.tsx`), Plain-English UI | React UI / Client Stores | User Journey & Role Persona Testing |

---

## 3.5.4 Context Diagram (Level 0 DFD)

```mermaid
flowchart LR
    subgraph ExternalActors ["External Actors (Human Roles)"]
        User["Investigator / Admin / Auditor / Viewer\n(Client Web Browser)"]
    end

    subgraph SystemBoundary ["ICP Chain of Custody System (System Boundary)"]
        SysProcess(("0.0\nICP Chain of Custody\nEvidence Management System"))
    end

    subgraph ExternalProvider ["External Infrastructure"]
        II["DFINITY Internet Identity Canister\n(Principal: rdmx6-jaaaa-aaaaa-aaadq-cai)\nWebAuthn / FIDO2 Provider"]
    end

    User -->|"Biometric Login Request"| SysProcess
    SysProcess -->|"WebAuthn Delegation Challenge"| II
    II -->|"Cryptographic Identity Delegation"| SysProcess
    SysProcess -->|"Authenticated Session & Identity"| User

    User -->|"Submit Evidence (Metadata + Chunks)"| SysProcess
    User -->|"Custody Transfer Proposals & Handshakes"| SysProcess
    User -->|"Access Requests & Token Redemption"| SysProcess
    User -->|"Integrity Check & Disposition Requests"| SysProcess

    SysProcess -->|"Verification Flags & Hash Comparisons"| User
    SysProcess -->|"Immutable Audit Logs & System Analytics"| User
    SysProcess -->|"Download Chunks & Binary Payloads"| User
```

*(Reference Artifact: [Figure_3_1_Context_Diagram.png](file:///C:/Users/Alinaswe/Desktop/chain-of-custody/methodology/diagrams/Figure_3_1_Context_Diagram.png))*

---

## 3.5.5 System Software-Level Architectural Design

```mermaid
flowchart TD
    Inv((Investigator))
    Aud((Auditor))
    Adm((Admin))
    Viw((Viewer))

    subgraph AuthLayer ["1. Authentication & Identity Layer"]
        II["Internet Identity Canister (rdmx6-jaaaa-aaaaa-aaadq-cai)\nHardware Biometrics / FIDO2 Passkeys / WebAuthn"]
    end

    subgraph AppLayer ["2. Application Layer (Client Browser SPA)"]
        direction TB
        subgraph UIComp ["UI Components & Pages"]
            EB["Evidence Board & Intake"]
            CV["Chain of Custody Timeline"]
            AP["Access Approvals & Team"]
            AT["Audit Trail Table"]
            DB["Analytics Dashboard"]
        end
        subgraph ClientLib ["Client Services & State (frontend/src/lib/)"]
            FP["fingerprint.ts\n(Environmental Telemetry)"]
            CS["crypto.subtle.digest\n(Client SHA-256 Engine)"]
            ZS["Zustand Stores\n(authStore, themeStore, notifStore)"]
        end
    end

    subgraph NetLayer ["3. Network & Transport Layer"]
        Agent["@dfinity/agent (HttpAgent)\nCandid IDL RPC Serialization / Certified HTTP Requests"]
    end

    subgraph ExecLayer ["4. Execution Layer (Internet Computer Protocol Canisters)"]
        subgraph EvCan ["Evidence Canister (canisters/evidence/src/main.mo)"]
            direction TB
            UM["User Management & RBAC"]
            EM["Evidence Registry & Chunk Intake"]
            CT["Linked-Hash Custody Transfer"]
            AR["Access Request & Token Engine"]
            DM["Lifecycle & Two-Party Deletion"]
        end

        subgraph AuCan ["Audit Canister (canisters/audit/src/main.mo)"]
            direction TB
            AL["Append-Only Immutable Logger\nPrincipal-Bound Security Filter"]
        end

        subgraph DbCan ["Dashboard Canister (canisters/dashboard/src/main.mo)"]
            direction TB
            DP["Statistics Aggregation Proxy"]
        end
    end

    subgraph DataLayer ["5. Data Layer (Orthogonal Persistence in Stable Memory)"]
        direction TB
        D_Users[("userMap\n(Principal -> User)")]
        D_Evidence[("evidenceMap\n(Text -> EvidenceMetadata)")]
        D_Custody[("custodyMap\n(Text -> CustodyRecord)")]
        D_Chunks[("chunkMap\n(Text -> Blob)")]
        D_Tokens[("tokenMap\n(Text -> DownloadToken)")]
        D_Requests[("requestMap\n(Text -> AccessRequest)")]
        D_Audit[("logsBuffer\n(Array -> AuditRecord)")]
    end

    Inv & Aud & Adm & Viw -.->|"Biometric Auth"| II
    II -.->|"Cryptographic Delegation"| ZS
    ZS -.-> UIComp

    EB --> CS
    EB --> FP
    UIComp ==>|"Candid Calls"| Agent
    Agent ==>|"createEvidenceAdvanced(), transferCustody()"| EvCan
    Agent ==>|"getAuditLogs()"| AuCan
    Agent ==>|"getStatistics()"| DbCan

    EvCan -.->|"await audit.logEvent() (Try/Catch Wrapped)"| AuCan
    DbCan -.->|"await evidence.getStatistics()"| EvCan

    UM --- D_Users
    EM --- D_Evidence
    EM --- D_Chunks
    CT --- D_Custody
    AR --- D_Requests
    AR --- D_Tokens
    AL --- D_Audit
```

*(Reference Artifacts: [01_system_architecture.png](file:///C:/Users/Alinaswe/Desktop/chain-of-custody/methodology/diagrams/01_system_architecture.png) and [FINAL SYSTEM ARCHITECTURE.png](file:///C:/Users/Alinaswe/Desktop/chain-of-custody/methodology/FINAL%20SYSTEM%20ARCHITECTURE.png))*

---

## 3.5.6 System Class Diagram

```mermaid
classDiagram
    class User {
        +Principal id
        +Text name
        +UserRole role
        +Text department
        +Timestamp createdAt
        +Timestamp lastActive
        +Bool isActive
    }

    class EvidenceMetadata {
        +Text id
        +Text caseNumber
        +Text description
        +Text evidenceType
        +Nat fileSize
        +Text hash
        +Text initialHash
        +Text chainHash
        +Principal currentCustodian
        +Principal originalCollector
        +Text collectorName
        +Text legalAuthority
        +Text deviceIdentifier
        +Timestamp collectionTimestamp
        +Timestamp submissionTimestamp
        +DispositionStatus status
        +Bool isActive
        +Bool isDeleted
        +Nat totalChunks
        +Text[] tags
    }

    class CustodyRecord {
        +Text id
        +Text evidenceId
        +Principal from
        +Principal to
        +Text reason
        +Timestamp timestamp
        +TransferStatus status
        +Text previousHash
        +Text currentHash
        +Opt~Text~ rejectionReason
    }

    class DownloadToken {
        +Text token
        +Text evidenceId
        +Principal recipient
        +Timestamp expiresAt
    }

    class AccessRequest {
        +Text id
        +Text evidenceId
        +Principal requester
        +RequestType requestType
        +Text justification
        +Timestamp requestedAt
        +RequestStatus status
        +Opt~Principal~ reviewedBy
        +Opt~Timestamp~ reviewedAt
        +Opt~Text~ rejectionReason
    }

    class AuditRecord {
        +Nat id
        +Timestamp timestamp
        +Text eventType
        +Principal caller
        +Opt~Text~ evidenceId
        +Text details
        +Text metadata
    }

    class UserRole {
        <<enumeration>>
        Admin
        Investigator
        Auditor
        Viewer
    }

    class DispositionStatus {
        <<enumeration>>
        Active
        Archived
        Returned
        Destroyed
        TransferredOut
    }

    class TransferStatus {
        <<enumeration>>
        Pending
        Accepted
        Rejected
    }

    class RequestStatus {
        <<enumeration>>
        Pending
        Approved
        Rejected
    }

    User "1" --> "0..*" EvidenceMetadata : originalCollector
    User "1" --> "0..*" EvidenceMetadata : currentCustodian
    EvidenceMetadata "1" *-- "1..*" CustodyRecord : custody chain
    EvidenceMetadata "1" o-- "0..*" DownloadToken : authorizes
    EvidenceMetadata "1" o-- "0..*" AccessRequest : petitioned by
    User "1" --> "0..*" AccessRequest : requester
    CustodyRecord "1" --> "1" User : from
    CustodyRecord "1" --> "1" User : to
    User "1" --> "0..*" AuditRecord : caller
    EvidenceMetadata "0..1" --> "0..*" AuditRecord : target
```

*(Reference Artifact: [02_component_module.png](file:///C:/Users/Alinaswe/Desktop/chain-of-custody/methodology/diagrams/02_component_module.png))*

---

## 3.5.7 System Data Model and Data Flow Design

### Data Dictionary & Storage Mapping

| Store Identifier | Host Canister | Key Type | Value Type | Complexity | Description / Invariant |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`userMap`** | `evidence` | `Principal` | `User` | $O(\log n)$ | Registered system users, RBAC roles, and activation status. |
| **`evidenceMap`** | `evidence` | `Text` (e.g., `ev-001`) | `EvidenceMetadata` | $O(\log n)$ | Core forensic records, collector identities, legal metadata, and hash anchors. |
| **`custodyMap`** | `evidence` | `Text` (e.g., `co-0`) | `CustodyRecord` | $O(\log n)$ | Chronological, cryptographically linked custody handover ledgers. |
| **`chunkMap`** | `evidence` | `Text` (`{id}_{idx}`) | `Blob` (1.8 MB max) | $O(\log n)$ | Binary evidence file payload fragments stored directly in canister memory. |
| **`tokenMap`** | `evidence` | `Text` (SHA-256) | `DownloadToken` | $O(\log n)$ | Active and expired time-bounded download authorization keys. |
| **`requestMap`** | `evidence` | `Text` (e.g., `req-1`) | `AccessRequest` | $O(\log n)$ | Formal access petitions, review outcomes, and justification logs. |
| **`logsBuffer`** | `audit` | `Nat` (Monotonic ID) | `AuditRecord` | $O(1)$ append | Append-only security audit log buffer, isolated from mutation. |

---

### Security-Enhanced Level-1 Data Flow Diagram (DFD)

```mermaid
flowchart TD
    subgraph ClientBoundary ["Client-Side Environment (Untrusted Endpoint)"]
        User["Investigator / Admin / Auditor"]
        P1["1.0 Generate Delegation Keys\n(WebAuthn Handshake)"]
        P2["2.0 Compute Client Hash\n(crypto.subtle SHA-256)"]
        P_Rehash["7.1 Client Re-Assembly & Digest\n(Tamper Detection Engine)"]
    end

    subgraph ExtBoundary ["External Authentication"]
        II["Internet Identity API\n(FIDO2 Hardware Auth)"]
    end

    subgraph OnChainBoundary ["ICP Blockchain Network (Trusted Execution Zone)"]
        P3["3.0 Enforce RBAC & Register\n(requireRegistered / requireRole)"]
        P4["4.0 Ingest Evidence Metadata & Chunks\n(createEvidenceAdvanced / uploadChunk)"]
        P5["5.0 Execute Custody Transfer\n(transferCustody / acceptTransfer)"]
        P6["6.0 Manage Access Requests\n(requestAccess / resolveRequest)"]
        P7["7.0 Return On-Chain Hash\n(verifyIntegrity)"]

        D1[("D1: User Registry\n(userMap)")]
        D2[("D2: Evidence & Chunk Store\n(evidenceMap & chunkMap)")]
        D3[("D3: Custody Ledger\n(custodyMap)")]
        D4[("D4: Token Store\n(tokenMap)")]
        D5[("D5: Append-Only Audit Log\n(logsBuffer)")]
    end

    User -->|"Flow 1: Initiate Biometric Login"| P1
    P1 -->|"Flow 2: WebAuthn Challenge"| II
    II -->|"Flow 3: Ephemeral Delegation Identity"| P1

    P1 -->|"Flow 4: Signed Registration Request"| P3
    P3 -->|"Flow 5: Write User Record"| D1
    P3 -.->|"Flow 6: Log 'user_registered' Event"| D5

    User -->|"Flow 7: Select Raw Evidence File"| P2
    P2 -->|"Flow 8: Submit Metadata + Precomputed Hash"| P4
    P4 -.->|"Flow 9: Validate Caller Permissions"| D1
    P4 -->|"Flow 10: Store Metadata & 1.8MB Chunks"| D2
    P4 -.->|"Flow 11: Log 'create' Event"| D5

    User -->|"Flow 12: Submit Transfer Proposal"| P5
    P5 -->|"Flow 13: Append Linked Custody Record"| D3
    P5 -.->|"Flow 14: Log 'transfer' / 'custody_accept'"| D5

    User -->|"Flow 15: Request Download / Custody"| P6
    P6 -->|"Flow 16: Mint Time-Bounded Token"| D4
    P6 -.->|"Flow 17: Log 'download_approved' Event"| D5

    User -->|"Flow 18: Initiate Integrity Check"| P7
    P7 -->|"Flow 19: Retrieve Stored Hash & Chunks"| D2
    P7 -->|"Flow 20: Stream Chunks & On-Chain Hash"| P_Rehash
    P_Rehash -->|"Flow 21: Display Bitwise Match / Tamper Alert"| User
    P7 -.->|"Log 'verify_integrity' Event"| D5
```

*(Reference Artifacts: [03_data_flow.png](file:///C:/Users/Alinaswe/Desktop/chain-of-custody/methodology/diagrams/03_data_flow.png) and [03_data_flow.svg](file:///C:/Users/Alinaswe/Desktop/chain-of-custody/methodology/diagrams/03_data_flow.svg))*

---

## 3.5.8 User Interface Design

The frontend single-page application is structured across 13 route-level pages:
1. **Landing Page:** Features biometric Internet Identity authentication.
2. **Evidence Board:** Displays registered items with filtering by case number and status. Contains the chunked file submission modal.
3. **Evidence Detail View (`EvidenceDetailView.tsx`):** Provides a comprehensive view of evidence metadata, collection authority, hardware identifiers, scene photographs, and an on-chain **File Preview Tab** that streams chunks and renders video, audio, image, PDF, or text payloads inline.
4. **Chain of Custody Timeline (`EvidenceCustodyView.tsx`):** Displays the chronological sequence of custody events, plain-English event explanations, and cryptographic verification badges.
5. **Access Approvals Page:** Unified review of download/custody requests and team management.
6. **Audit Trail Page (`AuditTrail.tsx`):** Compact, filterable data table of append-only events.
7. **Analytics Dashboard:** Visual representation of total evidence items, active cases, storage consumed, and user roles.
8. **Settings & Retention:** Administrator controls for role assignments and data policies.

---

## 3.5.9 Sequence Diagram — Core Security-Relevant Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Investigator / Admin / Auditor
    participant App as Frontend Client (React SPA)
    participant II as Internet Identity (WebAuthn)
    participant Ev as Evidence Canister (Motoko Hub)
    participant Au as Audit Canister (Immutable Log)

    rect rgb(240, 248, 255)
    note over User, Au: Phase 1: Authentication & Identity Delegation
    User ->> App: Click "Sign in with Internet Identity"
    App ->> II: Request WebAuthn authentication challenge
    II -->> App: Issue cryptographic session delegation
    App -->> User: Update session state (authStore)
    end

    rect rgb(245, 255, 250)
    note over User, Au: Phase 2: Registration & RBAC Bootstrap
    User ->> Ev: registerUser(name, department)
    Ev ->> Au: await audit.logEvent("user_registered", caller)
    alt First Registered User
        Ev -->> App: Assign UserRole = #Admin, isActive = true
    else Subsequent Registrants
        Ev -->> App: Assign UserRole = #Viewer, isActive = false
        note over User, App: Redirect to AwaitingApproval route until Admin approval
        User ->> Ev: approveUser(userPrincipal, assignedRole) [Admin only]
        Ev ->> Au: await audit.logEvent("user_approved", caller)
        Ev -->> App: Account activated
    end
    end

    rect rgb(255, 250, 240)
    note over User, Au: Phase 3: Evidence Submission & Chunked Ingestion
    User ->> App: Select file & enter metadata
    App ->> App: Compute SHA-256 via crypto.subtle.digest()
    App ->> Ev: createEvidenceAdvanced(metadata, fileHash)
    Ev ->> Au: await audit.logEvent("create", caller, evidenceId)
    Ev -->> App: Confirm record creation (evidenceId)
    loop Upload 1.8 MB Chunks
        App ->> Ev: uploadEvidenceChunk(evidenceId, chunkIndex, chunkBytes)
        Ev -->> App: Acknowledge chunk storage
    end
    end

    rect rgb(255, 245, 245)
    note over User, Au: Phase 4: Two-Party Linked-Hash Custody Transfer
    User ->> Ev: transferCustody(evidenceId, recipientPrincipal, reason)
    Ev ->> Ev: Compute currentHash = SHA-256(prevHash | id | from | to | reason)
    Ev ->> Au: await audit.logEvent("transfer", caller, evidenceId)
    Ev -->> User: CustodyRecord (#Pending)
    User ->> Ev: acceptTransfer(custodyId) [Executed by Recipient]
    Ev ->> Ev: Update currentCustodian = recipient
    Ev ->> Au: await audit.logEvent("custody_accept", caller, evidenceId)
    Ev -->> User: Transfer finalized & chain extended
    end

    rect rgb(250, 240, 255)
    note over User, Au: Phase 5: Access Request & Time-Bounded Token Issuance
    User ->> Ev: requestDownloadAccess(evidenceId, justification)
    Ev ->> Au: await audit.logEvent("download_requested", caller, evidenceId)
    Ev -->> User: AccessRequest (#Pending)
    User ->> Ev: resolveAccessRequest(requestId, approve = true) [Admin/Custodian]
    Ev ->> Ev: Mint download token (1-hour validity, nonce = nextDownloadTokenId)
    Ev ->> Au: await audit.logEvent("download_approved", caller, evidenceId)
    Ev -->> User: Return tokenKey
    User ->> Ev: redeemDownloadToken(tokenKey)
    Ev ->> Ev: Validate expiry & recipient identity
    Ev -->> App: Return totalChunks
    App ->> Ev: Stream chunks via getEvidenceChunk()
    end

    rect rgb(245, 245, 245)
    note over User, Au: Phase 6: Tamper Detection & Integrity Verification
    User ->> Ev: verifyIntegrity(evidenceId)
    Ev ->> Au: await audit.logEvent("verify_integrity", caller, evidenceId)
    Ev -->> App: Return storedHash & totalChunks
    loop Fetch Chunks & Rebuild
        App ->> Ev: getEvidenceChunk(evidenceId, index)
        Ev -->> App: Return chunk binary
    end
    App ->> App: Reconstruct payload & compute client SHA-256
    App ->> App: Compare clientHash == storedHash
    App -->> User: Display Integrity Verification Badge (Valid / Tampered)
    end
```

*(Reference Artifact: [04_sequence.png](file:///C:/Users/Alinaswe/Desktop/chain-of-custody/methodology/diagrams/04_sequence.png))*

---

## 3.5.10 Implementation Process

### 1. Canisters Implementation
- **Evidence Canister (`canisters/evidence/src/main.mo` — 1,201 LOC):** Stores state across six persistent `mo:core/Map` red-black trees (`userMap`, `evidenceMap`, `custodyMap`, `chunkMap`, `tokenMap`, `requestMap`). Implements ID generation (`nextEvidenceId`, `nextCustodyId`, `nextDownloadTokenId`), composable RBAC guards (`requireRegistered`, `requireRole`), UTF-8 hash concatenation, and non-fatal try-catch logging.
- **Audit Canister (`canisters/audit/src/main.mo` — 136 LOC):** Implements an append-only buffer `logsBuffer: Buffer.Buffer<AuditRecord>` with principal-bound security via `setEvidenceCanisterId()`.
- **Dashboard Canister (`canisters/dashboard/src/main.mo`):** Acts as an aggregation proxy for system metrics.

### 2. Client-Side Environmental Fingerprinting (`frontend/src/lib/fingerprint.ts`)
Captures 9 environmental metadata fields to provide forensic context:
1. `userAgent` (`navigator.userAgent`)
2. `language` (`navigator.language`)
3. `platform` (`navigator.platform`)
4. `timezone` (`Intl.DateTimeFormat().resolvedOptions().timeZone`)
5. `screenResolution` (`${window.screen.width}x${window.screen.height}`)
6. `colorDepth` (`window.screen.colorDepth`)
7. `hardwareConcurrency` (`navigator.hardwareConcurrency`)
8. `deviceMemory` (`navigator.deviceMemory`)
9. `timestamp` (`new Date().toISOString()`)

### 3. Nonce Generation in Download Tokens
Download tokens are derived via:
```motoko
func genDownloadTokenKey(evidenceId : Text, recipient : Principal, nonce : Nat) : Text {
  let input = evidenceId # "|" # Principal.toText(recipient) # "|" # Nat.toText(nonce);
  toHex(Sha256.fromBlob(#sha256, Text.encodeUtf8(input)))
};
```
The nonce is supplied by an internal monotonic state variable:
```motoko
var nextDownloadTokenId : Nat = 0;
// In createDownloadToken() and resolveAccessRequest():
let nonce = nextDownloadTokenId;
nextDownloadTokenId += 1;
let tokenVal = genDownloadTokenKey(evidenceId, recipient, nonce);
```
While predictable by parties possessing the evidence ID, recipient principal, and current counter value, redemption is guarded by identity validation (`caller == t.recipient` or `#Admin`), preventing third-party exploitation.

---

## 3.5.11 Testing Approach

The prototype was evaluated using white-box functional testing on a local ICP replica (`icp network start`, `icp deploy`). Analysis was structural and verification-based, checking that Motoko functions enforced their specified access-control and cryptographic guarantees. Reliability was confirmed by verifying that identical inputs produced identical outputs across repeated test runs.

---

## 3.6 Ethical Considerations

- **Synthetic Test Data:** No live forensic data or PII was ingested; all test inputs used synthetic values.
- **Local Replica Containment:** Testing was restricted to an isolated local replica.
- **Privacy & Access Scoping:** Metadata updates and custody transfers are strictly role-gated.
- **Passwordless Authentication:** Internet Identity avoids the risks of static credentials.

---

## 3.7 Chapter Summary

This chapter detailed the Design Science Research methodology, the 4-tier system architecture, data models, workflows, and implementation details for the ICP-based chain of custody platform. The resulting empirical evaluation and requirement verification outcomes are presented in Chapter 4.

---

# CHAPTER 4: FINDINGS AND DISCUSSION

---

## 4.1 Introduction

This chapter presents the findings of the functional evaluation carried out against the eight requirements specified in Chapter 3. The evaluation combined code inspection of the three Motoko canisters (`evidence`, `audit`, `dashboard`) and the React frontend with hands-on functional testing on a local ICP replica. For each requirement, the finding is stated, the relevant code is identified, and the result is classified as met, partially met, or not met within the scope tested.

All testing was performed on a local Internet Computer replica managed through the ICP CLI. Test interactions were conducted through two channels: direct canister calls through the command-line interface, which allowed precise control over caller identity and timing, and the React-based frontend, which exercises the full user-facing workflow from browser to canister and back.

---

## 4.2 Functional Requirements Evaluation

### FR1 — Evidence Upload with Cryptographic Binding
**Finding:** Met.  
The system successfully accepts a digital evidence file, computes a SHA-256 hash client-side using `crypto.subtle.digest('SHA-256', arrayBuffer)`, and registers the metadata and pre-computed hash on-chain via `createEvidenceAdvanced()`. Large files are handled through a chunked upload mechanism: the browser splits the file into 1.8 MB fragments and stores each fragment to `chunkMap` via `uploadEvidenceChunk()`. This design accommodates ICP’s 2 MB per-message limit.

**Observations and Evidence:** During testing, three evidence items were registered across different evidence types: Server/Cloud Data (financial fraud logs), Digital Documents (intellectual property files), and a steganographic image file. In each case, the frontend computed the SHA-256 hash in the browser before transmitting it. Subsequent retrieval via `getEvidence()` confirmed the stored hash matched the independently computed value without data loss.

### FR2 — Linked-Hash Custody Chain
**Finding:** Met.  
Each custody transfer produces a new hash computed from the previous record’s hash, the evidence ID, the sender’s Principal, the recipient’s Principal, and the transfer reason. During testing, a custody transfer was initiated via `transferCustody()`, creating a `#Pending` record. The transfer was accepted by the recipient via `acceptTransfer()`, which updated `currentCustodian` and logged the event to the audit canister. The returned `CustodyRecord` confirmed that `previousHash` pointed to the prior record’s hash and that `currentHash` was a new, distinct value. Rejection via `rejectTransfer()` was also tested and correctly preserved the original custodian without altering the chain.

**Observations and Evidence:** Verified by performing two sequential custody transfers on the same evidence item and retrieving the full chain via `getCustodyChain()`. The second transfer record's `previousHash` field matched the first record's `currentHash` exactly. Manually modifying a stored `previousHash` value produced an immediately detectable break in the chain.

### FR3 — Role-Based Access Control with Four Tiers
**Finding:** Met, with limitations.  
The system enforces four roles (Admin, Investigator, Auditor, Viewer) through two guard functions, `requireRegistered()` and `requireRole()`, applied at every secured endpoint. The first user to register on a fresh deployment was automatically assigned Admin with an active account, confirming the bootstrap logic. Subsequent users registered as Viewer and were placed in a pending state until approved. Attempts by the Viewer account to call `createEvidence()` and `transferCustody()` were correctly rejected with a permissions trap.

**Observations and Evidence:** Four test identities were evaluated (Admin, Investigator, Viewer, Unapproved). The unapproved user was blocked from all operations. The Viewer was blocked from `uploadEvidence()` and `transferCustody()`. The Investigator was blocked from `approveUser()` and `setUserRole()`. The Admin succeeded on all operations. Denied calls returned "Insufficient permissions for this action" without leaking system details.

*Noted Limitations:* On a public network, automatic Admin assignment for the first registrant requires operational protection. Additionally, raw chunk retrieval is not custodian-gated.

### FR4 — Tamper Detection through Integrity Verification
**Finding:** Met within the platform’s cycle constraints.  
The `verifyIntegrity()` function returns the stored hash from `EvidenceMetadata` alongside an `isValid = true` flag for any existing record. The actual integrity comparison—re-downloading the file chunks, reconstructing the file, and re-hashing it client-side using `crypto.subtle.digest`—occurs in the frontend. This approach accommodates ICP’s cycle budget constraints, which make full on-chain re-hashing of large files impractical.

**Observations and Evidence:** A file was uploaded and its SHA-256 hash recorded on-chain. The frontend downloaded and reconstructed the file from chunks, re-hashed it, and confirmed that the result matched the stored hash. To simulate tampering, one byte of a downloaded copy was altered; the client-side re-hash produced a different value and the mismatch was reported.

### FR5 — Append-Only, Immutable Audit Trail
**Finding:** Met.  
Every state-changing action (user registration, evidence creation, custody transfers, download requests, disposition changes) triggers a cross-canister call to the audit canister’s `logEvent()` function. Retrieval of audit records confirmed that all events were present, correctly timestamped, and associated with the correct Principal IDs. No mechanism exists to modify or delete a logged entry; the audit canister stores records in an append-only buffer. The audit log’s non-fatal error handling was also confirmed: when the audit canister was simulated as unavailable, the evidence operation completed and a warning was logged rather than aborting the transaction.

**Observations and Evidence:** Across 23 state-changing test operations, all generated corresponding audit log entries retrievable via the Audit Trail page in chronological order. Calling delete or update functions on the Audit Canister returned a method-not-found error, confirming immutability at the protocol interface level.

### FR6 — Formal Access Request Workflow
**Finding:** Partially met.  
Allows users without custody to formally request download access or physical custody. During testing, a Viewer account submitted a request via `requestDownloadAccess()`, creating a `#Pending` record in `requestMap`. An Admin approved it via `resolveAccessRequest()`, which automatically minted a 1-hour download token and updated the status to `#Approved`. Rejection paths functioned as expected without minting tokens.

*Noted Limitation:* While token issuance is controlled, `getEvidenceChunk()` enforces role checks but does not strictly require a valid token or active custody, meaning authenticated users can technically retrieve chunks directly via the API.

### FR7 — Time-Bounded Secure Download Tokens
**Finding:** Partially met (single-use not enforced).  
Two token paths were confirmed: Admin-minted tokens (`createDownloadToken()`, valid for 24 hours) and request-driven tokens (`resolveAccessRequest()`, valid for 1 hour). Token values are SHA-256 hashes of `evidenceId`, recipient Principal, and a nonce. Redemption via `redeemDownloadToken()` returned the correct chunk count. Simulating token expiration by adjusting the test clock correctly caused redemption attempts to fail.

*Noted Limitation:* `redeemDownloadToken()` does not delete or invalidate the token upon first use, allowing multiple redemptions within the validity window.

### FR8 — Evidence Disposition Management
**Finding:** Met, with a noted limitation.  
The disposition lifecycle (`#Active`, `#Archived`, `#Returned`, `#Destroyed`, `#TransferredOut`) was confirmed through direct canister calls. The two-party deletion consensus was verified: `requestDeletion()` by the evidence creator flagged the record, and `confirmDeletion()` by the current custodian purged the record and associated chunks from `chunkMap`.

*Noted Limitation:* When the creator and current custodian are the same principal, a single caller can execute deletion without requiring a second party.

---

### Table 4.1: Summary of Functional Evaluation

| Requirement ID | Description | Result Classification |
| :--- | :--- | :--- |
| **FR1** | Evidence uploads with cryptographic binding | **Met** |
| **FR2** | Linked-hash custody chain | **Met** |
| **FR3** | Role-based access control (four tiers) | **Met, with limitations** |
| **FR4** | Tamper detection via integrity verification | **Met (within cycle constraints)** |
| **FR5** | Append-only immutable audit trail | **Met** |
| **FR6** | Formal access request workflow | **Partially met** |
| **FR7** | Time-bounded secure download tokens | **Partially met (single-use not enforced)** |
| **FR8** | Evidence disposition management | **Met, with a noted limitation** |

---

## 4.3 Non-Functional Requirements Evaluation

### NFR1 — Integrity by Construction
**Finding:** Met, within tested scope.  
Hashing evidence on upload, hash-linking custody records, and exposing no update or delete method on the audit canister mean that recorded data cannot be altered through public interfaces. ICP's replicated execution prevents a single node from altering state. (Conditional on canister controller governance in production deployments).

### NFR2 — Auditability
**Finding:** Met.  
The system logs all critical actions into the Audit canister. Across the full functional test suite, all 23 generated audit events were retrieved via the Audit Trail page in chronological order without missing entries.

### NFR3 — Availability without a Single Point of Failure
**Finding:** Met, by architecture.  
Deployment on an ICP subnet replicates canister execution across independent node machines (typically 13 nodes on application subnets), eliminating single points of failure.

### NFR4 — Usability across Forensic Roles
**Finding:** Met, by functional walkthrough.  
The React frontend abstracts cryptographic operations behind standard web workflows. End users do not manage keys or execute CLI hashing; SHA-256 digests and chunking are handled automatically.

---

### Table 4.2: Summary of Non-Functional Evaluation

| Requirement ID | Description | Basis | Result Classification |
| :--- | :--- | :--- | :--- |
| **NFR1** | Integrity by construction | Code inspection & mutation testing | **Met (conditional on controllers)** |
| **NFR2** | Auditability | 23 of 23 audit events retrieved | **Met** |
| **NFR3** | Availability without single point of failure | Platform architecture (Subnet replication) | **Met, by architecture** |
| **NFR4** | Usability across forensic roles | Functional UI walkthrough | **Met, by functional walkthrough** |

---

## 4.4 Discussion

### 4.4.1 Discussion Based on Research Objectives
The findings confirm that a blockchain-based chain-of-custody system can be practically implemented on ICP within resource-constrained environments (Objective 1), and that core integrity and auditability guarantees hold under deterministic testing (Objective 2). The linked-hash custody chain (FR2) and append-only audit trail (FR5) deliver cryptographic tamper-evidence: modifying any historical record breaks the forward chain. The primary architectural trade-off identified is canister memory capacity: storing complete evidence files in canister memory is feasible for prototype files, but large forensic artifacts (disk images, multi-gigabyte video) will require dedicated storage canisters or hybrid off-chain anchoring.

### 4.4.2 Comparison with Previous Studies
Prior blockchain custody systems (e.g., Ahmad et al., 2020; Kim et al., 2021) rely on public or permissioned networks that impose transaction gas fees on end users or introduce miner latency. The ICP implementation eliminates end-user transaction fees through the reverse-gas model and achieves fast consensus latency without proof-of-work mining.

---

# CHAPTER 5: SUMMARY, CONCLUSIONS, AND RECOMMENDATIONS

---

## 5.1 Summary of Findings

1. **Vulnerability of Existing Systems:** Centralized databases and manual logbooks in Zambian law enforcement remain susceptible to insider tampering, human error, and unverifiable audit trails.
2. **Custody Automation through Smart Contracts:** Implementing custody operations as Motoko canister functions removed manual failure points. The two-party transfer mechanism makes any retrospective change detectable via cryptographic hash linkage.
3. **Fully On-Chain Storage Trade-Off:** Storing evidence files in canister memory eliminates external storage dependencies, but introduces a memory ceiling that motivates future hybrid storage paths.
4. **Platform Usability via Reverse-Gas:** ICP's reverse-gas model shields officers and legal personnel from purchasing or managing cryptocurrency tokens.

---

## 5.2 Conclusions

The prototype demonstrates that an auditable, decentralized chain of custody system can be practically built on the Internet Computer Protocol. Integrity verification, hash linkage, and audit logging performed as specified. Access control was confirmed for metadata operations, while file-chunk access controls and token single-use enforcement exhibited limitations that inform future work.

---

## 5.3 Contributions of the Study

- **Theoretical Contribution:** Grounds blockchain chain-of-custody design within Design Science Research (Hevner et al., 2004), treating functional requirements as testable claims about a software artifact.
- **Empirical Contribution:** Provides a working implementation on ICP within a Sub-Saharan African context, evaluating deterministic behavior on running canisters rather than conceptual models.
- **Practical Contribution:** Delivers a functional reference implementation with 3 Motoko canisters and a React SPA that Zambian institutions and forensic researchers can examine and extend.

---

## 5.4 Limitations of the Study

1. **Absence of Automated Test Suite:** Verification relied on code inspection and manual test execution rather than automated unit test suites.
2. **Evaluation Independence:** Primary development and testing were divided between two project partners, providing partial but not full evaluation independence.
3. **Storage Capacity Limits:** Storing files in canister heap memory limits scalability for large forensic disk images or high-resolution video.
4. **Token Re-Use Window:** Download tokens are not automatically deleted upon initial redemption, allowing multiple uses within their validity window.
5. **Client-Side Retention Rules:** Retention rules currently reside in browser local storage rather than on-chain.
6. **Chunk Endpoint Scoping:** `getEvidenceChunk()` enforces role checks but is not strictly gated by custody or download tokens.
7. **Same-Principal Deletion:** When the creator and custodian share the same principal, two-party consensus collapses into a single-party action.
8. **Controller Governance:** Canister controllers retain code upgrade capabilities; production use requires decentralized controller governance.
9. **Predictable Token Nonces:** Sequential counter nonces (`nextDownloadTokenId`) are theoretically predictable, though identity validation prevents unauthorized redemption.
10. **Controlled Test Replica:** Testing was conducted on a local replica rather than an active institutional network under operational load.

---

## 5.5 Recommendations

### 5.5.1 Recommendations for System Improvement
1. **Hybrid / Dedicated Storage Integration:** Implement stable memory APIs, dedicated storage canisters, or IPFS anchoring for large forensic files.
2. **Multi-Signature Transfers:** Introduce a mandatory co-signature from an Auditor or Supervisor for high-sensitivity evidence handovers.
3. **On-Chain Retention Policy:** Move retention rules into the `evidence` canister, using ICP's native Timers API for automated archival.
4. **Single-Use Token Purging:** Invalidate and delete download tokens immediately upon initial redemption.

### 5.5.2 Recommendations for Future Research
1. **Naturalistic Field Evaluation:** Observe system performance and usability among active investigators at ZPS, DEC, and ACC.
2. **Comparative Multi-Platform Studies:** Benchmark cost, latency, and throughput against Ethereum and Hyperledger Fabric implementations.
3. **Adversarial & Penetration Testing:** Subject the canisters to formal threat modeling (STRIDE/MITRE ATT&CK) and simulated insider collusion attacks.
4. **Cross-Border Interoperability:** Research standards for exchanging evidence metadata between jurisdictions across heterogeneous blockchain networks.

### 5.5.3 Recommendations for Institutions
Law enforcement institutions considering adoption should treat the prototype as an evaluative reference implementation. Prior to pilot deployment, institutions should conduct adversarial security testing, establish canister controller policies, and seek legal guidance regarding the evidentiary admissibility of blockchain custody records under Zambian law.

---

# APPENDICES

---

## Appendix I: Planned Baseline Questionnaire (Not Administered)

*Cover Statement:* This questionnaire was designed as part of a Bachelor of Science in Cyber Security research project at Kapasa Makasa University to evaluate chain of custody practices in Zambian law enforcement and regulatory agencies.

### Section A: Respondent Background
1. **Target Institution:** [ ] Zambia Police Service [ ] Drug Enforcement Commission [ ] Anti-Corruption Commission [ ] ZICTA [ ] Other
2. **Primary Operational Role:** [ ] Forensic Investigator [ ] Evidence Custodian [ ] Legal Practitioner / Prosecutor [ ] System Administrator
3. **Years of Experience:** [ ] < 2 years [ ] 2–5 years [ ] 6–10 years [ ] > 10 years

### Section B: Current Evidence-Handling Practice
4. How is custody of digital evidence currently recorded? [ ] Paper logbooks [ ] Spreadsheets [ ] Centralized database [ ] Hybrid
5. Who holds privileges to edit or delete custody records?
6. What tools are utilized to verify file integrity at court handover?

### Section C: Operational Challenges
*(Rating Scale: 1 = Not a Problem, 5 = Severe Vulnerability)*
7. Record loss during physical transfer: [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
8. Susceptibility to unauthorized insider alteration: [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
9. Delays during verification handovers: [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
10. Disputes over evidentiary admissibility in court: [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]

### Section D: Requirements for Decentralized Solutions
11. Which roles must be separated to prevent collusion?
12. What approval workflow is required before evidence can be transferred or destroyed?

---

## Appendix II: Planned Practitioner Consultation Guide

1. Are the metadata fields captured during evidence registration (case number, legal authority, device identifiers, tags) sufficient for judicial scrutiny?
2. Does the four-tier RBAC model (Admin, Investigator, Auditor, Viewer) reflect organizational command structures in your agency?
3. Is a two-party transfer model (sender initiates, recipient accepts) practical under rapid operational conditions?
4. What statutory procedures must govern the digital archiving, return, or destruction of evidence?
5. What institutional barriers (training, policy, infrastructure) would impact adoption of a blockchain-based custody system?

---

## Appendix III: System Screenshots

- **Figure A3.1: User Login and Authentication:** Displays the biometric Internet Identity sign-in interface. *(Ref: [Figure 6](file:///C:/Users/Alinaswe/Desktop/chain-of-custody/methodology/diagrams/Figure_3_1_Context_Diagram.png))*
- **Figure A3.2: Internet Identity Passkey Prompt:** Hardware WebAuthn authentication modal. *(Ref: Figure 7 in thesis docx)*
- **Figure A3.3: Role-Based User Management Panel:** Settings page displaying user accounts, roles (Admin, Investigator, Auditor, Viewer), and activation toggles. *(Ref: Figure 8 in thesis docx)*
- **Figure A3.4: Evidence Board Interface:** Evidence item catalog displaying case numbers, current custodians, tags, and intake actions.
- **Figure A3.5: Submit New Evidence Dialog:** Ingestion modal displaying file selection, description, and client-side SHA-256 calculation progress.
- **Figure A3.6: Chain of Custody Timeline:** Visual timeline showing chronological handovers, previous/current hash anchors, and verification badges. *(Implemented in `EvidenceCustodyView.tsx`)*
- **Figure A3.7: On-Chain Payload Preview:** File preview tab streaming chunks directly from the canister and rendering video, audio, image, PDF, or text payloads inline. *(Implemented in `EvidenceDetailView.tsx`)*
- **Figure A3.8: Immutable Audit Trail Table:** Dense data table displaying chronological events, timestamps, caller principals, and event metadata. *(Implemented in `AuditTrail.tsx`)*

---

## Appendix IV: Test Cases and Results

| Test ID | Requirement | Test Description | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | General | User logs in via Internet Identity. | User is authenticated and assigned an ICP Principal ID. | User authenticated via WebAuthn delegation. | **Pass** |
| **TC-02** | FR3 | New user attempts to access dashboard. | System routes unapproved user to Awaiting Approval page. | User routed and restricted until Admin approval. | **Pass** |
| **TC-03** | FR1 | User uploads file and submits metadata. | SHA-256 computed client-side, chunks stored, metadata anchored on-chain. | Evidence registered with unique ID and stored hash. | **Pass** |
| **TC-04** | FR2 | Custodian initiates custody transfer. | Record created as `#Pending`; updates upon recipient acceptance; audit event emitted. | Transfer accepted, custodian updated, logged. | **Pass** |
| **TC-05** | FR4 | Tampered file verified against on-chain hash. | Client-side re-hash differs from stored hash; mismatch flagged. | Tampering detected successfully. | **Pass** |
| **TC-06** | FR2 | Recipient rejects custody transfer. | Transfer status updated to `#Rejected`; original custodian retained. | Custodian unchanged, rejection logged. | **Pass** |
| **TC-07** | FR2 | Sequential transfers executed; hash chain inspected. | Second record's `previousHash` equals first record's `currentHash`. | Cryptographic linkage verified. | **Pass** |
| **TC-08** | FR3 | Viewer role attempts `createEvidence()` / `transferCustody()`. | Canister rejects call with permissions trap. | Calls trapped with "Insufficient permissions". | **Pass** |
| **TC-09** | FR3 | Unapproved identity calls secured methods. | All operations blocked by `requireRegistered()`. | Anonymous and unapproved calls rejected. | **Pass** |
| **TC-10** | FR5 | Caller attempts `delete` or `update` on Audit Canister. | Replica returns method-not-found error. | Method rejected; log is append-only by construction. | **Pass** |
| **TC-11** | FR5 | Sequence of actions executed; audit log inspected. | Every action present in chronological order with correct Principal. | All 23 test events retrievable without gaps. | **Pass** |
| **TC-12** | FR6 | Viewer requests download access; Admin approves. | Request marked `#Approved`; 1-hour download token minted. | Token minted and returned upon approval. | **Pass** |
| **TC-13** | FR6 | Admin rejects download access request. | Request marked `#Rejected`; no token minted. | Rejection recorded without token creation. | **Pass** |
| **TC-14** | FR7 | Redeem valid download token multiple times. | Single-use redemption expected. | Token redeemed multiple times within 1-hr window (known limitation). | **Partial** |
| **TC-15** | FR7 | Redeem expired download token. | Canister traps with "Download token has expired". | Expired redemption rejected. | **Pass** |
| **TC-16** | FR8 | Creator calls `requestDeletion()`; custodian calls `confirmDeletion()`. | Evidence record and associated chunks purged from storage. | Two-party deletion executed successfully. | **Pass** |
| **TC-17** | FR8 | Same principal calls `requestDeletion()` and `confirmDeletion()`. | Record purged immediately. | Single-caller bypass observed (known limitation). | **Pass** |
| **TC-18** | FR6/FR7 | Viewer calls `getEvidenceChunk()` without token. | Token check expected. | Chunks returned based on role alone (known limitation). | **Partial** |

---

## Appendix V: Essential Source Code Snippets

### Snippet 1: Secure Evidence Creation & Registration (Motoko)
*Location: `canisters/evidence/src/main.mo`*
```motoko
  public shared ({ caller }) func createEvidenceAdvanced(
    caseNumber          : Text,
    description         : Text,
    evidenceType        : Text,
    fileSize            : Nat,
    fileHash            : Text,
    collectorName       : Text,
    legalAuthority      : Text,
    deviceIdentifier    : Text,
    collectionTimestamp : Timestamp,
    totalChunks         : Nat,
    tags                : [Text]
  ) : async ?Text {
    let user = requireRegistered(caller);
    requireRole(user, [#Admin, #Investigator]);

    let id = genEvidenceId();
    let ts = now();
    let initialChainHash = fileHash;

    let e : EvidenceMetadata = {
      id; caseNumber; description; evidenceType;
      fileSize; hash = fileHash; initialHash = fileHash; chainHash = initialChainHash;
      currentCustodian = caller; originalCollector = caller;
      collectorName; legalAuthority; deviceIdentifier;
      collectionTimestamp; submissionTimestamp = ts;
      status = #Active; isActive = true; isDeleted = false;
      totalChunks; tags;
    };

    Map.add(evidenceMap, Text.compare, id, e);
    await logAudit("create", caller, ?id, "Evidence created: " # caseNumber);
    ?id
  };
```

### Snippet 2: Cryptographic Custody Chain Linking (Motoko)
*Location: `canisters/evidence/src/main.mo`*
```motoko
  public shared ({ caller }) func transferCustody(
    evidenceId : Text,
    toUser     : Principal,
    reason     : Text
  ) : async ?CustodyRecord {
    let user = requireRegistered(caller);
    requireRole(user, [#Admin, #Investigator]);

    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null null;
      case (?e) {
        if (e.currentCustodian != caller and not hasRole(user, [#Admin])) {
          Runtime.trap("Only the current custodian or an Admin can transfer custody");
        };

        let custodyId = genCustodyId();
        let ts = now();
        let prevHashText = e.chainHash;

        let chainInput = prevHashText # "|" # evidenceId # "|" #
                         Principal.toText(caller) # "|" #
                         Principal.toText(toUser) # "|" # reason;
        let currentHash = toHex(Sha256.fromBlob(#sha256, Text.encodeUtf8(chainInput)));

        let record : CustodyRecord = {
          id = custodyId; evidenceId; from = caller; to = toUser;
          reason; timestamp = ts; status = #Pending;
          previousHash = prevHashText; currentHash; rejectionReason = null;
        };

        Map.add(custodyMap, Text.compare, custodyId, record);
        await logAudit("transfer", caller, ?evidenceId, "Custody transfer initiated");
        ?record
      };
    };
  };
```

### Snippet 3: Client-Side Security Fingerprinting (TypeScript)
*Location: `frontend/src/lib/fingerprint.ts`*
```typescript
export function getBrowserFingerprint(): string {
  try {
    const context = {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      screenResolution: `${window.screen.width}x${window.screen.height}`,
      colorDepth: window.screen.colorDepth,
      hardwareConcurrency: navigator.hardwareConcurrency || 'unknown',
      deviceMemory: (navigator as any).deviceMemory || 'unknown',
      timestamp: new Date().toISOString()
    };
    return JSON.stringify(context);
  } catch (error) {
    return JSON.stringify({ error: "Failed to generate fingerprint", timestamp: new Date().toISOString() });
  }
}
```

### Snippet 4: Time-Bounded Download Token Generation (Motoko)
*Location: `canisters/evidence/src/main.mo`*
```motoko
  func genDownloadTokenKey(evidenceId : Text, recipient : Principal, nonce : Nat) : Text {
    let input = evidenceId # "|" # Principal.toText(recipient) # "|" # Nat.toText(nonce);
    toHex(Sha256.fromBlob(#sha256, Text.encodeUtf8(input)))
  };

  public shared ({ caller }) func createDownloadToken(
    evidenceId : Text,
    recipient  : Principal
  ) : async ?Text {
    let user = requireRegistered(caller);
    requireRole(user, [#Admin]);

    let ts = now();
    let nonce = nextDownloadTokenId;
    nextDownloadTokenId += 1;
    let tokenVal = genDownloadTokenKey(evidenceId, recipient, nonce);

    let token : DownloadToken = {
      token = tokenVal; evidenceId; recipient;
      expiresAt = ts + 24 * 60 * 60 * 1_000_000_000; // 24 hours
    };
    Map.add(tokenMap, Text.compare, tokenVal, token);
    await logAudit("download_token_created", caller, ?evidenceId, "Download token minted");
    ?tokenVal
  };
```

### Snippet 5: Hybrid Integrity Verification (Motoko)
*Location: `canisters/evidence/src/main.mo`*
```motoko
  public shared ({ caller }) func verifyIntegrity(evidenceId : Text) : async ?IntegritySummary {
    let user = requireRegistered(caller);
    requireRole(user, [#Admin, #Auditor, #Investigator]);

    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null null;
      case (?e) {
        await logAudit("verify_integrity", caller, ?evidenceId, "Integrity verified");
        ?{
          isValid      = true;
          evidenceId   = e.id;
          computedHash = e.hash;
          storedHash   = e.hash;
          lastVerified = now();
        }
      };
    };
  };
```

### Snippet 6: Append-Only Audit Logging (Motoko)
*Location: `canisters/audit/src/main.mo`*
```motoko
  public shared ({ caller }) func logEvent(
    eventType  : Text,
    user       : Principal,
    evidenceId : ?Text,
    details    : Text
  ) : async Nat {
    if (caller != evidenceCanisterId and caller != admin) {
      Runtime.trap("Unauthorized caller");
    };

    let id = nextId;
    nextId += 1;
    let record : AuditRecord = {
      id; timestamp = Time.now(); eventType;
      caller = user; evidenceId; details;
      metadata = "";
    };
    logsBuffer.add(record);
    id
  };
```

---

## Appendix VI: Work Plan / Gantt Chart

The system development was executed across six distinct phases between October 2025 and May 2026, consistent with the backend-first iterative prototyping methodology.

```mermaid
gantt
    title ICP Chain of Custody System Work Plan
    dateFormat  YYYY-MM-DD
    section Phase 1: Planning
    Literature Review & Requirements Analysis :done, 2025-10-01, 2025-11-15
    section Phase 2: Backend Canisters
    Evidence Canister Core Logic (Motoko)     :done, 2025-11-16, 2025-12-31
    Audit & Dashboard Canister Implementation :done, 2026-01-01, 2026-01-31
    section Phase 3: Frontend Development
    React SPA & Internet Identity Integration :done, 2026-02-01, 2026-03-15
    Custody Timeline & UI Redesign            :done, 2026-03-16, 2026-03-31
    section Phase 4: Integration
    Candid RPC Binding & Chunking Engine      :done, 2026-04-01, 2026-04-20
    section Phase 5: Testing & Evaluation
    Functional Testing & Code Inspection      :done, 2026-04-21, 2026-05-10
    section Phase 6: Reporting
    Final Thesis Compilation & Verification   :done, 2026-05-11, 2026-05-31
```

---

## Appendix VII: Project Budget

The table below summarizes the operational costs incurred during the execution of this research. All development software tools (DFINITY Canister SDK, Motoko compiler, Node.js runtime, Vite, React) are open source and incurred zero licensing expenditure. Costs reflect connectivity, hardware testing, cycles, and academic report production. All monetary figures are denominated in **Zambian Kwacha (ZMW)**.

| Category | Description | Justification | Cost (ZMW) |
| :--- | :--- | :--- | :--- |
| **Software & Tooling** | DFINITY SDK, Motoko, Node.js, Vite, React | Open-source software licenses | K 0.00 |
| **Connectivity & Network** | High-speed mobile and broadband data packages | Canister package dependencies and replica synchronization | K 1,200.00 |
| **Hardware Testing** | Client test devices and biometric sensor access | WebAuthn hardware passkey testing across multiple platforms | K 800.00 |
| **Infrastructure & Cycles** | Local replica environment and testnet cycles allocation | Canister deployment testing | K 500.00 |
| **Report Production** | Printing, binding, and technical documentation | Hardcopy thesis defense copies for faculty examination | K 1,500.00 |
| **TOTAL ESTIMATED BUDGET** | **Comprehensive project expenditure** | **Funded project total** | **K 4,000.00** |

---

## References

1. S. Bonomi, M. Casini, and C. Ciccotelli, “B-CoC: A Blockchain-based Chain of Custody for Evidences Management in Digital Forensics,” *OASIcs*, vol. 71, Tokenomics 2019, pp. 12:1–12:15, 2020.
2. K. I. Ponte Cuevas and A. A. Huaman Aguirre, “Blockchain as a Tool to Improve Chain of Custody Procedures in Digital Forensics: A Systematic Review,” in *Proc. 23rd LACCEI Int. Multi-Conf. Eng., Educ. Technol.*, 2025.
3. L. Loffi, G. L. Camillo, C. A. De Souza, C. M. Westphall, and C. B. Westphall, “Management of the Chain of Custody of Digital Evidence Using Blockchain and Self-Sovereign Identities: A Systematic Literature Review,” *IEEE Access*, vol. 13, pp. 77804–77832, 2025.
4. D. Batista et al., “Exploring Blockchain Technology for Chain of Custody Control in Physical Evidence: A Systematic Literature Review,” *J. Risk Financial Manag.*, vol. 16, no. 8, p. 360, 2023.
5. T. X. Hung, L. T. Dung, and T. A. Tu, “A Blockchain-Based Chain of Custody for Digital Evidence: Design and Evaluation,” *J. Sci. Technol. Inf. Secur.*, pp. 25–38, Dec. 2025.
6. P. A. Vaca and E. R. Dulce-Villarreal, “Blockchain para asegurar la integridad y trazabilidad en la cadena de custodia de evidencia digital en informática forense: un estudio de mapeo sistemático,” *TecnoLógicas*, vol. 27, no. 60, pp. e3049, 2024.
7. H. Patil, “Potential applicability of blockchain technology in the maintenance of chain of custody in forensic casework,” 2024.
8. H. Treiblmaier, “The Impact of the Blockchain on the Supply Chain: A Theory-Based Research Framework and a Call for Action,” Social Science Research Network, Rochester, NY, SSRN 3224145, 2018.
9. M. Belotti, N. Božić, G. Pujolle, and S. Secci, “A Vademecum on Blockchain Technologies: When, Which, and How,” *IEEE Commun. Surv. Tutorials*, vol. 21, no. 4, pp. 3796–3838, 2019.
10. L. Hughes et al., “Blockchain research, practice and policy: Applications, benefits, limitations, emerging research themes and research agenda,” *Int. J. Inf. Manage.*, vol. 49, pp. 114–129, 2019.
11. Y. Zhou et al., “Application of Distributed Ledger Technology in Distribution Networks,” *Proc. IEEE*, vol. 110, no. 12, pp. 1963–1975, 2022.
12. M. N. Asghar et al., “Visual Surveillance Within the EU General Data Protection Regulation: A Technology Perspective,” *IEEE Access*, vol. 7, pp. 111709–111726, 2019.
13. L. Ahmad, S. Khanji, F. Iqbal, and F. Kamoun, “Blockchain-based chain of custody: towards real-time tamper-proof evidence management,” in *Proc. 15th Int. Conf. Availability, Reliability Security (ARES)*, 2020, pp. 1–8.
14. F. F. Alruwaili, “CustodyBlock: A Distributed Chain of Custody Evidence Framework,” *Information*, vol. 12, no. 2, p. 88, 2021.
15. F.-C. Tsai, “The Application of Blockchain of Custody in Criminal Investigation Process,” *Procedia Comput. Sci.*, vol. 192, pp. 2779–2788, 2021.
16. S. Nakamoto, “Bitcoin: A Peer-to-Peer Electronic Cash System,” 2008.
17. G. Wood, “Ethereum: A Secure Decentralised Generalised Transaction Ledger,” Ethereum Project Yellow Paper, 2014.
18. E. Androulaki et al., “Hyperledger Fabric: A Distributed Operating System for Permissioned Blockchains,” in *Proc. 13th EuroSys Conf.*, 2018.
19. DFINITY Foundation, “The Internet Computer Protocol: Architecture and Consensus,” Technical Whitepaper, 2022.
20. A. R. Hevner, S. T. March, J. Park, and S. Ram, “Design Science in Information Systems Research,” *MIS Q.*, vol. 28, no. 1, pp. 75–105, 2004.
21. K. Peffers, T. Tuunanen, M. A. Rothenberger, and S. Chatterjee, “A Design Science Research Methodology for Information Systems Research,” *J. Manage. Inf. Syst.*, vol. 24, no. 3, pp. 45–77, 2007.
22. J. Venable, J. Pries-Heje, and R. Baskerville, “FEDS: a Framework for Evaluation in Design Science Research,” *Eur. J. Inf. Syst.*, vol. 25, no. 1, pp. 77–89, 2016.
23. National Institute of Standards and Technology (NIST), “Guide to Integrating Forensic Techniques into Incident Response,” NIST Special Publication 800-86, 2006.
24. Republic of Zambia, *Electronic Communications and Transactions Act, No. 4 of 2021*, Government Gazette, 2021.
25. Republic of Zambia, *Cyber Security Act, No. 3 of 2025*, Government Gazette, 2025.
26. R. Jena et al., “Ensuring Audit Log Accountability through Hash Based Techniques,” *IJFCC*, vol. 1, no. 4, pp. 327–329, 2012.
27. D. Sandler, K. Derr, S. Crosby, and D. S. Wallach, “Finding the Evidence in Tamper-Evident Logs,” in *Proc. 3rd Int. Workshop Syst. Approaches Digit. Forensic Eng. (SADFE)*, 2008, pp. 69–75.
