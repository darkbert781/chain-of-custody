# AI Generative Prompts for System Diagrams

The following prompts have been engineered to be fed directly into advanced Large Language Models (e.g., GPT-4, Claude 3.5 Sonnet, Gemini 1.5 Pro) to generate production-ready, highly professional system diagrams in Mermaid.js format. 

Copy the text within the blockquotes and paste it into the AI agent to perfectly recreate the architectural visualizations of the Chain-of-Custody Prototype.

---

## 1. System Architecture Diagram Prompt

**Copy and paste the following into the AI agent:**

> **Role & Context:** 
> Act as a Principal Cloud and Blockchain Solutions Architect. Your task is to generate a production-ready, highly professional `mermaid` flowchart (direction TD) illustrating the high-level system architecture of a decentralized digital forensics chain-of-custody platform built on the Internet Computer Protocol (ICP).
> 
> **Design Requirements & Styling:**
> - Use a clean, modern corporate color palette (e.g., slate grays, deep blues, and subtle greens for success/storage). 
> - Apply specific CSS-style classes or inline styles to differentiate the four structural layers.
> - Ensure all node connections are clearly labeled with the protocols in use (e.g., "HTTP/HTTPS", "Candid RPC").
> 
> **Architectural Structure (Create 4 distinct subgraphs):**
> 1. **Application Layer (Client-Side):** Include a "React/TypeScript SPA" node and a "Vite Bundler / State Management" node.
> 2. **Network & Auth Layer:** Include the "@dfinity/agent (HTTP Agent)" node. This layer must communicate with an external node representing the "DFINITY Internet Identity Canister (WebAuthn)".
> 3. **Execution Layer (ICP WebAssembly):** Include three Motoko smart contracts: "Evidence Canister (Core Business Logic)", "Audit Canister (Append-only Immutable Log)", and "Dashboard Canister (Statistics Proxy)".
> 4. **Data Layer (Orthogonal Persistence):** Represent ICP's stable memory. Include distinct database cylinder shapes `[()]` for: `evidence[]`, `custody[]`, `users[]`, `evidenceFiles[] (Blob storage)`, and `logs[]`.
> 
> **Connection Logic:**
> - The React SPA communicates with the HTTP Agent.
> - The HTTP Agent negotiates WebAuthn with Internet Identity, then issues Candid RPC calls to the Execution Layer.
> - Within the Execution Layer, the Dashboard canister queries the Evidence canister. 
> - The Evidence canister sends asynchronous log events to the Audit canister.
> - The Evidence canister reads/writes to `evidence`, `custody`, `users`, and `evidenceFiles` in the Data Layer.
> - The Audit canister exclusively appends to `logs` in the Data Layer.
> 
> **Output Constraint:** Output *only* the valid Mermaid.js code block. Do not use quotes inside node labels that might break the parser.

---

## 2. Component and Module Diagram Prompt

**Copy and paste the following into the AI agent:**

> **Role & Context:** 
> Act as a Senior Backend Systems Engineer. Generate a comprehensive `mermaid` flowchart (direction LR) detailing the internal component and module boundaries of an ICP-based evidence management application.
> 
> **Design Requirements & Styling:**
> - Use highly legible, contrasting colors. Make the central "Evidence Canister" visually distinct as the hub of the system.
> - Use standard flowchart shapes appropriately (rectangles for modules, diamonds for logic/security gates, cylinders for state).
> 
> **Architectural Structure:**
> 1. **Frontend Modules:** Group "Zustand Stores (authStore, themeStore)" and "actors.ts (Candid IDL mapping)" and "internetIdentity.ts (WebAuthn Delegation)".
> 2. **Evidence Canister (The Central Hub):** Create a subgraph for the Evidence canister containing five sub-modules:
>    - *User Management:* registerUser(), approveUser()
>    - *Evidence Lifecycle:* createEvidence(), setDisposition()
>    - *Custody Chain:* transferCustody(), acceptTransfer()
>    - *Security & Verification:* verifyIntegrity(), requireRole()
>    - *Data Export:* createDownloadToken()
> 3. **Peripheral Canisters:** Include the "Audit Canister" (exposing logEvent) and "Dashboard Canister" (exposing getStatistics).
> 
> **Connection Logic:**
> - `actors.ts` routes incoming calls to the Evidence, Audit, and Dashboard canisters.
> - Inside the Evidence canister, all state-changing sub-modules must route a final outgoing connection to the Audit canister's `logEvent()` interface to represent the strict audit trail requirement.
> - The Security & Verification module acts as a gatekeeper (pointing to Evidence Lifecycle and Custody Chain).
> 
> **Output Constraint:** Output *only* the valid Mermaid.js code block. Ensure the syntax is compatible with Mermaid v10+.

