import Array "mo:core/Array";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";
import List "mo:core/List";
import Error "mo:core/Error";

actor {
  type Timestamp = Int;

  type AuditRecord = {
    id : Nat;
    eventType : Text;
    userId : Principal;
    evidenceId : ?Text;
    details : Text;
    timestamp : Timestamp;
  };

  type AuditReport = {
    startDate : Timestamp;
    endDate : Timestamp;
    totalEvents : Nat;
  };

  var nextId : Nat = 0;
  
  let logsBuffer = List.empty<AuditRecord>();

  // Security Variable: Only the Evidence Canister is authorized to write logs.
  var authorizedEvidenceCanister : ?Principal = null;
  // Security Variable: Only the owner (the person who deploys the system) can set the Evidence canister ID.
  var owner : Principal = Principal.anonymous(); 

  func now() : Timestamp { Time.now() };

  // INITIALIZATION: Binds the Evidence Canister to the Audit Canister
  // We mimic the dashboard setup: the first person to call this becomes the owner and sets it.
  public shared(msg) func setEvidenceCanisterId(evidenceCanisterId : Text) : async () {
      if (Principal.isAnonymous(msg.caller)) {
          throw Error.reject("Anonymous principals cannot configure the system.");
      };
      
      switch (authorizedEvidenceCanister) {
          case null {
              authorizedEvidenceCanister := ?Principal.fromText(evidenceCanisterId);
              owner := msg.caller; // Lock it down to the caller
          };
          case (?existing) {
              if (msg.caller != owner) {
                  throw Error.reject("Unauthorized. Only the system admin can reconfigure the Evidence Canister ID.");
              };
              authorizedEvidenceCanister := ?Principal.fromText(evidenceCanisterId);
          };
      };
  };

  // SECURE ENDPOINT: Writes to the log. ONLY accepts calls from the authorized Evidence canister.
  public shared(msg) func logEvent(
    eventType : Text,
    userId : Principal,
    evidenceId : ?Text,
    details : Text,
  ) : async () {
    // Security Check
    switch (authorizedEvidenceCanister) {
        case null {
            throw Error.reject("System Configuration Error: The Audit canister is not linked to the Evidence canister yet.");
        };
        case (?authorized) {
            if (msg.caller != authorized) {
                throw Error.reject("UNAUTHORIZED ACTION: Only the verified Evidence canister can write to the immutable audit log.");
            };
        };
    };

    let id = nextId;
    nextId += 1;
    let record : AuditRecord = {
      id;
      eventType;
      userId;
      evidenceId;
      details;
      timestamp = now();
    };
    logsBuffer.add(record);
  };

  // QUERY ENDPOINT: Reads the logs. Can be called by anyone.
  public query func getAuditLogs(
    from : ?Timestamp,
    to : ?Timestamp,
    limit : ?Nat,
  ) : async [AuditRecord] {
    let allLogs = List.toArray(logsBuffer);
    
    var count : Nat = 0;
    let max : Nat = switch limit { case (null) logsBuffer.size(); case (?l) l };
    
    let result = Array.filter<AuditRecord>(
      allLogs,
      func (r : AuditRecord) : Bool {
        if (count >= max) return false;
        let t = r.timestamp;
        switch (from, to) {
          case (?f, ?u) if (t < f or t > u) return false;
          case (?f, null) if (t < f) return false;
          case (null, ?u) if (t > u) return false;
          case (null, null) {};
        };
        count += 1;
        true;
      },
    );
    return result;
  };

  public query func generateAuditReport(
    startDate : Timestamp,
    endDate : Timestamp,
  ) : async AuditReport {
    var total : Nat = 0;
    for (r in logsBuffer.values()) {
      if (r.timestamp >= startDate and r.timestamp <= endDate) {
        total += 1;
      };
    };
    return {
      startDate;
      endDate;
      totalEvents = total;
    };
  };
}
