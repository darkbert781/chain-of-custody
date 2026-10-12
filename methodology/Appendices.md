# APPENDICES

## Appendix I: Questionnaire/Interview Guide

### A.1 Baseline Survey on Chain of Custody Practices in Zambia

**Introduction**
In order to inform a blockchain-based solution, this survey is a component of a final-year project at Kapasa Makasa University that examines chain of custody issues. Zambia's evidence management will be enhanced by your anonymous answers. Ten to fifteen minutes are needed to complete the survey. You are free to stop participating at any moment. 

**Section 1: Respondent Profile**
1. What is your primary role? 
   [ ] Forensic Investigator  [ ] Police Officer  [ ] Legal Practitioner  [ ] Laboratory Technician  [ ] Other
2. Years of experience in evidence management?
   [ ] < 2 years  [ ] 2–5 years  [ ] 6–10 years  [ ] > 10 years
3. Sector of employment:
   [ ] Law Enforcement  [ ] Forensic Laboratories  [ ] Judiciary  [ ] Private Sector

**Section 2: Current Chain of Custody System Evaluation**
*(Rate from 1 = Strongly Disagree to 5 = Strongly Agree)*
4. Current CoC systems are vulnerable to tampering.
5. Insider threats significantly affect evidence integrity.
6. Human errors frequently compromise CoC processes.
7. There is a lack of trained personnel in digital forensics.
8. Evidence transport is costly and risky (e.g., loss, damage).
9. Current systems lack transparency for audit trails.

---

### A.2 Semi-Structured Interview Guide

**Introduction Script:**
"Hello, I’m Simfukwe Alinaswe/Angela Bwalya, a final-year Cybersecurity student at Kapasa Makasa University. This interview explores chain of custody (CoC) challenges for a blockchain-based project. It will last 30-45 minutes. With your permission, I’ll record for accuracy; all data is confidential and anonymized. Do you consent? [Yes/No]"

**Questions:**
1. How long have you worked in forensic, law enforcement, or judicial roles?
2. Can you outline the typical CoC workflow in your organization (e.g., collection to court)? What tools are used?
3. What vulnerabilities (e.g., tampering, errors) have you encountered? Please provide examples.
4. How do logistical issues (e.g., transport) affect costs, delays, or evidence integrity?
5. Have CoC transparency issues led to case dismissals? Describe your experience.

---

## Appendix II: Informed Consent Form

**Informed Consent Form**

**Project Title:** Blockchain-Based Chain of Custody System  
**Researchers:** Angela Bwalya (Student No. 20231710), Simfukwe Alinaswe (Student No. 20231405)  
**Institution:** Kapasa Makasa University

I have been informed about this study’s purpose (improving Chain of Custody via blockchain) and procedures. I understand that my participation is voluntary, my data will be kept completely confidential and anonymized, and I can withdraw from the study at any time without penalty.

**Participant Signature:** ___________________ **Date:** _______________  
**Researcher Signature:** ___________________ **Date:** _______________

---

## Appendix III: System Screenshots

*(Note: Insert the actual screenshots of your running application below these captions)*

**Figure A3.1: User Login and Authentication**
> **INSTRUCTION FOR SCREENSHOT:** Run the app locally, go to `http://localhost:8000`. Take a screenshot of the main Login page (rendered by `frontend/src/App.tsx`), specifically showing the "Login with Internet Identity" button and the Internet Identity popup window if possible.

**Figure A3.2: Evidence Dashboard**
> **INSTRUCTION FOR SCREENSHOT:** Log in as an Admin. Navigate to the main dashboard. Take a screenshot of the full page showing the evidence table/grid (this is rendered by your `frontend/src/pages/Dashboard.tsx` or `EvidenceList` component). Make sure at least one piece of evidence is visible in the list.

**Figure A3.3: Submit New Evidence Dialog**
> **INSTRUCTION FOR SCREENSHOT:** On the dashboard, click the button to add new evidence. Take a screenshot of the modal window that pops up (this is rendered by `frontend/src/pages/evidence/NewEvidenceDialog.tsx`). Show the input fields for Description and the File Upload area.

**Figure A3.4: Custody Transfer Interface**
> **INSTRUCTION FOR SCREENSHOT:** Click on a piece of evidence to view its details or click the "Transfer" button. Take a screenshot of the transfer dialog (rendered by `frontend/src/pages/evidence/TransferCustodyDialog.tsx`), showing the dropdown or input field where you select the new Principal ID.

**Figure A3.5: Immutable Audit Trail**
> **INSTRUCTION FOR SCREENSHOT:** Navigate to the Audit Trail tab/page in your app. Take a screenshot of the entire screen (rendered by `frontend/src/pages/AuditTrail.tsx`), making sure to capture the table showing the timestamps, action types (e.g., Create, Transfer), and the Principal IDs.

---

## Appendix IV: Test Cases and Results

| Test ID | Module | Test Description | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Authentication | User logs in via Internet Identity. | User is authenticated and assigned a Principal ID. | System securely authenticated user via WebAuthn. | **Pass** |
| **TC-02** | Registration | New user attempts to access the dashboard. | System routes user to Awaiting Approval page if not an Admin. | User successfully routed and restricted. | **Pass** |
| **TC-03** | Evidence Submission | User uploads a file and submits metadata. | SHA-256 hash is computed, file chunks are stored, and an on-chain record is created. | Evidence registered with unique ID and tamper-proof hash. | **Pass** |
| **TC-04** | Custody Transfer | Current custodian transfers evidence to a new Principal ID. | Ownership changes to the new user; an immutable audit log is generated. | Custody transferred and logged successfully. | **Pass** |
| **TC-05** | Integrity Verification | User tampers with evidence data and views it. | System detects a mismatch between the stored hash and the actual file hash. | Tampering detected successfully. | **Pass** |