---

## 3. Data Flow & Cryptography Diagram Prompt

**Copy and paste the following into the AI agent:**

> **Role & Context:** 
> Act as a Lead Cybersecurity and Cryptography Engineer. Generate a `mermaid` flowchart (direction TD) that strictly traces the flow of data, cryptographic hash generation, and stable storage writes within a blockchain chain-of-custody system.
> 
> **Design Requirements & Styling:**
> - Use dark, highly contrasting colors.
> - Highlight cryptographic operations (SHA-256) in a bold warning color (e.g., bright purple or red/orange) to draw the eye.
> - Label all arrows heavily to explain the exact data transformation happening at that step.
> 
> **Entities & Flow to Map:**
> 1. **Ingestion Flow:** An "Investigator Client" uploads a File Blob. The blob is routed through a "SHA-256 Hashing Engine". The raw Blob is stored in a cylinder `evidenceFiles`, while the resulting `hash` is stored alongside metadata in a cylinder `evidenceMetadata`.
> 2. **Custody Chaining Flow:** A transfer request triggers a string concatenation: `prevHash | evidenceId | from | to | reason`. This string goes through the "SHA-256 Hashing Engine" to produce a `chainHash`, which is stored in a cylinder `custodyChain`.
> 3. **Verification Flow:** An Auditor triggers `verifyIntegrity()`. The system pulls the Blob from `evidenceFiles`, passes it through the "SHA-256 Hashing Engine" to get a `computedHash`, and compares it against the `storedHash` in `evidenceMetadata`.
> 4. **Audit Flow:** Every single state-mutating operation above points to an "Audit Canister" node, which appends to a cylinder `auditLogs`.
> 
> **Output Constraint:** Output *only* the valid Mermaid.js code block. Ensure node strings do not contain unescaped characters that break Mermaid parsers.

---

## 4. Sequence Diagram Prompt

**Copy and paste the following into the AI agent:**

> **Role & Context:** 
> Act as an Enterprise Identity and Access Management (IAM) Architect. Generate a production-ready `mermaid` sequence diagram (`sequenceDiagram`) that maps the chronological, security-critical lifecycle of a piece of digital evidence.
> 
> **Design Requirements:**
> - Use `autonumber` to automatically number the sequence steps.
> - Group logical phases using `Note over` blocks. Ensure no `<br/>` tags are used inside the notes, as this breaks some Mermaid renderers.
> 
> **Participants (in order left to right):**
> 1. Investigator (Actor)
> 2. Internet Identity Canister
> 3. Frontend Agent (`actors.ts`)
> 4. Evidence Canister
> 5. Audit Canister
> 
> **Chronological Phases to Map:**
> - **Phase 1: Authentication.** Investigator logs in -> Frontend Agent requests delegation from Internet Identity -> Identity returns WebAuthn Principal -> Principal attached to Frontend Agent.
> - **Phase 2: Registration.** Frontend Agent calls `registerUser(name, dept)` on Evidence Canister -> Canister checks if first user (assigns Admin) or subsequent (assigns Viewer) -> Canister logs event to Audit Canister -> Returns User record.
> - **Phase 3: Evidence Submission.** Investigator submits file -> Evidence Canister verifies role -> Computes SHA-256 of file blob -> Stores blob in heap and metadata in stable storage -> Logs "create" event to Audit Canister -> Returns confirmation.
> - **Phase 4: Custody Transfer.** Investigator initiates transfer -> Evidence Canister verifies they are the current custodian -> Computes new chained SHA-256 hash using the previous custody record's hash -> Creates `Pending` record -> Logs to Audit.
> - **Phase 5: Acceptance & Integrity Check.** Recipient accepts transfer -> Custodian updated. Later, Auditor calls `verifyIntegrity()` -> Evidence Canister pulls blob -> Re-computes SHA-256 -> Compares to stored hash -> Returns `isValid` boolean to the UI.
> 
> **Output Constraint:** Output *only* the valid Mermaid.js code block. No surrounding markdown text or explanations.
