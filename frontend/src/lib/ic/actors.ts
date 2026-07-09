import { HttpAgent, Actor } from '@dfinity/agent';
import { IDL } from '@dfinity/candid';
import { getAuthClientInstance } from '@/lib/internetIdentity';
import { useAuthStore } from '@/stores/authStore';

const host = (import.meta as any).env.VITE_IC_HOST ?? 'http://127.0.0.1:4943';
const isLocalHost =
  typeof host === 'string' && (host.includes('127.0.0.1') || host.includes('localhost'));
const DASHBOARD_CANISTER_ID = (import.meta as any).env.VITE_DASHBOARD_CANISTER_ID;
const EVIDENCE_CANISTER_ID = (import.meta as any).env.VITE_EVIDENCE_CANISTER_ID;
const AUDIT_CANISTER_ID = (import.meta as any).env.VITE_AUDIT_CANISTER_ID;

const createAgent = async () => {
  const authClient = await getAuthClientInstance();
  
  if (!(await authClient.isAuthenticated())) {
    useAuthStore.getState().logout();
    throw new Error('Session expired. Please log in again.');
  }
  
  const identity = authClient.getIdentity();

  // Debug: log which host the agent is configured to talk to and whether
  // it is treated as a local replica. This helps diagnose certificate
  // verification issues.
  // eslint-disable-next-line no-console
  console.log('[IC Agent] Using host', host, 'isLocalHost =', isLocalHost);

  const agent = new HttpAgent({
    host,
    identity,
    // For local replica we relax query signature verification and
    // fetch the root key/time so certificates validate correctly.
    verifyQuerySignatures: !isLocalHost,
    shouldFetchRootKey: isLocalHost,
    shouldSyncTime: isLocalHost,
  } as any);

  if (isLocalHost) {
    try {
      await agent.fetchRootKey();
      await agent.syncTime();
    } catch (e) {
      console.warn('Local replica initialization error (fetchRootKey/syncTime). Is the replica running?', e);
    }
  }

  return agent;
};

const dashboardIdlFactory = ({ IDL }: any) => {
  const SystemStats = IDL.Record({
    totalEvidence: IDL.Nat,
    activeCases: IDL.Nat,
    storageUsed: IDL.Nat,
    users: IDL.Nat,
  });

  return IDL.Service({
    getStatistics: IDL.Func([], [SystemStats], []),
  });
};

