# Component and Module Diagram — Preview

```mermaid
flowchart TD
    subgraph CoreServices ["Core Services (frontend/src/lib/)"]
        direction LR
        II_ts["internetIdentity.ts\n(WebAuthn Delegation)"]
        Actors["actors.ts\n(Inline Candid IDL / Typed RPC)"]
        Utils["motokoUtils.ts\n(Motoko Type Parsers)"]
    end

    subgraph Stores ["Client-Side State (Zustand Stores)"]
        direction LR
        AuthStore["authStore\n(Session + Identity)"]
        NotifStore["notificationStore\n(Toast Alerts)"]
        ThemeStore["themeStore\n(Dark / Light Mode)"]
    end

    subgraph Pages ["Frontend Pages (React SPA — 13 Routes)"]
        direction LR
        P1["Evidence Board"]
        P2["Chain of Custody"]
        P3["Access Approvals"]
        P4["Audit Trail"]
        P5["Analytics / Dashboard"]
        P6["Settings"]
    end

    subgraph EvCan ["Evidence Canister — main.mo (System Hub)"]
        direction TB
        UM1["User Management\nregisterUser / approveUser\nsetUserRole / toggleUserStatus"]
        EM1["Evidence Management\ncreateEvidenceAdvanced\nuploadEvidenceChunk / listEvidence"]
        CT1["Custody Transfers\ntransferCustody\nacceptTransfer / rejectTransfer"]
        AR1["Access Request Workflow\nrequestDownloadAccess\nrequestCustody / resolveAccessRequest"]
        DT1["Download Tokens\ncreateDownloadToken\nredeemDownloadToken / getEvidenceChunk"]
        DM1["Disposition Management\nsetDisposition / requestDeletion\nconfirmDeletion / rejectDeletion"]
        SS1["System Statistics\ngetStatistics"]
    end

    subgraph AuCan ["Audit Canister — main.mo (Append-Only Log)"]
        direction TB
        AuLogic["logEvent() — Shared Update Call\nGoes through ICP consensus"]
        AuDB[("Stable Buffer\nL1 → L2 → L3 → ...\nNo delete or overwrite")]
        AuLogic --- AuDB
    end

    subgraph DbCan ["Dashboard Canister (Thin Proxy)"]
        DbLogic["getSystemStats()\nProxies evidence.getStatistics()"]
    end

    II_ts -->|"Injects cryptographic identity"| Actors
    Actors -->|"Reads/writes session state"| AuthStore
    AuthStore -..->|"ProtectedRoute guard"| Pages
    NotifStore -..->|"Toast feedback"| Pages
    ThemeStore -..->|"Theme tokens"| Pages

    Pages ==>|"actors.ts HTTP Agent RPC"| EvCan
    Pages ==>|"actors.ts HTTP Agent RPC"| AuCan
    Pages ==>|"actors.ts HTTP Agent RPC"| DbCan

    EvCan -.-|"await audit.logEvent()\non every state change"| AuLogic
    DbLogic -.-|"await evidence.getStatistics()"| SS1
```
