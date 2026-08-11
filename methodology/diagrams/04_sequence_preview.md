# Sequence Diagram — Preview (UML 2.0 Compliant)

**Figure 3.4:** Sequence diagram illustrating the six core security-critical interaction phases of the Chain-of-Custody system: Authentication, User Registration & Role Assignment, Evidence Ingestion, Custody Transfer (two-party protocol), Access Request & Download, and Integrity Verification. Conforms to UML 2.0 notation with `alt`, `opt`, and `loop` combined fragments, activation bars, synchronous solid arrows, and dashed return arrows.

---

```mermaid
sequenceDiagram
    autonumber

    actor   Inv  as Investigator (Browser)
    actor   Aud  as Auditor (Browser)
    actor   Adm  as Admin (Browser)
    participant II   as Internet Identity Canister
    participant FE   as React SPA (actors.ts)
    participant Ev   as Evidence Canister
    participant Au   as Audit Canister

    rect rgb(20, 40, 80)
        note over Inv,Au: PHASE 1 — Authentication (all roles)
        Inv  ->>  FE  : login()
        FE   ->>  II  : requestDelegation(scope, sessionKey)
        II  -->>  FE  : DelegationChain (WebAuthn credential)
        FE  -->>  Inv : Session established · principal bound to HttpAgent
    end

    rect rgb(20, 60, 40)
        note over Inv,Au: PHASE 2 — Registration & Role Assignment

        Inv  ->>  Ev  : registerUser(displayName, role?)
        Ev   ->>  Ev  : isFirst := Map.size(userMap) == 0

        alt [First user — userMap is empty]
            Ev   ->>  Ev  : assign role = #Admin, isActive = true
            Ev   ->>  Au  : logEvent("user_registered", caller)
            Au  -->>  Ev  : ok
            Ev  -->>  Inv : User{role: Admin, isActive: true}
        else [Subsequent user — userMap not empty]
            Ev   ->>  Ev  : assign role = #Viewer, isActive = false
            Ev   ->>  Au  : logEvent("user_registered", caller)
            Au  -->>  Ev  : ok
            Ev  -->>  Inv : User{role: Viewer, isActive: false} → AwaitingApproval page

            note over Adm,Ev: Admin approves the new user
            Adm  ->>  Ev  : approveUser(targetPrincipal)
            Ev   ->>  Ev  : requireRole(caller, [#Admin])
            Ev   ->>  Au  : logEvent("user_approved", target)
            Au  -->>  Ev  : ok
            Ev  -->>  Adm : updated User record

            Adm  ->>  Ev  : setUserRole(targetPrincipal, newRole)
            Ev   ->>  Au  : logEvent("role_changed", target, newRole)
            Au  -->>  Ev  : ok
            Ev  -->>  Adm : updated User record
        end
    end

    rect rgb(60, 40, 20)
        note over Inv,Au: PHASE 3 — Evidence Ingestion with Cryptographic Binding

        Inv  ->>  FE  : selectFile(fileBlob)
        FE   ->>  FE  : SHA256 := crypto.subtle.digest("SHA-256", fileBlob)
        note right of FE: Hash computed client-side before any network call

        FE   ->>  Ev  : createEvidenceAdvanced(metadata, fileHash=SHA256)
        Ev   ->>  Ev  : requireRole(caller, [#Admin, #Investigator])
        Ev   ->>  Ev  : store EvidenceMetadata{hash: fileHash, custodian: caller}
        Ev   ->>  Au  : logEvent("create", evidenceId, caller)
        Au  -->>  Ev  : ok
        Ev  -->>  FE  : EvidenceMetadata

        loop [for each 1.8 MB chunk i = 0 to totalChunks-1]
            FE   ->>  Ev  : uploadEvidenceChunk(evidenceId, chunkIndex=i, chunkData)
            Ev  -->>  FE  : ok
        end

        FE  -->>  Inv : Upload complete (all chunks stored)
    end

    rect rgb(50, 20, 60)
        note over Inv,Au: PHASE 4 — Custody Transfer (Two-Party Hash-Linked Protocol)

        Inv  ->>  Ev  : transferCustody(evidenceId, recipientId, reason)
        Ev   ->>  Ev  : requireRole(caller, [#Admin, #Investigator])
        Ev   ->>  Ev  : currentHash := SHA256(prevHash|evidenceId|from|to|reason)
        Ev   ->>  Ev  : store CustodyRecord{status: #Pending}
        Ev   ->>  Au  : logEvent("transfer", custodyId, caller, recipientId)
        Au  -->>  Ev  : ok
        Ev  -->>  Inv : CustodyRecord{status: #Pending}

        alt [Recipient accepts the transfer]
            Inv  ->>  Ev  : acceptTransfer(custodyId)
            Ev   ->>  Ev  : verify record.to == caller (prevents race condition)
            Ev   ->>  Ev  : update currentCustodian = caller
            Ev   ->>  Au  : logEvent("custody_accept", custodyId, caller)
            Au  -->>  Ev  : ok
            Ev  -->>  Inv : CustodyRecord{status: #Accepted}
        else [Recipient rejects the transfer]
            Inv  ->>  Ev  : rejectTransfer(custodyId, rejectionNote)
            Ev   ->>  Ev  : set CustodyRecord{status: #Rejected}
            Ev   ->>  Au  : logEvent("custody_reject", custodyId, caller)
            Au  -->>  Ev  : ok
            Ev  -->>  Inv : CustodyRecord{status: #Rejected}
        end
    end

    rect rgb(20, 50, 60)
        note over Inv,Au: PHASE 5 — Formal Access Request & Time-Bounded Download

        Inv  ->>  Ev  : requestDownloadAccess(evidenceId, justification)
        Ev   ->>  Ev  : store AccessRequest{status: #Pending}
        Ev   ->>  Au  : logEvent("download_requested", requestId, caller)
        Au  -->>  Ev  : ok
        Ev  -->>  Inv : AccessRequest{status: #Pending}

        opt [Admin or Custodian approves the request]
            Adm  ->>  Ev  : resolveAccessRequest(requestId, decision=#Approved)
            Ev   ->>  Ev  : tokenKey := SHA256(evidenceId|recipient|nonce)
            Ev   ->>  Ev  : store DownloadToken{expiresAt: now + 1 hour}
            Ev   ->>  Au  : logEvent("download_approved", requestId, recipient)
            Au  -->>  Ev  : ok
            Ev  -->>  Adm : DownloadToken issued (1-hour expiry)
        end

        Inv  ->>  Ev  : redeemDownloadToken(tokenKey)
        Ev   ->>  Ev  : guard: Time.now() > expiresAt → trap "Token expired"
        Ev  -->>  Inv : totalChunks count

        loop [for each chunk i = 0 to totalChunks-1]
            Inv  ->>  Ev  : getEvidenceChunk(evidenceId, chunkIndex=i)
            Ev  -->>  Inv : Blob chunk
        end

        Inv  ->>  FE  : reassemble chunks then verify SHA256 == storedHash
        FE  -->>  Inv : File download complete · integrity confirmed
    end

    rect rgb(60, 20, 20)
        note over Aud,Au: PHASE 6 — Tamper Detection & Integrity Verification

        Aud  ->>  Ev  : verifyIntegrity(evidenceId)
        Ev   ->>  Ev  : requireRole(caller, [#Admin, #Auditor])
        Ev   ->>  Ev  : retrieve EvidenceMetadata.hash (storedHash)
        note right of Ev: On-chain re-hashing exceeds ICP cycle budget.\nHybrid approach: return stored hash, verify client-side.
        Ev   ->>  Au  : logEvent("verify_integrity", evidenceId, caller)
        Au  -->>  Ev  : ok
        Ev  -->>  Aud : IntegritySummary{storedHash, isValid=true}

        Aud  ->>  FE  : download all chunks and recompute hash
        FE   ->>  FE  : recomputedHash := crypto.subtle.digest("SHA-256", blob)
        FE   ->>  FE  : isValid := recomputedHash == storedHash
        FE  -->>  Aud : IntegrityResult (Verified or Tampered)
    end
```