---

## Appendix V: Essential Source Code Snippets

The following source code snippets highlight the core logic of the blockchain-based Chain of Custody system.

**Snippet 1: Secure Evidence Creation & Registration (Motoko)**
*Location: `canisters/evidence/src/main.mo`*
This code demonstrates how evidence is securely registered on the Internet Computer blockchain. It requires strict role-based access control, maps the evidence globally, and automatically triggers an immutable audit log.
```motoko
  public shared ({ caller }) func createEvidence(
    caseNumber   : Text,
    description  : Text,
    evidenceType : Text,
    tags         : [Text],
    file         : Blob,
    mimeType     : Text,
  ) : async EvidenceMetadata {
    let user = requireRegistered(caller);
    requireRole(user, [#Admin, #Investigator]);
    touchActivity(user);
    
    let id      = genEvidenceId();
    let ts      = now();
    let hashTxt = hashBlob(file);
    
    let record : EvidenceMetadata = {
      id;
      caseNumber;
      description;
      evidenceType;
      fileSize             = file.size();
      hash                 = hashTxt;
      owner                = caller;
      currentCustodian     = caller;
      createdAt            = ts;
      updatedAt            = ts;
      isActive             = true;
      chainHash            = hashTxt;
      // ... initialization of 20+ other metadata properties
    };
    
    // Write permanently to the distributed blockchain state map
    Map.add(evidenceMap, Text.compare, id, record);
    Map.add(chunkMap, Text.compare, id # "_0", file);
    
    // Automatically trigger immutable audit event
    try {
      await getAudit().logEvent("create", caller, ?id, "Evidence created")
    } catch (e) {
      Debug.print("[warn] Audit log failed: " # Error.message(e))
    };
    
    record
  };
```

**Snippet 2: Cryptographic Custody Chain Linking (Motoko)**
*Location: `canisters/evidence/src/main.mo`*
This snippet shows how custody transfers are cryptographically linked. The `chainHash` is generated by hashing the previous hash along with the evidence ID, current custodian, recipient, and the reason for transfer.
```motoko
  public shared ({ caller }) func transferCustody(
    evidenceId : Text,
    to         : Principal,
    reason     : Text,
  ) : async ?CustodyRecord {
    let user = requireRegistered(caller);
    // ... validation logic omitted ...

    let prevHashOpt  = switch (lastCustodyFor(evidenceId)) {
      case null    null;
      case (?prev) ?prev.currentHash;
    };
    let prevHashTxt  = switch prevHashOpt { case null "0"; case (?h) h };
    
    // The cryptographic chain link formula:
    let chainInput   = prevHashTxt # "|" # evidenceId # "|" #
      Principal.toText(e.currentCustodian) # "|" #
      Principal.toText(to) # "|" # reason;
      
    let chainHashTxt = toHex(Sha256.fromBlob(#sha256, Text.encodeUtf8(chainInput)));
    
    let rec : CustodyRecord = {
      id           = genCustodyId();
      evidenceId;
      from         = e.currentCustodian;
      to;
      timestamp    = now();
      reason;
      previousHash = prevHashOpt;
      currentHash  = chainHashTxt;
      status       = #Pending;
      // ...
    };
    Map.add(custodyMap, Text.compare, rec.id, rec);
    // ...
```

**Snippet 3: Client-Side Security Fingerprinting (TypeScript)**
*Location: `frontend/src/lib/fingerprint.ts`*
This code runs on the user's browser, capturing environmental metadata to ensure forensic audit logs contain detailed contextual information about the device that performed the action.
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
    return JSON.stringify({ 
        error: "Failed to generate fingerprint", 
        timestamp: new Date().toISOString() 
    });
  }
}
```

---

## Appendix VI: Work Plan/Gantt Chart

**Project Timeline (August 2025 – April 2026)**

*   **August 2025:** Proposal Writing
*   **September 2025:** Requirement Analysis & Baseline Study
*   **October 2025:** Smart Contract (Canister) Design
*   **November 2025:** Frontend Development
*   **December 2025:** Backend Development & Storage Integration
*   **January 2026:** System Integration
*   **February 2026:** Performance Testing
*   **March 2026:** Security Testing
*   **April 2026:** Technical Documentation & Final Presentation

> **INSTRUCTION FOR SCREENSHOT:** Open the PDF file located at `methodology/Blockchain-Based Chain of Custody (ALINASWE AND ANGELA).pdf`. Scroll to **Page 18**. Take a screenshot of the colorful visual "Work Plan" Gantt chart located at the top of the page (showing the months August to April and the blue/green/purple progress bars). Paste that image here.

---

## Appendix VII: Budget

| Item | Estimated Cost (ZMW) | Notes |
| :--- | :--- | :--- |
| Software (ICP SDK, Motoko/Rust, Node.js) | 0 | All open-source tools |
| Cloud Storage (IPFS/AWS) | 1,400 | Prototype evidence storage scaling |
| Baseline Study Costs | 200 | Travel, printing for surveys and interviews |
| Training Materials | 200 | Books/courses on ICP & blockchain |
| **Total** | **1,800** | **Estimated total for student project** |