const evidenceIdlFactory = ({ IDL }: any) => {
  const Timestamp = IDL.Int;

  const UserRole = IDL.Variant({
    Admin: IDL.Null,
    Investigator: IDL.Null,
    Auditor: IDL.Null,
    Viewer: IDL.Null,
  });

  const DispositionStatus = IDL.Variant({
    Active: IDL.Null,
    Archived: IDL.Null,
    Returned: IDL.Null,
    Destroyed: IDL.Null,
    TransferredOut: IDL.Null,
  });

  const TransferStatus = IDL.Variant({
    Pending: IDL.Null,
    Accepted: IDL.Null,
    Rejected: IDL.Null,
  });

  const User = IDL.Record({
    id: IDL.Principal,
    name: IDL.Text,
    role: UserRole,
    department: IDL.Text,
    createdAt: Timestamp,
    lastActive: Timestamp,
    isActive: IDL.Bool,
  });

  const EvidenceMetadata = IDL.Record({
    id: IDL.Text,
    caseNumber: IDL.Text,
    description: IDL.Text,
    evidenceType: IDL.Text,
    fileSize: IDL.Nat,
    mimeType: IDL.Text,
    hash: IDL.Text,
    owner: IDL.Principal,
    currentCustodian: IDL.Principal,
    createdAt: Timestamp,
    updatedAt: Timestamp,
    isActive: IDL.Bool,
    tags: IDL.Vec(IDL.Text),
    chainHash: IDL.Text,
    collectorName: IDL.Opt(IDL.Text),
    collectorRole: IDL.Opt(IDL.Text),
    collectionDateTime: IDL.Opt(Timestamp),
    collectionLocation: IDL.Opt(IDL.Text),
    legalAuthority: IDL.Opt(IDL.Text),
    deviceSerial: IDL.Opt(IDL.Text),
    deviceIMEI: IDL.Opt(IDL.Text),
    deviceMAC: IDL.Opt(IDL.Text),
    deviceIP: IDL.Opt(IDL.Text),
    deviceAccountId: IDL.Opt(IDL.Text),
    storageLocation: IDL.Opt(IDL.Text),
    packagingType: IDL.Opt(IDL.Text),
    sealTags: IDL.Vec(IDL.Text),
    dispositionStatus: DispositionStatus,
    dispositionDateTime: IDL.Opt(Timestamp),
    dispositionAuthority: IDL.Opt(IDL.Text),
    dispositionMethod: IDL.Opt(IDL.Text),
    deletionRequestedBy: IDL.Opt(IDL.Principal),
    deletionRequestedAt: IDL.Opt(Timestamp),
  });

  const CustodyRecord = IDL.Record({
    id: IDL.Text,
    evidenceId: IDL.Text,
    from: IDL.Principal,
    to: IDL.Principal,
    timestamp: Timestamp,
    reason: IDL.Text,
    previousHash: IDL.Opt(IDL.Text),
    currentHash: IDL.Text,
    signature: IDL.Text,
    status: TransferStatus,
    decidedBy: IDL.Opt(IDL.Principal),
    decidedAt: IDL.Opt(Timestamp),
    decisionNote: IDL.Opt(IDL.Text),
  });

  const SystemStats = IDL.Record({
    totalEvidence: IDL.Nat,
    activeCases: IDL.Nat,
    storageUsed: IDL.Nat,
    users: IDL.Nat,
  });

  const IntegrityResult = IDL.Record({
    isValid: IDL.Bool,
    computedHash: IDL.Text,
    storedHash: IDL.Text,
  });

  const IntegritySummary = IDL.Record({
    isValid: IDL.Bool,
    computedHash: IDL.Text,
    storedHash: IDL.Text,
  });

  const AccessRequestStatus = IDL.Variant({
    Pending: IDL.Null,
    Approved: IDL.Null,
    Rejected: IDL.Null,
  });

  const AccessRequestType = IDL.Variant({
    Download: IDL.Null,
    Custody: IDL.Null,
  });

  const AccessRequest = IDL.Record({
    id: IDL.Text,
    evidenceId: IDL.Text,
    requestType: AccessRequestType,
    requester: IDL.Principal,
    requesterName: IDL.Text,
    requesterDepartment: IDL.Text,
    justification: IDL.Text,
    status: AccessRequestStatus,
    requestedAt: Timestamp,
    resolvedAt: IDL.Opt(Timestamp),
    resolvedBy: IDL.Opt(IDL.Principal),
    tokenValue: IDL.Opt(IDL.Text),
  });

  const EvidenceReport = IDL.Record({
    metadata: IDL.Opt(EvidenceMetadata),
    custody: IDL.Vec(CustodyRecord),
    integrity: IDL.Opt(IntegritySummary),
  });

  return IDL.Service({
    registerUser: IDL.Func([IDL.Text, IDL.Text], [User], []),
    getCurrentUser: IDL.Func([], [IDL.Opt(User)], ['query']),
    approveUser: IDL.Func([IDL.Principal, UserRole], [IDL.Opt(User)], []),
    listUsers: IDL.Func([], [IDL.Vec(User)], ['query']),
    setUserRole: IDL.Func([IDL.Principal, UserRole], [IDL.Opt(User)], []),
    toggleUserStatus: IDL.Func([IDL.Principal], [IDL.Opt(User)], []),
    createEvidence: IDL.Func(
      [IDL.Text, IDL.Text, IDL.Text, IDL.Vec(IDL.Text), IDL.Vec(IDL.Nat8), IDL.Text],
      [EvidenceMetadata],
      [],
    ),
    createEvidenceAdvanced: IDL.Func(
      [
        IDL.Text,
        IDL.Text,
        IDL.Text,
        IDL.Vec(IDL.Text),
        IDL.Vec(IDL.Nat8),
        IDL.Text,
        IDL.Opt(IDL.Text),
        IDL.Opt(IDL.Text),
        IDL.Opt(Timestamp),
        IDL.Opt(IDL.Text),
        IDL.Opt(IDL.Text),
        IDL.Opt(IDL.Text),
        IDL.Opt(IDL.Text),
        IDL.Opt(IDL.Text),
        IDL.Opt(IDL.Text),
        IDL.Opt(IDL.Text),
        IDL.Opt(IDL.Text),
        IDL.Opt(IDL.Text),
        IDL.Vec(IDL.Text),
      ],
      [EvidenceMetadata],
      [],
    ),
    getEvidence: IDL.Func([IDL.Text], [IDL.Opt(EvidenceMetadata)], ['query']),
    listEvidence: IDL.Func([], [IDL.Vec(EvidenceMetadata)], ['query']),
    getEvidenceFile: IDL.Func([IDL.Text], [IDL.Opt(IDL.Vec(IDL.Nat8))], ['query']),
    transferCustody: IDL.Func([IDL.Text, IDL.Principal, IDL.Text], [IDL.Opt(CustodyRecord)], []),
    getCustodyChain: IDL.Func([IDL.Text], [IDL.Vec(CustodyRecord)], ['query']),
    getMyIncomingTransfers: IDL.Func([], [IDL.Vec(CustodyRecord)], []),
    getStatistics: IDL.Func([], [SystemStats], ['query']),
    verifyIntegrity: IDL.Func([IDL.Text], [IntegrityResult], []),
    generateEvidenceReport: IDL.Func([IDL.Text], [EvidenceReport], []),
    createDownloadToken: IDL.Func(
      [IDL.Text, IDL.Principal],
      [IDL.Opt(IDL.Text)],
      [],
    ),
    redeemDownloadToken: IDL.Func(
      [IDL.Text],
      [IDL.Opt(IDL.Vec(IDL.Nat8))],
      [],
    ),
    updateStorageDetails: IDL.Func(
      [IDL.Text, IDL.Opt(IDL.Text), IDL.Opt(IDL.Text), IDL.Vec(IDL.Text)],
      [IDL.Opt(EvidenceMetadata)],
      [],
    ),
    setDisposition: IDL.Func(
      [IDL.Text, DispositionStatus, IDL.Text, IDL.Text],
      [IDL.Opt(EvidenceMetadata)],
      [],
    ),
    requestDownloadAccess: IDL.Func([IDL.Text, IDL.Text], [IDL.Text], []),
    listPendingAccessRequests: IDL.Func([], [IDL.Vec(AccessRequest)], ['query']),
    getMyAccessRequests: IDL.Func([IDL.Principal], [IDL.Vec(AccessRequest)], ['query']),
    resolveAccessRequest: IDL.Func([IDL.Text, IDL.Bool], [], []),
    requestCustody: IDL.Func([IDL.Text, IDL.Text], [IDL.Text], []),
    getCustodyRequests: IDL.Func([IDL.Text], [IDL.Vec(AccessRequest)], ['query']),
    requestDeletion: IDL.Func([IDL.Text], [IDL.Opt(EvidenceMetadata)], []),
    confirmDeletion: IDL.Func([IDL.Text], [IDL.Bool], []),
    rejectDeletion: IDL.Func([IDL.Text], [IDL.Opt(EvidenceMetadata)], []),
    acceptTransfer: IDL.Func([IDL.Text], [IDL.Opt(CustodyRecord)], []),
    rejectTransfer: IDL.Func([IDL.Text, IDL.Text], [IDL.Opt(CustodyRecord)], []),
  });
};

