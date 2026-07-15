# Chain of Custody System Test Guide
This guide is designed to test the full end-to-end functionality of the Zero-Trust Chain of Custody platform.

> [!IMPORTANT]
> **Prerequisites for Testing:**
> 1. Open **Browser 1 (e.g., Chrome)**. This will be your **Admin** browser.
> 2. Open **Browser 2 (e.g., Firefox or Chrome Incognito)**. This will be your **Investigator** browser.
> 3. Make sure the local replica is running (`icp network start` / `npm run dev`).

---

## Phase 1: Onboarding & Identity Provisioning

### 1. Investigator Registration (Browser 2)
- [ ] In Browser 2, navigate to `http://localhost:5173`.
- [ ] Click **Login with Internet Identity**. Create a new local identity if prompted.
- [ ] You should be taken to the registration screen. Enter "Alice Forensics" as the name and select a department.
- [ ] Submit. You should see a screen saying your account is **Awaiting Admin Approval**.

### 2. Admin Approval (Browser 1)
- [ ] In Browser 1, navigate to `http://localhost:5173`.
- [ ] Login with your main **Admin** Internet Identity.
- [ ] Navigate to **Settings** -> **User Management** (or Access Approvals).
- [ ] Locate "Alice Forensics" in the pending list.
- [ ] Approve the user and assign them the **Investigator** role.

### 3. Investigator Dashboard Access (Browser 2)
- [ ] Refresh Browser 2. You should now bypass the waiting screen and see the main Dashboard.

---

## Phase 2: Evidence Ingestion & Cryptographic Hashing

### 4. Create Evidence (Browser 2 - Investigator)
- [ ] In Browser 2, navigate to **Evidence Board**.
- [ ] Click **Add Evidence** to open the ingestion form.
- [ ] Fill out the required fields (Case Number, Description, Type).
- [ ] Under the **Advanced Features / FRRAD** section, fill out some Contextual info (MAC address, IP Address).
- [ ] Upload a file (e.g., an image or PDF).
- [ ] Submit the form.
> [!TIP]
> Wait for the upload to finish. The system is slicing the file, generating a SHA-256 hash in the browser, and sending it to Motoko.

---

## Phase 3: Chain of Custody & Zero-Trust Requests

### 5. Investigator Requests Custody Transfer (Browser 2)
- [ ] In Browser 2 (Investigator), click on the evidence card you just created.
- [ ] Because you are the creator, you are the current custodian. Wait, let's test transferring *to* the Admin.
- [ ] In Browser 2, click the **Transfer Custody** button.
- [ ] Select the Admin user from the dropdown, enter a required justification (e.g., "Passing to lead for review").
- [ ] Submit the transfer.

### 6. Admin Accepts Custody (Browser 1)
- [ ] In Browser 1 (Admin), check the notifications or **Access Approvals** page.
- [ ] You should see a pending incoming transfer request from Alice.
- [ ] Accept the transfer. 
> [!NOTE]
> Behind the scenes, your contextual identity fingerprint (FRRAD) is securely logged to the Motoko Audit canister.

### 7. View the Chain of Custody Timeline
- [ ] In either browser, open the Evidence Details for that item.
- [ ] Click **View Chain of Custody**.
- [ ] Verify that a dedicated visual timeline page loads, clearly showing the Creation event and the Transfer event.

---

## Phase 4: Download Requests & FRRAD Context

### 8. Investigator Requests Download (Browser 2)
- [ ] Since the Admin is now the custodian, the Investigator cannot just download the file. 
- [ ] In Browser 2 (Investigator), click on the evidence.
- [ ] Click **Request Evidence File** (Download).
- [ ] Enter a justification (e.g., "Need to run secondary malware analysis").
- [ ] Submit. Notice that the frontend seamlessly captures the browser context fingerprint and sends it to the backend.

### 9. Admin Approves Download (Browser 1)
- [ ] In Browser 1 (Admin), go to **Access Approvals**.
- [ ] Look at the Pending Download requests. Note the justification.
- [ ] Approve the download request.

### 10. File Execution (Browser 2)
- [ ] In Browser 2, go to the **Download** (or notifications) section.
- [ ] See that the request is approved. Download the file.
- [ ] Verify the file is intact and opens correctly.

---

## Phase 5: Verification & Audit Trails

### 11. Run Cryptographic Verification (Browser 1)
- [ ] Open the Evidence details.
- [ ] Click **Verify Integrity**.
- [ ] Watch the terminal animation run. It should result in `[OK] MATCH CONFIRMED`.

### 12. Export Legal Affidavit
- [ ] In the Evidence details view, click **Export Legal Affidavit**.
- [ ] Open the generated PDF.
- [ ] Verify that the PDF contains the full metadata, the cryptographic hash, the Chain of Custody timeline, and the newly added **Access & Custody Requests** section detailing the justifications used during Phase 3 and Phase 4.

### 13. System Audit Log Review (Browser 1)
- [ ] Navigate to the **Audit Trail** page.
- [ ] Verify that every single action (User Registration, Evidence Creation, Transfer Request, Transfer Accept, Download Request, Download Approve) is permanently logged in the immutable ledger.

---

## Phase 6: Automated Disposition (Advanced)

> [!CAUTION]
> The Heartbeat timer runs every 24 hours. To test this in real-time, you would need to temporarily modify `main.mo`'s timer check to run every 1 minute and deploy, but we can verify the data structure manually.

- [ ] In the Evidence creation form, verify that `retentionExpiry` logic is properly formatted and successfully passes through `actors.ts` into the `EvidenceMetadata` on the backend without throwing an argument mismatch error. 

**If all checkboxes pass, your platform is 100% operational!**
