# COMPREHENSIVE FINAL DEFENSE Q&A GUIDE
## Project: Design and Development of a Blockchain-Based Chain of Custody System on the Internet Computer Protocol (ICP)
**Authors:** Angela Bwalya (20231710) & Alinaswe Simfukwe (20231405)  
**Supervisor:** Mr. Darry Derrick  
**Institution:** Kapasa Makasa University — Department of ICT, School of Applied Sciences  

---

## TABLE OF CONTENTS
1. [Institutional & Local Context (Zambian Legal Framework)](#1-institutional--local-context-zambian-legal-framework)
2. [Problem Statement & Justification](#2-problem-statement--justification)
3. [Research Gap & Literature Review](#3-research-gap--literature-review)
4. [Methodology & Expert Engagement](#4-methodology--expert-engagement)
5. [Internet Computer Protocol (ICP) Architecture & Roles](#5-internet-computer-protocol-icp-architecture--roles)
6. [Forensic Workflow, SHA-256 & Tamper-Evidence](#6-forensic-workflow-sha-256--tamper-evidence)
7. [Storage Boundaries & Hybrid Architecture (ICP + IPFS)](#7-storage-boundaries--hybrid-architecture-icp--ipfs)
8. [Testing, Empirical Results & Research Questions](#8-testing-empirical-results--research-questions)
9. [Managing, Deleting & Resetting Uploaded Payloads](#9-managing-deleting--resetting-uploaded-payloads)

---

## 1. INSTITUTIONAL & LOCAL CONTEXT (ZAMBIAN LEGAL FRAMEWORK)

### Q1.1: What is your proof that Zambian investigative bodies (ZPS, DEC, ACC, FIC, ZICTA) operate under centralized registries and manual procedures?
**Answer:**
Our characterization is grounded on three concrete pillars:
1. **Public Sector ICT Audits & National Strategy Records:** All national digital public infrastructure in Zambia is coordinated by the **Smart Zambia Institute (SZI)** and the **Ministry of Technology and Science**. Across all published e-government strategies, ZICTA technical annual reports, and public procurement records, there is **no documented deployment of a distributed ledger or blockchain for evidence custody**. Existing institutional systems operate on conventional client-server networks, relational databases (SQL), or physical paper registry ledgers.
2. **Statutory Admissibility & Judicial Precedents:** Under **Sections 59 and 60 of the Electronic Communications and Transactions (ECT) Act No. 4 of 2021**, electronic records face strict judicial scrutiny regarding data integrity and system reliability. In Zambian court proceedings, electronic evidence is routinely tendered via physical media (flash drives, hard drives) accompanied by police certificate affidavits and manual logbooks. The absence of cryptographic blockchain verification in Zambian case law is empirical proof of current practice.
3. **Design Science Baseline:** In our thesis (Sections 1.2 and 3.1), this is formulated as a stated architectural baseline derived from regional forensic literature and international forensic guidelines (ISO/IEC 27037). Our research objective is not an administrative audit of police officers, but an architectural design to solve the single-point-of-failure inherent to centralized custody.

### Q1.2: How does your system comply with the Electronic Communications and Transactions (ECT) Act No. 4 of 2021?
**Answer:**
The ECT Act No. 4 of 2021 explicitly shifts the burden of proof to the party tendering digital evidence:
- **Section 59 (Admissibility of Electronic Records):** Requires proof that the integrity of the information from the time it was first generated in final form has remained uncompromised. Our system generates a **SHA-256 cryptographic fingerprint** immediately upon intake and anchors it on the blockchain, providing mathematical proof of zero byte modification.
- **Section 60 (Reliability & Attribution):** Demands proof of system reliability and attribution of the person handling the data. Our system binds every action to an **Internet Identity cryptographic Principal ID** and logs it in a write-only, tamper-evident audit canister.

---

## 2. PROBLEM STATEMENT & JUSTIFICATION

### Q2.1: What is the primary technical vulnerability of existing centralized evidence systems?
**Answer:**
The **"Privileged Insider" (DBA Backdoor) Vulnerability**. In conventional relational databases (such as MySQL, PostgreSQL, or Oracle), the Database Administrator (DBA) or an adversary with root server access holds absolute `UPDATE` and `DELETE` privileges. They can alter timestamps, replace evidence files, or purge audit records without triggering an external cryptographic alarm. As a result, non-repudiation in centralized systems relies entirely on human institutional trust rather than mathematical proof.

### Q2.2: What are the three primary real-world effects of this problem?
**Answer:**
1. **Evidentiary Collapse in Court (Statutory Dismissal):** Defense attorneys can establish "reasonable doubt" regarding data integrity under Section 59/60 of the ECT Act, leading to rejected evidence and collapsed prosecutions.
2. **Undetectable Evidence Spoliation:** Insiders can manipulate evidence or backdate custody logs with zero cryptographic audit trace.
3. **Absence of Independent Third-Party Verifiability:** External parties (judges, defense counsels, and oversight commissions) cannot independently verify evidence integrity without blindly trusting the law enforcement agency's internal IT department.

### Q2.3: Why is this study critically needed?
**Answer:**
1. **Zero-Trust Transition:** It moves the justice system from *"Blind Institutional Trust"* (trusting the human in the registry) to *"Zero-Trust Cryptographic Proof"* (verifying immutable smart contracts).
2. **Closing the Implementation Void:** It moves beyond theoretical academic whitepapers to deliver a fully functional, empirically tested working system.
3. **Sustainable Public Infrastructure:** It leverages the **Reverse-Gas Model** of the Internet Computer, eliminating the volatile transaction "gas fees" that made previous blockchain solutions (like Ethereum) unusable for public institutions.

---

## 3. RESEARCH GAP & LITERATURE REVIEW

### Q3.1: How do you state your Research Gap in 4 crisp lines?
**Answer:**
* **1. Conceptual Bias:** Most existing literature remains theoretical, with a severe shortage of functional, deployable working prototypes.
* **2. Legacy Blockchain Barriers:** Prior proposals rely on platforms like Ethereum, where volatile transaction gas fees burden public institutions.
* **3. Unexplored Platform:** No digital forensic custody system has been designed, implemented, or evaluated on the Internet Computer Protocol (ICP).
* **4. Statutory Void:** No prior research aligns decentralized custody architectures with the statutory admissibility criteria of Zambian cyber law (ECT Act 2021).

### Q3.2: Why did you choose the Internet Computer Protocol (ICP) over Ethereum or Hyperledger Fabric?
**Answer:**
| Evaluation Criteria | Ethereum (Ahmad et al., Bonomi et al.) | Hyperledger Fabric (Permissioned) | Internet Computer Protocol (ICP - This Study) |
| :--- | :--- | :--- | :--- |
| **User Gas Fees** | High & volatile ($2 – $50+ per tx) | None (infrastructure cost) | **Zero (Reverse-Gas Model: Canisters pay cycles)** |
| **Web Hosting** | Centralized web servers (AWS/Vercel) | Centralized client app | **100% On-Chain Canister Web Serving** |
| **Transaction Finality** | 15 seconds – 15 minutes | 1 – 3 seconds | **1 – 2 seconds (Query calls ~200ms)** |
| **Authentication** | Complex crypto wallets (MetaMask) | PKI / X.509 certificates | **Internet Identity (Biometric / WebAuthn)** |

---

## 4. METHODOLOGY & EXPERT ENGAGEMENT

### Q4.1: Did you engage law enforcement forensic experts (ZPS, DEC) to inspect their systems?
**Answer:**
> *"Direct primary engagement with operational forensic labs inside ZPS or DEC was **intentionally bounded out of scope** due to institutional security clearances, active case confidentiality, and strict Non-Disclosure constraints governing active criminal investigations.*
> 
> *Instead, our architecture was grounded on three rigorous foundations:*
> 1. **International Forensic Standards:** Requirements were derived directly from **ISO/IEC 27037** (*Digital Evidence Handling*) and **NIST SP 800-86** (*Incident Response Forensics*), which govern forensic operations worldwide.
> 2. **Statutory Standards:** Requirements were mapped directly to **Sections 59 & 60 of Zambia’s ECT Act No. 4 of 2021**.
> 3. **Design Science Research (DSR):** Following Peffers' methodology, our objective was the creation and empirical verification of the technical software artifact. We formulated a comprehensive practitioner survey instrument (documented in **Appendix I** of our thesis) as a blueprint for future institutional rollout."*

### Q4.2: What research design framework did you follow?
**Answer:**
We followed the **Design Science Research Methodology (DSRM)** by **Peffers et al. (2007)** across its 6 standardized iterations:
1. *Problem Identification and Motivation* (Centralized DBA vulnerability).
2. *Definition of the Objectives of a Solution* (Canister automation, RBAC, immutability).
3. *Design and Development* (Motoko canisters, Candid interface, React frontend).
4. *Demonstration* (Real-world digital evidence incident scenario: `CR-LUS-2026-084`).
5. *Evaluation* (12-factor verification matrix: 8 functional, 4 non-functional tests).
6. *Communication* (Thesis document and project defense).

---

## 5. INTERNET COMPUTER PROTOCOL (ICP) ARCHITECTURE & ROLES

### Q5.1: What are Canister Smart Contracts and what canisters make up your system?
**Answer:**
On ICP, smart contracts are called **Canisters**. They are computational units that bundle WebAssembly (Wasm) bytecode and persistent memory state. Our architecture comprises 3 core backend canisters:
1. **`evidence_storage` Canister:** Manages case records, performs payload chunking, computes/verifies SHA-256 hashes, and executes custody transfers.
2. **`audit_ledger` Canister:** A write-only, tamper-evident chronological event log that records every state change, caller Principal ID, timestamp, and rationale.
3. **`dashboard_backend` Canister:** Aggregates multi-canister forensic analytics, case metrics, and role status.
4. **`frontend` Asset Canister:** Serves the React/Tailwind user interface directly from the blockchain via standard HTTP/HTTPS.

### Q5.2: What is Internet Identity and how does it function?
**Answer:**
Internet Identity (II) is ICP’s native cryptographic identity provider built on the **W3C WebAuthn standard**. Instead of requiring users to remember private keys, passwords, or seed phrases, it utilizes the hardware security module (HSM) of the user's device (e.g., Windows Hello, Apple Touch ID, or FIDO2 YubiKey). It derives a unique, pseudonymous 29-byte **Principal ID** per user per application, preventing cross-site tracking while guaranteeing non-repudiation.

### Q5.3: What are the System Roles and what are their permissions?
**Answer:**
The system enforces **Role-Based Access Control (RBAC)** across four tiers:
* **Admin:** Manages user role assignments, system configurations, and canister parameter updates. Cannot alter evidence hashes or delete audit logs.
* **Investigator:** Seizes and registers new evidence, uploads files, accepts/rejects incoming custody transfers, and submits case supplements.
* **Auditor:** Holds system-wide read access to inspect the complete cryptographic audit trail, verify SHA-256 signatures, and export compliance reports. Cannot modify evidence.
* **Viewer (Judiciary / Legal):** Read-only verification access to inspect custody logs and verify file integrity for court admissibility.

---

## 6. FORENSIC WORKFLOW, SHA-256 & TAMPER-EVIDENCE

### Q6.1: What happens under the hood when an investigator uploads evidence?
**Answer:**
1. **Client-Side Hashing:** The investigator selects a forensic file (e.g., CCTV footage or disk report). The browser generates the **SHA-256 hash** using the Web Cryptography API before any network transmission occurs.
2. **Chunking & Payload Ingress:** The file is split into byte chunks conforming to ICP message limits and uploaded to the `evidence_storage` canister.
3. **On-Chain Hash Verification:** The Motoko canister re-computes the hash on-chain using the `mo:sha2/Sha256` library and compares it with the client-provided hash.
4. **Immutable Anchoring:** The record is assigned a unique ID, stamped with nanosecond ICP system time (`Time.now()`), and bound to the officer’s Principal ID.
5. **Cross-Canister Audit Logging:** The evidence canister calls `AuditActor.logEvent()`, writing a permanent `#EvidenceCreated` event to the `audit_ledger`.

### Q6.2: How does custody transfer work?
**Answer:**
Custody cannot be transferred unilaterally:
1. Custodian A initiates a transfer specifying Custodian B’s Principal ID and the operational reason. The status transitions to `#Pending`.
2. Custodian B logs in and must actively **Accept** or **Reject** the transfer.
3. Upon acceptance, the active custodian field updates, and an un-erasable `#CustodyTransferred` event is appended to the audit ledger.

### Q6.3: How does the system detect and prove tampering?
**Answer:**
Any party can click **"Verify Integrity"**. The system re-hashes the stored or re-uploaded file and matches it against the genesis hash anchored in the canister. Because SHA-256 is mathematically collision-resistant, altering even a single bit changes the output completely (avalanche effect), triggering an instant alert: `"HASH MISMATCH: TAMPER DETECTED"`.

---

## 7. STORAGE BOUNDARIES & HYBRID ARCHITECTURE (ICP + IPFS)

### Q7.1: Does the "On-Chain Storage Memory Boundary" apply only to the local replica or to live mainnet?
**Answer:**
It applies to **BOTH**, due to two architectural realities:
1. **Wasm 32-bit Heap Limit (4 GB):** Every canister VM on ICP is limited to a 4 GB active heap, locally and on mainnet. Furthermore, single message ingress size is capped at 2 MB – 3.5 MB.
2. **Forensic File Scale vs. Cycles Cost:** Real-world forensic acquisitions (e.g., 500 GB to 4 TB server disk images) far exceed what is practical or cost-effective to store on-chain. Storing terabytes on mainnet consumes cycles across 13 to 40 consensus nodes, which is financially wasteful for public police agencies.

### Q7.2: How does the proposed Hybrid Storage Architecture work?
**Answer:**
1. **Off-Chain Payload Storage:** The heavy raw forensic image (e.g., 500 GB `.E01`) is encrypted and uploaded to decentralized storage (such as **IPFS / Filecoin**). IPFS returns a unique, permanent **Content Identifier (CID)**.
2. **On-Chain Cryptographic Anchoring:** The CID, along with the file's **SHA-256 hash**, case metadata, officer Principal ID, and timestamp, is anchored on the **ICP canister**.
3. **HTTPS Outcalls:** ICP canisters can use native **HTTPS Outcalls (`http_request`)** to communicate directly with IPFS gateways to verify pin status without an oracle.
4. **Integrity Guarantee:** Because IPFS is content-addressed, if any off-chain file is altered, its hash changes, causing an immediate verification failure against the ICP ledger.

---

## 8. TESTING, EMPIRICAL RESULTS & RESEARCH QUESTIONS

### Q8.1: What were the results of your functional verification?
**Answer:**
- **Overall Score:** 11 of 12 test cases passed (**91.7% compliance**).
- **Integrity & Hashing:** 100% success rate across all synthetic forensic artifacts (CCTV `.mp4`, Ledger `.csv`, Photo `.png`, Report `.txt`).
- **Audit Logging:** 23 of 23 simulated lifecycle events logged sequentially without timestamp skew or record loss.
- **Identified Nuance:** Direct on-chain storage payload privacy was identified as an area requiring hybrid client-side encryption.

### Q8.2: How were your two Research Questions answered?
**Answer:**
- **RQ1 (Canister Automation):** Answered **affirmatively**. Modular Motoko canisters successfully automated intake, hash verification, role assignment, and custody handovers.
- **RQ2 (Enforcement of Integrity, RBAC, and Auditability):** Answered **affirmatively with qualification**. Data integrity (SHA-256) and audit logging held unconditionally; access control strictly governed state mutations, while raw payload confidentiality required hybrid encryption.

---

## 9. MANAGING, DELETING & RESETTING UPLOADED PAYLOADS

### Q9.1: Why is there no "Delete Evidence" button in the application?
**Answer:**
By forensic and blockchain design, an evidence management system must **never allow arbitrary deletion** of evidence or logs. Allowing an officer or administrator to delete records would defeat the entire premise of an immutable chain of custody.

### Q9.2: Where are uploaded payloads stored, and how can they be deleted during development?
**Answer:**
Uploaded files exist in three locations:
1. **Browser Local Storage / Cache:**
   * Stored under the key `coc_crime_scene_photos_v1` in browser `localStorage`.
   * **How to delete:** Open Browser DevTools (`F12`) ➔ Application ➔ Storage ➔ Click **"Clear site data"**, or run `localStorage.clear()` in the console.
2. **Local ICP Canister Storage:**
   * Stored in the `.dfx/local/canisters/` and `.dfx/local/state/` directories on your machine.
   * **How to reset/delete all evidence on the local replica:**
     Run the clean restart command in PowerShell:
     ```powershell
     dfx stop
     dfx start --clean --background
     dfx deploy
     ```
     *(Or reinstall canisters without stopping: `dfx canister install --all --mode reinstall`)*.
3. **Demo Test Files on Disk:**
   * Stored in the project folder under `c:\Users\Alinaswe\Desktop\chain-of-custody\demo_evidence\`.
   * You can add, edit, or delete these synthetic test files whenever you prepare for a presentation demo.
