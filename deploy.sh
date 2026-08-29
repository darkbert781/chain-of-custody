#!/bin/bash

# Exit on error for critical steps, but allow some to fail (like stopping if it's already stopped)
set -e

echo "========================================="
echo "STEP 1: Start Fresh & Deploy Backend"
echo "========================================="
icp network stop || true
rm -rf .icp/
icp network start -d
icp deploy

echo ""
echo "========================================="
echo "STEP 2: Update the Frontend"
echo "========================================="
if [ -f .icp/cache/mappings/local.ids.json ]; then
    EVIDENCE_ID=$(grep -o '"evidence": *"[^"]*' .icp/cache/mappings/local.ids.json | grep -o '[^"]*$')
    AUDIT_ID=$(grep -o '"audit": *"[^"]*' .icp/cache/mappings/local.ids.json | grep -o '[^"]*$')
    DASHBOARD_ID=$(grep -o '"dashboard": *"[^"]*' .icp/cache/mappings/local.ids.json | grep -o '[^"]*$')
else
    echo "Error: Could not find .icp/cache/mappings/local.ids.json"
    exit 1
fi

echo "Found Canister IDs:"
echo "  Evidence : $EVIDENCE_ID"
echo "  Audit    : $AUDIT_ID"
echo "  Dashboard: $DASHBOARD_ID"

ENV_FILE="frontend/.env.local"
if [ -f "$ENV_FILE" ]; then
    echo "Updating $ENV_FILE..."
    # Replace the existing canister IDs in the env file
    sed -i "s/^VITE_EVIDENCE_CANISTER_ID=.*/VITE_EVIDENCE_CANISTER_ID=$EVIDENCE_ID/" $ENV_FILE
    sed -i "s/^VITE_AUDIT_CANISTER_ID=.*/VITE_AUDIT_CANISTER_ID=$AUDIT_ID/" $ENV_FILE
    sed -i "s/^VITE_DASHBOARD_CANISTER_ID=.*/VITE_DASHBOARD_CANISTER_ID=$DASHBOARD_ID/" $ENV_FILE
else
    echo "Creating new $ENV_FILE..."
    echo "VITE_IC_HOST=http://127.0.0.1:8000" > $ENV_FILE
    echo "VITE_EVIDENCE_CANISTER_ID=$EVIDENCE_ID" >> $ENV_FILE
    echo "VITE_AUDIT_CANISTER_ID=$AUDIT_ID" >> $ENV_FILE
    echo "VITE_DASHBOARD_CANISTER_ID=$DASHBOARD_ID" >> $ENV_FILE
fi

icp deploy frontend

echo ""
echo "========================================="
echo "STEP 3: Setup Admin Profile"
echo "========================================="
# Disable 'exit on error' temporarily because creating an existing identity throws an error
set +e
icp identity new admin --storage plaintext
icp identity default admin
set -e

echo ""
echo "========================================="
echo "STEP 4: Link the Canisters"
echo "========================================="
icp canister call $EVIDENCE_ID setAuditCanisterId "(\"$AUDIT_ID\")"
icp canister call $DASHBOARD_ID setEvidenceCanisterId "(\"$EVIDENCE_ID\")"
icp canister call $AUDIT_ID setEvidenceCanisterId "(\"$EVIDENCE_ID\")"

echo ""
echo "========================================="
echo "STEP 5: Setup Complete!"
echo "========================================="
echo "The system is fully deployed and linked."
echo "Please follow these manual steps in your browser:"
echo "1. Go to: http://frontend.local.localhost:8000/"
echo "2. Hard refresh your page (Ctrl + Shift + R)."
echo "3. Click Login."
echo "4. Fill out the 'Register user' form to claim your Admin role."