const auditIdlFactory = ({ IDL }: any) => {
  const Timestamp = IDL.Int;

  const AuditRecord = IDL.Record({
    id: IDL.Nat,
    eventType: IDL.Text,
    userId: IDL.Principal,
    evidenceId: IDL.Opt(IDL.Text),
    details: IDL.Text,
    timestamp: Timestamp,
  });

  const AuditReport = IDL.Record({
    startDate: Timestamp,
    endDate: Timestamp,
    totalEvents: IDL.Nat,
  });

  return IDL.Service({
    logEvent: IDL.Func(
      [IDL.Text, IDL.Principal, IDL.Opt(IDL.Text), IDL.Text],
      [],
      [],
    ),
    getAuditLogs: IDL.Func(
      [IDL.Opt(Timestamp), IDL.Opt(Timestamp), IDL.Opt(IDL.Nat)],
      [IDL.Vec(AuditRecord)],
      ['query'],
    ),
    generateAuditReport: IDL.Func([Timestamp, Timestamp], [AuditReport], ['query']),
  });
};

export const getDashboardActor = async () => {
  if (!DASHBOARD_CANISTER_ID) {
    throw new Error('VITE_DASHBOARD_CANISTER_ID is not set');
  }

  const agent = await createAgent();

  return Actor.createActor(dashboardIdlFactory as any, {
    agent,
    canisterId: DASHBOARD_CANISTER_ID,
  });
};

export const getEvidenceActor = async () => {
  if (!EVIDENCE_CANISTER_ID) {
    throw new Error('VITE_EVIDENCE_CANISTER_ID is not set');
  }

  const agent = await createAgent();

  return Actor.createActor(evidenceIdlFactory as any, {
    agent,
    canisterId: EVIDENCE_CANISTER_ID,
  });
};

export const getAuditActor = async () => {
  if (!AUDIT_CANISTER_ID) {
    throw new Error('VITE_AUDIT_CANISTER_ID is not set');
  }

  const agent = await createAgent();

  return Actor.createActor(auditIdlFactory as any, {
    agent,
    canisterId: AUDIT_CANISTER_ID,
  });
};
