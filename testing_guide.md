# Chain of Custody - Testing Guide

To test the deployed canisters on your local ICP network, you can interact with them directly via the browser using the Candid UI. The Candid UI provides an auto-generated form interface for all of your canister's functions.

Follow these steps to test the full lifecycle:

### Step 0: Start Network and Deploy Canisters
If you haven't already started the network or need to run it yourself, open a terminal in WSL (Ubuntu) at the project root (`chain-of-custody`) and run the following commands:

1. **Start the local network** in the background:
   ```bash
   icp network start -d
   ```
2. **Build the canisters**:
   ```bash
   icp build
   ```
3. **Deploy the canisters**:
   ```bash
   icp deploy
   ```
   *(Note: The deployment output will provide you with the Candid UI links used in the next steps).*

---

### Step 1: Open the Canister UIs
Open your browser and navigate to the following Candid UI links (these were generated during `icp deploy`):

1. **Evidence Canister**: http://auamu-4x777-77775-aaaaa-cai.localhost:8000/?id=a2cb4-hh777-77775-aaaba-cai
2. **Dashboard Canister**: http://auamu-4x777-77775-aaaaa-cai.localhost:8000/?id=aiewf-lx777-77775-aaaca-cai
3. **Audit Canister**: http://auamu-4x777-77775-aaaaa-cai.localhost:8000/?id=a5dhi-k7777-77775-aaabq-cai

---

### Step 2: Register a User (Evidence Canister)
1. Go to the **Evidence Canister** tab.
2. Scroll down to the `registerUser` function.
3. Fill in the form:
   - `name`: "Alice Admin"
   - `department`: "Forensics"
   - `role`: Select `Admin` from the variant dropdown.
4. Click **Call**. 
   *(Note: The first user to register typically becomes the admin automatically and requires no approval).*

---

### Step 3: Add Evidence (Evidence Canister)
1. Still in the **Evidence Canister** tab, locate the `createEvidence` function.
2. Fill in the required fields (e.g., case number, description, file size, hash, etc.).
3. Click **Call**. This will record the evidence and implicitly trigger a cross-canister call to the Audit canister behind the scenes to log the action!

---

### Step 4: Verify Dashboard Aggregation (Dashboard Canister)
1. Switch to the **Dashboard Canister** tab.
2. Locate the `getStatistics` query function.
3. Click **Query**. 
4. The dashboard will make an asynchronous cross-canister call to the Evidence canister and return the aggregated statistics. You should see `totalEvidence` equal to `1`, and the storage used reflecting the file size you inputted.

---

### Step 5: Verify Audit Logs (Audit Canister)
1. Switch to the **Audit Canister** tab.
2. Locate the `getAuditLogs` function. 
3. Leave the optional filters (`from`, `to`, `limit`) blank/null, or fill them if you prefer.
4. Click **Query**.
5. You should see a list of audit records returned. One of them will explicitly log that a piece of evidence was created, proving that the Evidence canister successfully talked to the Audit canister.
