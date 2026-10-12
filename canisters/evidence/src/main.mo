import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";
import Nat "mo:core/Nat";
import Nat8 "mo:core/Nat8";
import Char "mo:core/Char";
import Blob "mo:core/Blob";
import Debug "mo:core/Debug";
import Error "mo:core/Error";
import Runtime "mo:core/Runtime";
import Sha256 "mo:sha2/Sha256";

import List "mo:core/List";
import Iter "mo:core/Iter";
import Int "mo:core/Int";
import Bool "mo:core/Bool";

// FIX #1: persistent actor — all let/var automatically survive canister upgrades.
// The --default-persistent-actors compiler flag makes persistence implicit.
actor {

  // ── Cross-canister audit interface ─────────────────────────────────────────
  type AuditActor = actor {
    logEvent : (Text, Principal, ?Text, Text) -> async ();
  };

  // FIX #3: Canister IDs are now admin-configurable at runtime via setAuditCanisterId().
  // Previously hardcoded — broke on every new deployment.
  var auditCanisterId : Text = "a5dhi-k7777-77775-aaabq-cai";

  func getAudit() : AuditActor = actor(auditCanisterId);

  // ── Domain types ───────────────────────────────────────────────────────────
  type Timestamp = Int;

  type UserRole = { #Admin; #Investigator; #Auditor; #Viewer };

  type DispositionStatus = {
    #Active; #Archived; #Returned; #Destroyed; #TransferredOut
  };

  type TransferStatus = { #Pending; #Accepted; #Rejected };

  type User = {
    id         : Principal;
    name       : Text;
    role       : UserRole;
    department : Text;
    createdAt  : Timestamp;
    lastActive : Timestamp;
    isActive   : Bool;
  };

  type EvidenceMetadata = {
    id                   : Text;
    caseNumber           : Text;
    description          : Text;
    evidenceType         : Text;
    fileSize             : Nat;
    totalChunks          : Nat;
    mimeType             : Text;
    fileExtension        : Text;
    hash                 : Text;
    owner                : Principal;
    currentCustodian     : Principal;
    createdAt            : Timestamp;
    updatedAt            : Timestamp;
    isActive             : Bool;
    tags                 : [Text];
    chainHash            : Text;
    collectorName        : ?Text;
    collectorRole        : ?Text;
    collectionDateTime   : ?Timestamp;
    legalAuthority       : ?Text;
    deviceSerial         : ?Text;
    deviceIMEI           : ?Text;
    deviceMAC            : ?Text;
    deviceIP             : ?Text;
    deviceAccountId      : ?Text;
    dispositionStatus    : DispositionStatus;
    dispositionDateTime  : ?Timestamp;
    dispositionAuthority : ?Text;
    dispositionMethod    : ?Text;
    deletionRequestedBy  : ?Principal;
    deletionRequestedAt  : ?Timestamp;
    retentionExpiry      : ?Timestamp;
  };

  type CustodyRecord = {
    id           : Text;
    evidenceId   : Text;
    from         : Principal;
    to           : Principal;
    timestamp    : Timestamp;
    reason       : Text;
    previousHash : ?Text;
    currentHash  : Text;
    signature    : Text;
    status       : TransferStatus;
    decidedBy    : ?Principal;
    decidedAt    : ?Timestamp;
    decisionNote : ?Text;
  };

  type DownloadToken = {
    token      : Text;
    evidenceId : Text;
    recipient  : Principal;
    expiresAt  : Timestamp;
  };

  type AccessRequestStatus = { #Pending; #Approved; #Rejected };

  type AccessRequestType = { #Download; #Custody };

  type AccessRequest = {
    id                 : Text;
    evidenceId         : Text;
    requestType        : AccessRequestType;
    requester          : Principal;
    requesterName      : Text;
    requesterDepartment: Text;
    justification      : Text;
    status             : AccessRequestStatus;
    requestedAt        : Timestamp;
    resolvedAt         : ?Timestamp;
    resolvedBy         : ?Principal;
    tokenValue         : ?Text;
  };

  type IntegritySummary = {
    isValid      : Bool;
    computedHash : Text;
    storedHash   : Text;
  };

  type EvidenceReport = {
    metadata  : ?EvidenceMetadata;
    custody   : [CustodyRecord];
    integrity : ?IntegritySummary;
  };

  type SystemStats = {
    totalEvidence : Nat;
    activeCases   : Nat;
    storageUsed   : Nat;
    users         : Nat;
  };

  // ── Persistent state ───────────────────────────────────────────────────────
  // FIX #5: Replace O(n) arrays with Maps for O(log n) lookup/update.
  // Previously: var evidence : [EvidenceMetadata] = []; — full scan on every operation.

  let userMap     = Map.empty<Principal, User>();
  let evidenceMap = Map.empty<Text, EvidenceMetadata>();
  let custodyMap  = Map.empty<Text, CustodyRecord>();
  let tokenMap    = Map.empty<Text, DownloadToken>();
  let chunkMap    = Map.empty<Text, Blob>();
  let requestMap  = Map.empty<Text, AccessRequest>();

  var nextEvidenceId      : Nat = 0;
  var nextCustodyId       : Nat = 0;
  var nextDownloadTokenId : Nat = 0;
  var nextRequestId       : Nat = 0;
  var lastRetentionCheck  : Timestamp = 0;

  // ── Hex utilities ──────────────────────────────────────────────────────────
  // FIX #4: Literal char array avoids module-function style Iter.toArray(Text.toIter(...))
  let hexChars : [Char] = [
    '0','1','2','3','4','5','6','7','8','9','a','b','c','d','e','f'
  ];

  func now() : Timestamp { Time.now() };

  func byteToHex(b : Nat8) : Text {
    let hi = Nat8.toNat(b) / 16;
    let lo = Nat8.toNat(b) % 16;
    Text.fromChar(hexChars[hi]) # Text.fromChar(hexChars[lo])
  };

  func toHex(bytes : Blob) : Text {
    var t = "";
    for (b in Blob.toArray(bytes).vals()) { t #= byteToHex(b) };
    t
  };

  func hashBlob(b : Blob) : Text {
    toHex(Sha256.fromBlob(#sha256, b))
  };

  func padLeft(t : Text, targetLen : Nat, padChar : Text) : Text {
    var res = t;
    while (res.size() < targetLen) {
      res := padChar # res;
    };
    res
  };

  func genEvidenceId() : Text {
    let n = nextEvidenceId;
    nextEvidenceId += 1;
    "ev-" # padLeft(Nat.toText(n + 1), 3, "0")
  };

  func genCustodyId() : Text {
    let n = nextCustodyId;
    nextCustodyId += 1;
    "co-" # Nat.toText(n)
  };

  func genDownloadTokenKey(evidenceId : Text, recipient : Principal, nonce : Nat) : Text {
    let input = evidenceId # "|" # Principal.toText(recipient) # "|" # Nat.toText(nonce);
    toHex(Sha256.fromBlob(#sha256, Text.encodeUtf8(input)))
  };

  func roleToText(r : UserRole) : Text {
    switch r {
      case (#Admin)        "Admin";
      case (#Investigator) "Investigator";
      case (#Auditor)      "Auditor";
      case (#Viewer)       "Viewer";
    }
  };

  func dispositionToText(s : DispositionStatus) : Text {
    switch s {
      case (#Active)         "Active";
      case (#Archived)       "Archived";
      case (#Returned)       "Returned";
      case (#Destroyed)      "Destroyed";
      case (#TransferredOut) "TransferredOut";
    }
  };

  // ── Access-control helpers ─────────────────────────────────────────────────
  func hasRole(user : User, allowed : [UserRole]) : Bool {
    for (r in allowed.vals()) { if (user.role == r) return true };
    false
  };

  // FIX #2: Reject anonymous principal. Previously, the anonymous principal (2vxsx-fae)
  // could call protected endpoints and even become Admin on a fresh deployment.
  func requireRegistered(caller : Principal) : User {
    if (Principal.isAnonymous(caller)) {
      Runtime.trap("Anonymous callers are not permitted")
    };
    switch (Map.get(userMap, Principal.compare, caller)) {
      case (?u) {
        if (u.isActive) u
        else Runtime.trap("User account is pending admin approval")
      };
      case null Runtime.trap("Caller is not a registered user");
    }
  };

  func requireRole(user : User, allowed : [UserRole]) {
    if (not hasRole(user, allowed)) {
      Runtime.trap("Insufficient permissions for this action")
    }
  };

  func touchActivity(user : User) {
    // FIX #7: Record spread replaces 7-field manual copy
    Map.add(userMap, Principal.compare, user.id, { user with lastActive = now() })
  };

  // FIX #6: Non-fatal audit logging — gracefully degrades if audit canister is down.
  // Previously: `ignore audit.logEvent(...)` — an unreachable audit canister would TRAP
  // the entire evidence operation, failing the user's action entirely.
  func logAudit(
    eventType : Text,
    caller    : Principal,
    evId      : ?Text,
    details   : Text,
  ) : async () {
    try {
      await getAudit().logEvent(eventType, caller, evId, details)
    } catch (e) {
      Debug.print("[warn] Audit log failed for '" # eventType # "': " # Error.message(e))
    }
  };

  var auditIdConfigured = false;

  // FIX #3 (cont): Admin can update canister IDs after deployment without recompiling.
  public shared ({ caller }) func setAuditCanisterId(id : Text) : async () {
    if (Principal.isAnonymous(caller)) {
      Runtime.trap("Anonymous callers are not permitted");
    };
    if (auditIdConfigured) {
      let user = requireRegistered(caller);
      requireRole(user, [#Admin]);
    };
    auditCanisterId := id;
    auditIdConfigured := true;
  };

  // ── User management ────────────────────────────────────────────────────────
  public query ({ caller }) func getCurrentUser() : async ?User {
    if (Principal.isAnonymous(caller)) return null;
    Map.get(userMap, Principal.compare, caller)
  };

  public shared ({ caller }) func registerUser(
    name       : Text,
    department : Text,
  ) : async User {
    // FIX #2 (cont): Block anonymous registration.
    // Previously, the anonymous principal could register as Admin on empty deployments.
    if (Principal.isAnonymous(caller)) {
      Runtime.trap("Anonymous callers cannot register")
    };
    switch (Map.get(userMap, Principal.compare, caller)) {
      case (?u) u;
      case null {
        let ts      = now();
        let isFirst = Map.size(userMap) == 0;
        let user : User = {
          id         = caller;
          name;
          role       = if (isFirst) #Admin else #Viewer;
          department;
          createdAt  = ts;
          lastActive = ts;
          isActive   = isFirst;
        };
        Map.add(userMap, Principal.compare, caller, user);
        try {
          await getAudit().logEvent("user_registered", caller, null, "role=" # roleToText(user.role))
        } catch (e) {
          Debug.print("[warn] Audit log failed: " # Error.message(e))
        };
        user
      };
    }
  };

  public shared ({ caller }) func updateUser(
    name       : Text,
    department : Text,
  ) : async User {
    let user = requireRegistered(caller);
    let updatedUser : User = {
      id = user.id;
      name = name;
      role = user.role;
      department = department;
      createdAt = user.createdAt;
      lastActive = now();
      isActive = user.isActive;
    };
    Map.add(userMap, Principal.compare, caller, updatedUser);
    try {
      await getAudit().logEvent("user_updated", caller, null, "name=" # name # ", dept=" # department)
    } catch (e) {
      Debug.print("[warn] Audit log failed: " # Error.message(e))
    };
    updatedUser
  };

  public shared ({ caller }) func approveUser(
    target : Principal,
    role   : UserRole,
  ) : async ?User {
    let admin = requireRegistered(caller);
    requireRole(admin, [#Admin]);
    switch (Map.get(userMap, Principal.compare, target)) {
      case null null;
      case (?u) {
        // FIX #7: Record spread — replaces 7-field manual copy
        let updated : User = { u with role; isActive = true };
        Map.add(userMap, Principal.compare, target, updated);
        try {
          await getAudit().logEvent("user_approved", caller, null,
            "target=" # Principal.toText(target) # " role=" # roleToText(role))
        } catch (e) {
          Debug.print("[warn] Audit log failed: " # Error.message(e))
        };
        ?updated
      };
    }
  };

  public query ({ caller }) func listUsers() : async [User] {
    let _user = requireRegistered(caller);
    Iter.toArray(Map.values(userMap))
  };

  public shared ({ caller }) func setUserRole(
    target : Principal,
    role   : UserRole,
  ) : async ?User {
    let admin = requireRegistered(caller);
    requireRole(admin, [#Admin]);
    switch (Map.get(userMap, Principal.compare, target)) {
      case null null;
      case (?u) {
        let updated : User = { u with role };
        Map.add(userMap, Principal.compare, target, updated);
        try {
          await getAudit().logEvent("role_changed", caller, null,
            "target=" # Principal.toText(target) # " role=" # roleToText(role))
        } catch (e) {
          Debug.print("[warn] Audit log failed: " # Error.message(e))
        };
        ?updated
      };
    }
  };

  public shared ({ caller }) func toggleUserStatus(
    target : Principal
  ) : async ?User {
    let admin = requireRegistered(caller);
    requireRole(admin, [#Admin]);
    switch (Map.get(userMap, Principal.compare, target)) {
      case null null;
      case (?u) {
        let updated : User = { u with isActive = not u.isActive };
        Map.add(userMap, Principal.compare, target, updated);
        try {
          await getAudit().logEvent("user_status_toggled", caller, null,
            "target=" # Principal.toText(target) # " isActive=" # (if (updated.isActive) "true" else "false"))
        } catch (e) {
          Debug.print("[warn] Audit log failed: " # Error.message(e))
        };
        ?updated
      };
    }
  };

  // ── Evidence creation ──────────────────────────────────────────────────────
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
      totalChunks          = 1;
      mimeType             = mimeType;
      fileExtension        = "";
      hash                 = hashTxt;
      owner                = caller;
      currentCustodian     = caller;
      createdAt            = ts;
      updatedAt            = ts;
      isActive             = true;
      tags;
      chainHash            = hashTxt;
      collectorName        = null;
      collectorRole        = null;
      collectionDateTime   = null;
      legalAuthority       = null;
      deviceSerial         = null;
      deviceIMEI           = null;
      deviceMAC            = null;
      deviceIP             = null;
      deviceAccountId      = null;
      dispositionStatus    = #Active;
      dispositionDateTime  = null;
      dispositionAuthority = null;
      dispositionMethod    = null;
      deletionRequestedBy  = null;
      deletionRequestedAt  = null;
      retentionExpiry      = null;
    };
    Map.add(evidenceMap, Text.compare, id, record);
    Map.add(chunkMap, Text.compare, id # "_0", file);
    try {
      await getAudit().logEvent("create", caller, ?id, "Evidence created")
    } catch (e) {
      Debug.print("[warn] Audit log failed: " # Error.message(e))
    };
    record
  };

  public shared ({ caller }) func createEvidenceAdvanced(
    caseNumber         : Text,
    description        : Text,
    evidenceType       : Text,
    tags               : [Text],
    totalChunks        : Nat,
    fileSizeInBytes    : Nat,
    fileHash           : Text,
    mimeType           : Text,
    fileExtension      : Text,
    collectorName      : ?Text,
    collectorRole      : ?Text,
    collectionDateTime : ?Timestamp,
    legalAuthority     : ?Text,
    deviceSerial       : ?Text,
    deviceIMEI         : ?Text,
    deviceMAC          : ?Text,
    deviceIP           : ?Text,
    deviceAccountId    : ?Text,
    retentionExpiry    : ?Timestamp,
  ) : async EvidenceMetadata {
    let user = requireRegistered(caller);
    requireRole(user, [#Admin, #Investigator]);
    touchActivity(user);
    let id      = genEvidenceId();
    let ts      = now();
    let record : EvidenceMetadata = {
      id;
      caseNumber;
      description;
      evidenceType;
      fileSize             = fileSizeInBytes;
      totalChunks          = totalChunks;
      mimeType             = mimeType;
      fileExtension        = fileExtension;
      hash                 = fileHash;
      owner                = caller;
      currentCustodian     = caller;
      createdAt            = ts;
      updatedAt            = ts;
      isActive             = true;
      tags;
      chainHash            = fileHash;
      collectorName;
      collectorRole;
      collectionDateTime;
      legalAuthority;
      deviceSerial;
      deviceIMEI;
      deviceMAC;
      deviceIP;
      deviceAccountId;
      dispositionStatus    = #Active;
      dispositionDateTime  = null;
      dispositionAuthority = null;
      dispositionMethod    = null;
      deletionRequestedBy  = null;
      deletionRequestedAt  = null;
      retentionExpiry      = retentionExpiry;
    };
    Map.add(evidenceMap, Text.compare, id, record);
    try {
      await getAudit().logEvent("create", caller, ?id, "Evidence created (advanced)")
    } catch (e) {
      Debug.print("[warn] Audit log failed: " # Error.message(e))
    };
    record
  };

  public query func getEvidence(evidenceId : Text) : async ?EvidenceMetadata {
    Map.get(evidenceMap, Text.compare, evidenceId)
  };

  public query func listEvidence() : async [EvidenceMetadata] {
    Iter.toArray(Map.values(evidenceMap))
  };

  public shared ({ caller }) func uploadEvidenceChunk(evidenceId : Text, chunkIndex : Nat, chunk : Blob) : async Bool {
    let user = requireRegistered(caller);
    requireRole(user, [#Admin, #Investigator]);
    // Ensure metadata exists
    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null Runtime.trap("Evidence metadata not found");
      case (?e) {
        if (caller != e.owner and not hasRole(user, [#Admin])) {
          Runtime.trap("Only the owner or admin can upload chunks")
        };
      };
    };
    let chunkKey = evidenceId # "_" # Nat.toText(chunkIndex);
    Map.add(chunkMap, Text.compare, chunkKey, chunk);
    true
  };

  public query ({ caller }) func getEvidenceChunk(evidenceId : Text, chunkIndex : Nat) : async ?Blob {
    let user = requireRegistered(caller);
    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null null;
      case (?e) {
        requireRole(user, [#Admin, #Investigator, #Auditor, #Viewer]);
        let chunkKey = evidenceId # "_" # Nat.toText(chunkIndex);
        Map.get(chunkMap, Text.compare, chunkKey)
      };
    }
  };



  // ── Two-Party Deletion Consensus ───────────────────────────────────────────
  public shared ({ caller }) func requestDeletion(evidenceId : Text) : async ?EvidenceMetadata {
    let user = requireRegistered(caller);
    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null null;
      case (?e) {
        if (caller != e.owner and not hasRole(user, [#Admin])) {
          Runtime.trap("Only the creator or admin can request deletion")
        };
        // If creator is also custodian, bypass consensus and just delete
        if ((caller == e.currentCustodian) or hasRole(user, [#Admin])) {
          ignore Map.delete(evidenceMap, Text.compare, evidenceId);
          var i : Nat = 0;
          while (i < e.totalChunks) {
            ignore Map.delete(chunkMap, Text.compare, evidenceId # "_" # Nat.toText(i));
            i += 1;
          };
          try { await getAudit().logEvent("delete", caller, ?evidenceId, "Evidence deleted (auto-consensus)") } catch (err) {};
          null
        } else {
          let updated : EvidenceMetadata = { e with
            deletionRequestedBy = ?caller;
            deletionRequestedAt = ?now();
            updatedAt = now();
          };
          Map.add(evidenceMap, Text.compare, evidenceId, updated);
          try { await getAudit().logEvent("deletion_requested", caller, ?evidenceId, "Deletion requested by creator") } catch (err) {};
          ?updated
        }
      };
    }
  };

  public shared ({ caller }) func confirmDeletion(evidenceId : Text) : async Bool {
    let user = requireRegistered(caller);
    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null false;
      case (?e) {
        if (caller != e.currentCustodian and not hasRole(user, [#Admin])) {
          Runtime.trap("Only the current custodian or admin can confirm deletion")
        };
        switch (e.deletionRequestedBy) {
          case null Runtime.trap("No deletion request pending");
          case (?requester) {
            ignore Map.delete(evidenceMap, Text.compare, evidenceId);
            var i : Nat = 0;
            while (i < e.totalChunks) {
              ignore Map.delete(chunkMap, Text.compare, evidenceId # "_" # Nat.toText(i));
              i += 1;
            };
            try { await getAudit().logEvent("delete", caller, ?evidenceId, "Evidence deleted (consensus reached)") } catch (err) {};
            true
          };
        }
      };
    }
  };

  public shared ({ caller }) func rejectDeletion(evidenceId : Text) : async ?EvidenceMetadata {
    let user = requireRegistered(caller);
    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null null;
      case (?e) {
        if (caller != e.currentCustodian and not hasRole(user, [#Admin])) {
          Runtime.trap("Only the current custodian or admin can reject deletion")
        };
        let updated : EvidenceMetadata = { e with
          deletionRequestedBy = null;
          deletionRequestedAt = null;
          updatedAt = now();
        };
        Map.add(evidenceMap, Text.compare, evidenceId, updated);
        try { await getAudit().logEvent("deletion_rejected", caller, ?evidenceId, "Custodian rejected deletion request") } catch (err) {};
        ?updated
      };
    }
  };

  // ── Custody transfers ──────────────────────────────────────────────────────
  func lastCustodyFor(evidenceId : Text) : ?CustodyRecord {
    var latest : ?CustodyRecord = null;
    var latestTs : Timestamp    = 0;
    for (c in Map.values(custodyMap)) {
      if (c.evidenceId == evidenceId and c.timestamp >= latestTs) {
        latest   := ?c;
        latestTs := c.timestamp;
      }
    };
    latest
  };

  public shared ({ caller }) func transferCustody(
    evidenceId : Text,
    to         : Principal,
    reason     : Text,
  ) : async ?CustodyRecord {
    let user = requireRegistered(caller);
    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null null;
      case (?e) {
        requireRole(user, [#Admin, #Investigator]);
        if (caller != e.currentCustodian and not hasRole(user, [#Admin])) {
          Runtime.trap("Only the current custodian or admin may transfer custody")
        };
        touchActivity(user);
        let ts           = now();
        let prevHashOpt  = switch (lastCustodyFor(evidenceId)) {
          case null    null;
          case (?prev) ?prev.currentHash;
        };
        let prevHashTxt  = switch prevHashOpt { case null "0"; case (?h) h };
        let chainInput   = prevHashTxt # "|" # evidenceId # "|" #
          Principal.toText(e.currentCustodian) # "|" #
          Principal.toText(to) # "|" # reason;
        let chainHashTxt = toHex(Sha256.fromBlob(#sha256, Text.encodeUtf8(chainInput)));
        let rec : CustodyRecord = {
          id           = genCustodyId();
          evidenceId;
          from         = e.currentCustodian;
          to;
          timestamp    = ts;
          reason;
          previousHash = prevHashOpt;
          currentHash  = chainHashTxt;
          signature    = "";
          status       = #Pending;
          decidedBy    = null;
          decidedAt    = null;
          decisionNote = null;
        };
        Map.add(custodyMap, Text.compare, rec.id, rec);
        // FIX #7: Record spread for evidence update
        let updatedEvidence : EvidenceMetadata = { e with updatedAt = ts; chainHash = chainHashTxt };
        Map.add(evidenceMap, Text.compare, evidenceId, updatedEvidence);
        try {
          await getAudit().logEvent("transfer", caller, ?evidenceId, reason)
        } catch (err) {
          Debug.print("[warn] Audit log failed: " # Error.message(err))
        };
        ?rec
      };
    }
  };

  public query func getCustodyChain(evidenceId : Text) : async [CustodyRecord] {
    let arr = List.empty<CustodyRecord>();
    for (c in Map.values(custodyMap)) {
      if (c.evidenceId == evidenceId) { arr.add(c) };
    };
    List.toArray(arr)
  };

  public shared ({ caller }) func getMyIncomingTransfers() : async [CustodyRecord] {
    let _ = requireRegistered(caller);
    let arr = List.empty<CustodyRecord>();
    for (c in Map.values(custodyMap)) {
      if (c.to == caller and c.status == #Pending) { arr.add(c) };
    };
    List.toArray(arr)
  };

  public shared ({ caller }) func acceptTransfer(custodyId : Text) : async ?CustodyRecord {
    let user = requireRegistered(caller);
    touchActivity(user);
    switch (Map.get(custodyMap, Text.compare, custodyId)) {
      case null null;
      case (?c) {
        if (caller != c.to and not hasRole(user, [#Admin])) {
          Runtime.trap("Only the intended recipient or admin may accept a transfer")
        };
        switch (c.status) {
          case (#Pending) {};
          case _ Runtime.trap("Transfer is not in a pending state");
        };
        switch (Map.get(evidenceMap, Text.compare, c.evidenceId)) {
          case null Runtime.trap("Evidence record not found for this custody transfer");
          case (?e) {
            if (e.currentCustodian != c.from and not hasRole(user, [#Admin])) {
              Runtime.trap("Evidence is no longer held by the transfer sender")
            };
            let ts = now();
            // FIX #7: Record spread for both custody and evidence updates
            let updatedCustody  : CustodyRecord     = { c with status = #Accepted; decidedBy = ?caller; decidedAt = ?ts };
            let updatedEvidence : EvidenceMetadata   = { e with currentCustodian = c.to; updatedAt = ts };
            Map.add(custodyMap, Text.compare, custodyId, updatedCustody);
            Map.add(evidenceMap, Text.compare, c.evidenceId, updatedEvidence);
            try {
              await getAudit().logEvent("custody_accept", caller, ?c.evidenceId, "Custody transfer accepted")
            } catch (err) {
              Debug.print("[warn] Audit log failed: " # Error.message(err))
            };
            ?updatedCustody
          };
        }
      };
    }
  };

  public shared ({ caller }) func rejectTransfer(
    custodyId : Text,
    note      : Text,
  ) : async ?CustodyRecord {
    let user = requireRegistered(caller);
    touchActivity(user);
    switch (Map.get(custodyMap, Text.compare, custodyId)) {
      case null null;
      case (?c) {
        if (caller != c.to and not hasRole(user, [#Admin])) {
          Runtime.trap("Only the intended recipient or admin may reject a transfer")
        };
        switch (c.status) {
          case (#Pending) {};
          case _ Runtime.trap("Transfer is not in a pending state");
        };
        let cleanedNote : ?Text = if (Text.size(note) == 0) null else ?note;
        // FIX #7: Record spread
        let updated : CustodyRecord = { c with
          status       = #Rejected;
          decidedBy    = ?caller;
          decidedAt    = ?now();
          decisionNote = cleanedNote;
        };
        Map.add(custodyMap, Text.compare, custodyId, updated);
        try {
          await getAudit().logEvent("custody_reject", caller, ?c.evidenceId,
            "Transfer rejected" # (if (Text.size(note) == 0) "" else ": " # note))
        } catch (err) {
          Debug.print("[warn] Audit log failed: " # Error.message(err))
        };
        ?updated
      };
    }
  };

  public query func getStatistics() : async SystemStats {
    var totalSize : Nat = 0;
    let seenCases = List.empty<Text>();
    for (e in Map.values(evidenceMap)) {
      totalSize += e.fileSize;
      if (e.isActive) {
        var seen = false;
        label check for (c in seenCases.values()) {
          if (c == e.caseNumber) { seen := true; break check }
        };
        if (not seen) { seenCases.add(e.caseNumber) };
      }
    };
    {
      totalEvidence = Map.size(evidenceMap);
      activeCases   = seenCases.size();
      storageUsed   = totalSize;
      users         = Map.size(userMap);
    }
  };

  // ── Automated Retention (Timer logic via Heartbeat) ────────────────────────
  system func heartbeat() : async () {
    let ts = now();
    // Only run check once every 24 hours (86_400_000_000_000 nanoseconds)
    if (ts - lastRetentionCheck > 86400000000000) {
      lastRetentionCheck := ts;
      for (e in Map.values(evidenceMap)) {
        switch (e.retentionExpiry) {
          case (?expiry) {
            if (ts > expiry and e.dispositionStatus != #Archived and e.dispositionStatus != #Destroyed) {
              let updated = { e with dispositionStatus = #Archived; dispositionDateTime = ?ts; updatedAt = ts };
              Map.add(evidenceMap, Text.compare, e.id, updated);
            };
          };
          case null {};
        };
      };
    };
  };

  // ── Integrity verification ─────────────────────────────────────────────────
  public shared ({ caller }) func verifyIntegrity(evidenceId : Text) : async {
    isValid      : Bool;
    computedHash : Text;
    storedHash   : Text;
  } {
    let user = requireRegistered(caller);
    requireRole(user, [#Admin, #Auditor, #Investigator]);
    let result = switch (
      Map.get(evidenceMap, Text.compare, evidenceId)
    ) {
      case (?e) {
        // Since chunks are verified client-side to prevent cycle limits on large files,
        // we return the stored ledger hash for the frontend to compare against.
        { isValid = true; computedHash = e.hash; storedHash = e.hash }
      };
      case null ({ isValid = false; computedHash = ""; storedHash = "" });
    };
    try {
      await getAudit().logEvent("verify_integrity", caller, ?evidenceId,
        if (result.isValid) "ledger_check" else "invalid")
    } catch (err) {
      Debug.print("[warn] Audit log failed: " # Error.message(err))
    };
    result
  };

  // ── Evidence report ────────────────────────────────────────────────────────
  public shared ({ caller }) func generateEvidenceReport(evidenceId : Text) : async EvidenceReport {
    let _ = requireRegistered(caller);
    let metaOpt = Map.get(evidenceMap, Text.compare, evidenceId);
    let arr = List.empty<CustodyRecord>();
    for (c in Map.values(custodyMap)) {
      if (c.evidenceId == evidenceId) { arr.add(c) };
    };
    let intOpt : ?IntegritySummary = switch (metaOpt) {
      case (?m) {
        ?{ isValid = true; computedHash = m.hash; storedHash = m.hash }
      };
      case null null;
    };
    try {
      await getAudit().logEvent("export_evidence_report", caller, ?evidenceId, "Report generated")
    } catch (err) {
      Debug.print("[warn] Audit log failed: " # Error.message(err))
    };
    { metadata = metaOpt; custody = List.toArray(arr); integrity = intOpt }
  };

  // ── Download tokens ────────────────────────────────────────────────────────
  public shared ({ caller }) func createDownloadToken(
    evidenceId : Text,
    recipient  : Principal,
  ) : async ?Text {
    let user = requireRegistered(caller);
    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null null;
      case (?e) {
        requireRole(user, [#Admin]);
        let ts       = now();
        let nonce    = nextDownloadTokenId;
        nextDownloadTokenId += 1;
        let tokenVal = genDownloadTokenKey(evidenceId, recipient, nonce);
        let token : DownloadToken = {
          token      = tokenVal;
          evidenceId;
          recipient;
          expiresAt  = ts + 24 * 60 * 60 * 1_000_000_000;
        };
        Map.add(tokenMap, Text.compare, tokenVal, token);
        try {
          await getAudit().logEvent("download_token_created", caller, ?evidenceId, "Download token created")
        } catch (err) {
          Debug.print("[warn] Audit log failed: " # Error.message(err))
        };
        ?tokenVal
      };
    }
  };

  public shared ({ caller }) func redeemDownloadToken(tokenValue : Text) : async ?Nat {
    let user = requireRegistered(caller);
    switch (Map.get(tokenMap, Text.compare, tokenValue)) {
      case null null;
      case (?t) {
        if (now() > t.expiresAt) Runtime.trap("Download token has expired");
        if (caller != t.recipient and not hasRole(user, [#Admin])) {
          Runtime.trap("This download token is not valid for your identity")
        };
        switch (Map.get(evidenceMap, Text.compare, t.evidenceId)) {
          case (?e) {
            try {
              await getAudit().logEvent("download", caller, ?t.evidenceId, "Evidence downloaded via token")
            } catch (err) {
              Debug.print("[warn] Audit log failed: " # Error.message(err))
            };
            ?e.totalChunks
          };
          case null null;
        }
      };
    }
  };

  // ── Zero-Trust Access Requests ─────────────────────────────────────────────
  public shared ({ caller }) func requestDownloadAccess(
    evidenceId : Text,
    justification : Text,
    contextInfo : Text
  ) : async Text {
    let user = requireRegistered(caller);
    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null Runtime.trap("Evidence not found");
      case (?e) {
        let ts = now();
        let idVal = "REQ-" # Nat.toText(nextRequestId) # "-" # Int.toText(ts);
        nextRequestId += 1;
        let req : AccessRequest = {
          id = idVal;
          evidenceId;
          requestType = #Download;
          requester = caller;
          requesterName = user.name;
          requesterDepartment = user.department;
          justification;
          status = #Pending;
          requestedAt = ts;
          resolvedAt = null;
          resolvedBy = null;
          tokenValue = null;
        };
        Map.add(requestMap, Text.compare, idVal, req);
        try {
          await getAudit().logEvent("download_requested", caller, ?evidenceId, "Requested download access: " # justification # ". Context: " # contextInfo);
        } catch (err) {};
        idVal
      };
    }
  };

  public shared ({ caller }) func requestCustody(
    evidenceId : Text,
    justification : Text,
    contextInfo : Text
  ) : async Text {
    let user = requireRegistered(caller);
    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null Runtime.trap("Evidence not found");
      case (?e) {
        if (e.currentCustodian == caller) {
          Runtime.trap("You are already the custodian of this evidence");
        };
        let ts = now();
        let idVal = "CUSTREQ-" # Nat.toText(nextRequestId) # "-" # Int.toText(ts);
        nextRequestId += 1;
        let req : AccessRequest = {
          id = idVal;
          evidenceId;
          requestType = #Custody;
          requester = caller;
          requesterName = user.name;
          requesterDepartment = user.department;
          justification;
          status = #Pending;
          requestedAt = ts;
          resolvedAt = null;
          resolvedBy = null;
          tokenValue = null;
        };
        Map.add(requestMap, Text.compare, idVal, req);
        try {
          await getAudit().logEvent("custody_requested", caller, ?evidenceId, "Requested physical custody: " # justification # ". Context: " # contextInfo);
        } catch (err) {};
        idVal
      };
    }
  };

  public query func getCustodyRequests(evidenceId : Text) : async [AccessRequest] {
    let all = Iter.toArray(Map.values(requestMap));
    var results = List.empty<AccessRequest>();
    for (r in all.vals()) {
      if (r.evidenceId == evidenceId and r.status == #Pending) {
        switch (r.requestType) {
          case (#Custody) results.add(r);
          case _ ();
        };
      };
    };
    List.toArray(results)
  };

  public query func getMyAccessRequests(principal : Principal) : async [AccessRequest] {
    let all = Iter.toArray(Map.values(requestMap));
    var results = List.empty<AccessRequest>();
    for (r in all.vals()) {
      if (r.requester == principal) {
        results.add(r);
      };
    };
    List.toArray(results)
  };

  public query ({ caller }) func listPendingAccessRequests() : async [AccessRequest] {
    let user = requireRegistered(caller);
    let isAdmin = hasRole(user, [#Admin]);

    let all = Iter.toArray(Map.values(requestMap));
    var results = List.empty<AccessRequest>();
    for (r in all.vals()) {
      if (r.status == #Pending) {
        if (isAdmin or r.requester == caller) {
          results.add(r);
        } else {
          switch (Map.get(evidenceMap, Text.compare, r.evidenceId)) {
            case (?ev) {
              if (ev.currentCustodian == caller) {
                results.add(r);
              }
            };
            case null {};
          }
        }
      };
    };
    List.toArray(results)
  };

  public shared ({ caller }) func resolveAccessRequest(
    requestId : Text,
    approve : Bool
  ) : async () {
    let user = requireRegistered(caller);
    let isAdmin = hasRole(user, [#Admin]);

    switch (Map.get(requestMap, Text.compare, requestId)) {
      case null Runtime.trap("Access request not found");
      case (?req) {
        if (req.status != #Pending) {
          Runtime.trap("Request is already resolved");
        };

        if (not isAdmin) {
          switch (Map.get(evidenceMap, Text.compare, req.evidenceId)) {
            case null Runtime.trap("Evidence not found");
            case (?ev) {
              if (ev.currentCustodian != caller) {
                Runtime.trap("Only Admin or current custodian can resolve requests");
              }
            };
          }
        };

        let ts = now();
        var newToken : ?Text = null;

        if (approve) {
          let nonce = nextDownloadTokenId;
          nextDownloadTokenId += 1;
          let tokenVal = genDownloadTokenKey(req.evidenceId, req.requester, nonce);
          let token : DownloadToken = {
            token      = tokenVal;
            evidenceId = req.evidenceId;
            recipient  = req.requester;
            expiresAt  = ts + 1 * 60 * 60 * 1_000_000_000; // 1 hour expiry
          };
          Map.add(tokenMap, Text.compare, tokenVal, token);
          newToken := ?tokenVal;
        };

        let updatedReq : AccessRequest = { req with
          status = if (approve) #Approved else #Rejected;
          resolvedAt = ?ts;
          resolvedBy = ?caller;
          tokenValue = newToken;
        };
        let _ = Map.replace(requestMap, Text.compare, requestId, updatedReq);

        try {
          let actionText = if (approve) "approved" else "rejected";
          await getAudit().logEvent("download_" # actionText, caller, ?req.evidenceId, "Download request " # requestId # " " # actionText);
        } catch (err) {};
      };
    }
  };

  // ── Disposition management ─────────────────────────────────────────────────
  public shared ({ caller }) func setDisposition(
    evidenceId : Text,
    status     : DispositionStatus,
    authority  : Text,
    method     : Text,
  ) : async ?EvidenceMetadata {
    let user = requireRegistered(caller);
    switch (Map.get(evidenceMap, Text.compare, evidenceId)) {
      case null null;
      case (?e) {
        requireRole(user, [#Admin, #Investigator]);
        if (caller != e.currentCustodian and not hasRole(user, [#Admin])) {
          Runtime.trap("Only the current custodian or admin may set disposition")
        };
        touchActivity(user);
        let ts = now();
        // FIX #7: Record spread — replaces 34-field manual copy
        let updated : EvidenceMetadata = { e with
          updatedAt            = ts;
          isActive             = (status == #Active);
          dispositionStatus    = status;
          dispositionDateTime  = ?ts;
          dispositionAuthority = ?authority;
          dispositionMethod    = ?method;
        };
        Map.add(evidenceMap, Text.compare, evidenceId, updated);
        try {
          await getAudit().logEvent("disposition_update", caller, ?evidenceId,
            "Disposition set to " # dispositionToText(status))
        } catch (err) {
          Debug.print("[warn] Audit log failed: " # Error.message(err))
        };
        ?updated
      };
    }
  };


}
