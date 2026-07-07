import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

actor {
  type SystemStats = {
    totalEvidence : Nat;
    activeCases : Nat;
    storageUsed : Nat;
    users : Nat;
  };

  type EvidenceActor = actor {
    getStatistics : () -> async SystemStats;
  };

  var evidenceCanisterId : Text = "a2cb4-hh777-77775-aaaba-cai";
  var adminPrincipal : ?Principal = null;

  func getEvidence() : EvidenceActor = actor(evidenceCanisterId);

  public shared ({ caller }) func setEvidenceCanisterId(id : Text) : async () {
    if (Principal.isAnonymous(caller)) {
      Runtime.trap("Anonymous callers are not permitted");
    };
    switch (adminPrincipal) {
      case null { adminPrincipal := ?caller }; // First caller becomes admin
      case (?admin) {
        if (caller != admin) {
          Runtime.trap("Only the admin can set the canister ID");
        }
      }
    };
    evidenceCanisterId := id;
  };

  // Aggregates statistics from the evidence canister.
  public shared func getStatistics() : async SystemStats {
    await getEvidence().getStatistics();
  };
}
