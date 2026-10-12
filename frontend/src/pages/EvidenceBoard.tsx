import { useEffect, useState, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getEvidenceActor, getAuditActor } from '@/lib/ic/actors';
import { Principal } from '@dfinity/principal';
import { toast } from 'sonner';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { QRCodeCanvas } from 'qrcode.react';
import JSZip from 'jszip';
import { useAuthStore } from '@/stores/authStore';
import { unwrapMotokoOptional, parsePrincipalToString, parseMotokoTimestamp } from '@/lib/motokoUtils';
import { useNotificationStore } from '@/stores/notificationStore';
import { getBrowserFingerprint } from '@/lib/fingerprint';

export interface EvidenceRecord {
  id: string;
  caseNumber: string;
  description: string;
  evidenceType: string;
  fileSize: number;
  totalChunks: number;
  mimeType: string;
  fileExtension: string;
  hash: string;
  owner: string;
  currentCustodian: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
  tags: string[];
  chainHash: string;
  collectorName: string | null;
  collectorRole: string | null;
  collectionDateTime: string | null;
  collectionLocation: string | null;
  legalAuthority: string | null;
  deviceSerial: string | null;
  deviceIMEI: string | null;
  deviceMAC: string | null;
  deviceIP: string | null;
  deviceAccountId: string | null;
  dispositionStatus: string;
  dispositionDateTime: string | null;
  dispositionAuthority: string | null;
  dispositionMethod: string | null;
  deletionRequestedBy: string | null;
  deletionRequestedAt: string | null;
}
import { EvidenceCard } from './evidence/EvidenceCard';
import {
  TransferDialog,
  SetDispositionDialog,
  RequestAccessDialog,
  CustodyRequestsDialog
} from './evidence/EvidenceDialogs';
import { EvidenceDetailView } from './evidence/EvidenceDetailView';
import { NewEvidenceDialog } from './evidence/NewEvidenceDialog';
import { ProposeSupplementDialog } from './evidence/ProposeSupplementDialog';
import { PendingSupplementsWidget } from './evidence/PendingSupplementsWidget';
import {
  Search,
  RefreshCw,
  Filter,
  Plus,
  LayoutGrid,
  List as ListIcon,
  Download,
  FileBox,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

const getExtensionFromMime = (mimeType?: string): string => {
  if (!mimeType) return '.bin';
  const mt = mimeType.toLowerCase();
  
  // Standard Formats
  if (mt === 'image/png') return '.png';
  if (mt === 'image/jpeg' || mt === 'image/jpg') return '.jpg';
  if (mt === 'image/gif') return '.gif';
  if (mt === 'application/pdf') return '.pdf';
  if (mt === 'text/plain') return '.txt';
  if (mt === 'application/zip') return '.zip';
  if (mt === 'application/json' || mt.includes('json')) return '.json';
  if (mt === 'text/csv' || mt.includes('csv')) return '.csv';

  // Forensic / Security Formats
  if (mt.includes('pcap') || mt === 'application/vnd.tcpdump.pcap') return '.pcap';
  if (mt.includes('e01')) return '.e01';
  if (mt.includes('ad1')) return '.ad1';
  if (mt.includes('sqlite') || mt === 'application/x-sqlite3') return '.sqlite';
  
  return '.bin';
};

const EvidenceBoard = () => {
  const { user } = useAuthStore();
  const userRole = user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Viewer';

  const [items, setItems] = useState<EvidenceRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dialog States
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceRecord | null>(null);
  const [isDetailViewOpen, setIsDetailViewOpen] = useState(false);
  const [isNewEvidenceOpen, setIsNewEvidenceOpen] = useState(false);
  const [isProposeSupplementOpen, setIsProposeSupplementOpen] = useState(false);
  const [supplementTargetEvidence, setSupplementTargetEvidence] = useState<EvidenceRecord | null>(null);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isDispositionOpen, setIsDispositionOpen] = useState(false);
  const [isAccessRequestOpen, setIsAccessRequestOpen] = useState(false);
  const [accessRequestType, setAccessRequestType] = useState<'Download' | 'Custody'>('Download');
  const [isCustodyRequestsOpen, setIsCustodyRequestsOpen] = useState(false);
  const [pendingCustodyRequests, setPendingCustodyRequests] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<{id: string, name: string, department: string}[]>([]);
  const [incomingTransfers, setIncomingTransfers] = useState<any[]>([]);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Other States
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  
  const addNotification = useNotificationStore(state => state.addNotification);

  const [filterType, setFilterType] = useState('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [viewingQrId, setViewingQrId] = useState<string | null>(null);

  // Side Panel State
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(false);

  const evidenceTypes = ['All', 'Digital', 'Multimedia', 'Network', 'Mobile', 'Cloud', 'Other'];

  const loadEvidence = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const actor = await getEvidenceActor();
      const listResult: any = await actor.listEvidence();
      
      const usersRes = await actor.listUsers() as any[];
      const normalizedUsers = usersRes.map((u: any) => ({
          id: parsePrincipalToString(u.id || u.principal),
          name: u.name,
          department: u.department || 'Unknown'
      }));
      setUsersList(normalizedUsers);

      const transfers = await actor.getMyIncomingTransfers() as any[];
      setIncomingTransfers(transfers);
      
      const normalized: EvidenceRecord[] = (listResult || []).map((raw: any) => ({
        id: raw.id,
        caseNumber: raw.caseNumber,
        description: raw.description,
        evidenceType: raw.evidenceType,
        fileSize: Number(raw.fileSize),
        totalChunks: Number(raw.totalChunks),
        mimeType: raw.mimeType,
        fileExtension: raw.fileExtension || '',
        hash: raw.hash,
        owner: parsePrincipalToString(raw.owner),
        currentCustodian: parsePrincipalToString(raw.currentCustodian),
        createdAt: parseMotokoTimestamp(raw.createdAt)?.toLocaleString() || '',
        updatedAt: parseMotokoTimestamp(raw.updatedAt)?.toLocaleString() || '',
        isActive: raw.isActive,
        tags: raw.tags || [],
        chainHash: raw.chainHash,
        collectorName: unwrapMotokoOptional(raw.collectorName),
        collectorRole: unwrapMotokoOptional(raw.collectorRole),
        collectionDateTime: parseMotokoTimestamp(unwrapMotokoOptional(raw.collectionDateTime))?.toLocaleString() || null,
        legalAuthority: unwrapMotokoOptional(raw.legalAuthority),
        deviceSerial: unwrapMotokoOptional(raw.deviceSerial),
        deviceIMEI: unwrapMotokoOptional(raw.deviceIMEI),
        deviceMAC: unwrapMotokoOptional(raw.deviceMAC),
        deviceIP: unwrapMotokoOptional(raw.deviceIP),
        deviceAccountId: unwrapMotokoOptional(raw.deviceAccountId),
        dispositionStatus: Object.keys(raw.dispositionStatus || {'Active': null})[0],
        dispositionDateTime: parseMotokoTimestamp(unwrapMotokoOptional(raw.dispositionDateTime))?.toLocaleString() || null,
        dispositionAuthority: unwrapMotokoOptional(raw.dispositionAuthority),
        dispositionMethod: unwrapMotokoOptional(raw.dispositionMethod),
        deletionRequestedBy: unwrapMotokoOptional(raw.deletionRequestedBy) ? parsePrincipalToString(unwrapMotokoOptional(raw.deletionRequestedBy)) : null,
        deletionRequestedAt: parseMotokoTimestamp(unwrapMotokoOptional(raw.deletionRequestedAt))?.toLocaleString() || null,
      }));
      
      setItems(normalized);
      
      // Fetch audit logs for the tracking timeline
      try {
        const auditActor = await getAuditActor();
        const logs = await auditActor.getAuditLogs([], [], [100n]); // fetch recent 100 logs
        const parsedLogs = (logs as any[]).map(log => ({
            id: log.id.toString(),
            actionType: log.eventType || 'Unknown',
            userId: parsePrincipalToString(log.userId),
            userName: parsePrincipalToString(log.userId), // For simplicity here
            evidenceId: unwrapMotokoOptional(log.evidenceId),
            details: log.details,
            timestamp: parseMotokoTimestamp(log.timestamp)?.toLocaleString() || '',
            success: log.success
        }));
        setAuditLogs(parsedLogs);
      } catch (e) {
        console.error("Failed to load audit logs for tracking view:", e);
      }
      
    } catch (err) {
      setError('Failed to load evidence list');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEvidence();
  }, []);

  const handleVerify = async (id: string) => {
    setVerifyingId(id);
    try {
      const actor = await getEvidenceActor();
      const result = await actor.verifyIntegrity(id) as any;
      if (result.isValid) {
        toast.success('Integrity verified', {
          description: `Cryptographic hash matches for evidence.`,
        });
      } else {
        const formatHash = (h: string) => h ? `${h.substring(0, 8)}...${h.substring(h.length - 8)}` : 'None';
        toast.error('Integrity mismatch', {
          description: `Stored: ${formatHash(result.storedHash)}, Computed: ${formatHash(result.computedHash)}`,
        });
      }
    } catch (err) {
      toast.error('Failed to verify integrity', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setVerifyingId(null);
    }
  };

  const handleRequestDeletion = async (id: string) => {
    try {
      const actor = await getEvidenceActor();
      await actor.requestDeletion(id);
      toast.success('Deletion requested', { description: 'Awaiting custodian confirmation.' });
      loadEvidence();
    } catch (err) {
      toast.error('Request failed', { description: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleConfirmDeletion = async (id: string) => {
    try {
      const actor = await getEvidenceActor();
      await actor.confirmDeletion(id);
      toast.success('Evidence deleted', { description: 'Record permanently removed from ledger.' });
      loadEvidence();
    } catch (err) {
      toast.error('Deletion failed', { description: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleRejectDeletion = async (id: string) => {
    try {
      const actor = await getEvidenceActor();
      await actor.rejectDeletion(id);
      toast.success('Deletion rejected', { description: 'The record remains intact.' });
      loadEvidence();
    } catch (err) {
      toast.error('Rejection failed', { description: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleRequestCustody = async (id: string) => {
    setSelectedId(id);
    setAccessRequestType('Custody');
    setIsAccessRequestOpen(true);
  };

  const handleViewCustodyRequests = async (id: string) => {
    try {
      setIsActionLoading(true);
      setSelectedId(id);
      const actor = await getEvidenceActor();
      const requests = await actor.getCustodyRequests(id) as any[];
      setPendingCustodyRequests(requests);
      setIsCustodyRequestsOpen(true);
    } catch (err) {
      toast.error('Failed to fetch requests', { description: err instanceof Error ? err.message : String(err) });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleAcceptIncomingTransfer = async (custodyId: string) => {
    try {
      setIsActionLoading(true);
      const actor = await getEvidenceActor();
      await actor.acceptTransfer(custodyId);
      toast.success('Transfer Accepted', { description: 'You are now the current custodian.' });
      loadEvidence();
    } catch (err) {
      toast.error('Accept Transfer failed', { description: err instanceof Error ? err.message : String(err) });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleRejectIncomingTransfer = async (custodyId: string) => {
    try {
      setIsActionLoading(true);
      const actor = await getEvidenceActor();
      await actor.rejectTransfer(custodyId, "Rejected via Dashboard");
      toast.success('Transfer Rejected', { description: 'The transfer request was declined.' });
      loadEvidence();
    } catch (err) {
      toast.error('Reject Transfer failed', { description: err instanceof Error ? err.message : String(err) });
    } finally {
      setIsActionLoading(false);
    }
  };

  const onTransferConfirm = async (recipientId: string, reason: string) => {
    if (!selectedId) return;
    try {
      setIsActionLoading(true);
      const actor = await getEvidenceActor();
      await actor.transferCustody(selectedId, Principal.fromText(recipientId), reason);
      toast.success('Transfer Initiated', { description: 'The recipient must accept to complete custody transfer.' });
      loadEvidence();
    } catch (err) {
      toast.error('Transfer failed', { description: err instanceof Error ? err.message : String(err) });
    } finally {
      setIsActionLoading(false);
      setIsTransferOpen(false);
    }
  };

  const onDispositionConfirm = async (status: string, authority: string, method: string) => {
    if (!selectedId) return;
    setIsActionLoading(true);
    try {
      const statusVariant: any = { [status]: null };
      const actor = await getEvidenceActor();
      const result = await actor.setDisposition(selectedId, statusVariant, authority, method);
      const updated = Array.isArray(result) ? result[0] : result;
      if (updated) {
        setItems(prev => prev.map(item => item.id === selectedId ? updated : item));
        toast.success("Disposition recorded");
      }
    } catch (err) {
      toast.error("Failed to record disposition");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDownload = async (id: string, format: string) => {
    if (format === "RAW") {
      const item = items.find(e => e.id === id);
      const isCustodian = item?.currentCustodian === user?.principal;
      
      if (userRole === "Admin" || isCustodian) {
        try {
          const actor = await getEvidenceActor();
          toast.info("Generating secure token...", { id: "dl-token" });
          
          const recipientPrincipal = Principal.fromText(user!.principal);
          const tokenOpt = await actor.createDownloadToken(id, recipientPrincipal);
          const token = unwrapMotokoOptional(tokenOpt as any);
          
          if (!token) {
            toast.error("Failed to generate download token", { id: "dl-token" });
            return;
          }
          
          toast.info("Redeeming secure token...", { id: "dl-token" });
          const result = await actor.redeemDownloadToken(token);
          const totalChunksOpt = Array.isArray(result) ? result[0] : result;
          if (totalChunksOpt === undefined || totalChunksOpt === null) {
            toast.error("File details not found or token expired", { id: "dl-token" });
            return;
          }
          
          const totalChunks = Number(totalChunksOpt);
          let allChunks = new Uint8Array();

          for (let i = 0; i < totalChunks; i++) {
              toast.info(`Downloading chunk ${i + 1}/${totalChunks}...`, { id: "dl-token" });
              const chunkOpt = await actor.getEvidenceChunk(id, BigInt(i));
              const chunkVal = Array.isArray(chunkOpt) ? chunkOpt[0] : chunkOpt;
              if (!chunkVal) {
                  throw new Error(`Chunk ${i} missing`);
              }
              const chunkArray = new Uint8Array(chunkVal as any);
              const newBuffer = new Uint8Array(allChunks.length + chunkArray.length);
              newBuffer.set(allChunks);
              newBuffer.set(chunkArray, allChunks.length);
              allChunks = newBuffer;
          }

          toast.info("Verifying cryptographic integrity...", { id: "dl-token" });
          const hashBuffer = await crypto.subtle.digest('SHA-256', allChunks.buffer);
          const hashArray = Array.from(new Uint8Array(hashBuffer));
          const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

          const meta = items.find(e => e.id === id);
          if (meta && meta.hash !== hashHex) {
              toast.error("Integrity Error: File hash mismatch! The file may have been tampered with.", { id: "dl-token" });
              return;
          }

          const mimeType = meta?.mimeType || 'application/octet-stream';
          const blob = new Blob([allChunks], { type: mimeType });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          const ext = meta?.fileExtension ? meta.fileExtension : getExtensionFromMime(mimeType);
          a.download = `evidence-${id}${ext}`;
          a.click();
          URL.revokeObjectURL(url);
          toast.success("Evidence downloaded securely", { id: "dl-token" });
        } catch (err) {
          toast.error("Secure download failed", { id: "dl-token" });
        }
      } else {
        // Enforce Zero Trust
        setSelectedId(id);
        setAccessRequestType('Download');
        setIsAccessRequestOpen(true);
      }
    } else {
      toast.info("Format not yet implemented in modular view");
    }
  };

  const onRequestAccessConfirm = async (justification: string) => {
    if (!selectedId) return;
    setIsActionLoading(true);
    try {
      const actor = await getEvidenceActor();
      const context = getBrowserFingerprint();
      
      let requestId;
      if (accessRequestType === 'Custody') {
        requestId = await actor.requestCustody(selectedId, justification, context);
      } else {
        requestId = await actor.requestDownloadAccess(selectedId, justification, context);
      }
      
      toast.success(`${accessRequestType} Request Submitted: ${requestId}`);
    } catch (err) {
      toast.error('Access Request Failed', { description: err instanceof Error ? err.message : String(err) });
    } finally {
      setIsActionLoading(false);
      setIsAccessRequestOpen(false);
    }
  };

  const filtered = useMemo(() => {
    return items.filter((e) => {
      const matchType = filterType === 'All' || e.evidenceType === filterType;
      const matchSearch = search === '' ||
        e.id?.toLowerCase().includes(search.toLowerCase()) ||
        e.caseNumber?.toLowerCase().includes(search.toLowerCase()) ||
        e.description?.toLowerCase().includes(search.toLowerCase());
      return matchType && matchSearch;
    });
  }, [items, search, filterType]);

  const selectedItem = useMemo(() => items.find(i => i.id === selectedId), [items, selectedId]);

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-10 max-w-7xl mx-auto w-full px-2 sm:px-4 lg:px-8 pt-4">
        {/* Professional Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1 mb-8">
          <div className="flex flex-col gap-1 mb-2">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Evidence Registry
            </h1>
            <p className="text-muted-foreground font-medium text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Secured Decentralized Forensic Ledger Controlled by Authority
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={loadEvidence}
              disabled={isLoading}
              className="rounded-xl h-10 px-5 font-bold text-xs uppercase tracking-widest bg-white border border-border/50"
            >
              <RefreshCw className={cn("w-4 h-4 mr-3", isLoading && "animate-spin")} />
              Sync Ledger
            </Button>
            <Button onClick={() => setIsNewEvidenceOpen(true)} className="rounded-xl h-10 px-6 font-bold text-xs uppercase tracking-widest bg-primary hover:bg-primary/90 text-white shadow-sm border-0">
              <Plus className="w-4 h-4 mr-2" />
              New Evidence
            </Button>
          </div>
        </div>

        {/* Multi-Party Pending Case Amendments Widget */}
        <PendingSupplementsWidget onRefresh={loadEvidence} />

        {/* Incoming Transfers Banner */}
        <AnimatePresence>
          {incomingTransfers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-blue-500/10 border border-blue-500/30 p-6 rounded-3xl shadow-lg mb-8"
            >
              <div className="flex items-center gap-3 text-blue-500 mb-4">
                <AlertCircle className="w-6 h-6" />
                <h3 className="font-bold text-lg">Action Required: Incoming Custody Transfers</h3>
              </div>
              <div className="grid gap-4">
                {incomingTransfers.map((tx: any) => (
                  <div key={tx.id} className="bg-card p-4 rounded-xl border flex items-center justify-between shadow-sm">
                    <div>
                      <p className="text-sm font-semibold">Transfer #{tx.id}</p>
                      <p className="text-xs text-muted-foreground mt-1">Evidence ID: <span className="font-mono bg-muted px-1 rounded">{tx.evidenceId}</span></p>
                      <p className="text-xs text-muted-foreground mt-1">Reason: "{tx.reason}"</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="border-red-500/30 text-red-500 hover:bg-red-500/10" onClick={() => handleRejectIncomingTransfer(tx.id)} disabled={isActionLoading}>
                        Reject
                      </Button>
                      <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => handleAcceptIncomingTransfer(tx.id)} disabled={isActionLoading}>
                        Accept Custody
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tactical Search & Filters */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-transparent to-primary/20 rounded-3xl blur opacity-25 group-hover:opacity-40 transition-opacity duration-1000" />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6 p-4 rounded-3xl bg-card/60 backdrop-blur-2xl border border-border/30 shadow-xl overflow-hidden">
            {/* Search Engine */}
            <div className="flex flex-1 items-center gap-4 bg-background/40 rounded-2xl px-5 py-3 border border-border/20 shadow-inner group-focus-within:border-primary/40 transition-all">
              <Search className="w-5 h-5 text-muted-foreground/60" />
              <input
                type="text"
                placeholder="Filter by hash, docket, or forensic details..."
                className="bg-transparent border-none focus:ring-0 text-sm w-full py-0 outline-none font-medium placeholder:text-muted-foreground/40"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-4">
              {/* Incoming Transfers Banner */}


              {/* View Controls */}
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/40 border border-border/20">
                <Button
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="icon"
                  className="h-10 w-10 rounded-lg shadow-sm"
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="icon"
                  className="h-10 w-10 rounded-lg shadow-sm"
                  onClick={() => setViewMode('list')}
                >
                  <ListIcon className="w-4 h-4" />
                </Button>
              </div>

              {/* Quick Filters */}
              <div className="flex items-center gap-2 px-1">
                {evidenceTypes.slice(0, 5).map(type => (
                  <button
                    key={type}
                    onClick={() => setFilterType(type)}
                    className={cn(
                      "px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all border",
                      filterType === type
                        ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20 translate-y-[-1px]"
                        : "bg-background/40 text-muted-foreground/70 border-border/30 hover:border-primary/30 hover:bg-background/60"
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Registry View Area */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8"
            >
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="h-[320px] rounded-[2.5rem] bg-muted/30 animate-pulse border border-border/10 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-background/40 to-transparent" />
                </div>
              ))}
            </motion.div>
          ) : filtered.length > 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 gap-6"
            >
              {filtered.map(item => (
                <EvidenceCard
                  key={item.id}
                  evidence={item}
                  onVerify={handleVerify}
                  onTransfer={(id) => { setSelectedId(id); setIsTransferOpen(true); }}
                  onSetDisposition={(id) => { setSelectedId(id); setIsDispositionOpen(true); }}
                  onDownload={handleDownload}
                  onShowQR={(id) => { setViewingQrId(id); setIsSidePanelOpen(true); }}
                  onRequestDeletion={handleRequestDeletion}
                  onConfirmDeletion={handleConfirmDeletion}
                  onRejectDeletion={handleRejectDeletion}
                  onRequestCustody={(id) => { setSelectedId(id); setIsAccessRequestOpen(true); }}
                  onViewCustodyRequests={(id) => { setSelectedId(id); setIsCustodyRequestsOpen(true); }}
                  onProposeSupplement={(ev) => {
                    setSupplementTargetEvidence(ev);
                    setIsProposeSupplementOpen(true);
                  }}
                  onViewDetail={(id) => {
                    const found = items.find(e => e.id === id);
                    if (found) {
                      setSelectedEvidence(found);
                      setIsDetailViewOpen(true);
                    }
                  }}
                />
              ))}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-32 rounded-[3.5rem] bg-card/40 border border-dashed border-border/30 shadow-inner relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-primary/[0.02] pointer-events-none" />
              <FileBox className="w-20 h-20 text-muted-foreground/20 mb-6 drop-shadow-2xl" />
              <h3 className="text-2xl font-bold text-foreground/80 tracking-tight">Access Log: Zero Items Found</h3>
              <p className="text-muted-foreground/60 mt-2 max-w-sm text-center font-medium">The forensic record is currently empty for the selected filters.</p>
              <Button
                variant="outline"
                className="mt-10 rounded-[1.5rem] h-12 px-8 border-primary/20 hover:border-primary font-bold text-xs uppercase tracking-[0.2em]"
                onClick={() => { setSearch(''); setFilterType('All'); }}
              >
                Reset Authorization Access
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dialogs */}
      <NewEvidenceDialog
        open={isNewEvidenceOpen}
        onOpenChange={setIsNewEvidenceOpen}
        onSuccess={loadEvidence}
      />
      <EvidenceDetailView
        evidence={selectedEvidence}
        open={isDetailViewOpen}
        onOpenChange={setIsDetailViewOpen}
        auditLogs={auditLogs}
        onTransfer={(id) => {
          setIsDetailViewOpen(false);
          setSelectedId(id);
          setIsTransferOpen(true);
        }}
        onDownload={(id) => handleDownload(id, 'RAW')}
        onVerify={handleVerify}
        onAISummary={(id) => toast.info('AI Summary requested', { description: `Generating forensic summary for ${id}` })}
      />
        <TransferDialog
          open={isTransferOpen}
          onOpenChange={setIsTransferOpen}
          onConfirm={onTransferConfirm}
          isLoading={isActionLoading}
          users={usersList}
        />
        <SetDispositionDialog
          open={isDispositionOpen}
          onOpenChange={setIsDispositionOpen}
          onConfirm={onDispositionConfirm}
          isLoading={isActionLoading}
          currentStatus={selectedItem?.dispositionStatus}
        />
        <RequestAccessDialog
          open={isAccessRequestOpen}
          onOpenChange={setIsAccessRequestOpen}
          onConfirm={onRequestAccessConfirm}
          isLoading={isActionLoading}
        />
        <CustodyRequestsDialog
          open={isCustodyRequestsOpen}
          onOpenChange={setIsCustodyRequestsOpen}
          requests={pendingCustodyRequests}
          onAccept={async (reqId, evidenceId, requester) => {
             try {
                setIsActionLoading(true);
                const actor = await getEvidenceActor();
                await actor.transferCustody(evidenceId, requester);
                toast.success('Custody Transferred', { description: 'The investigator is now the custodian.' });
                setIsCustodyRequestsOpen(false);
                loadEvidence();
             } catch (err) {
                toast.error('Transfer failed', { description: err instanceof Error ? err.message : String(err) });
             } finally {
                setIsActionLoading(false);
             }
          }}
          isLoading={isActionLoading}
        />

        {/* QR Code Modal (Simple version) */}
        {viewingQrId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-card border border-border p-8 rounded-3xl shadow-2xl flex flex-col items-center space-y-6 max-w-md w-full mx-4"
            >
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-2 border border-primary/20">
                  <ShieldCheck className="w-6 h-6 text-primary" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight">Security Label</h2>
                <p className="text-sm font-mono text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-xl break-all">ID: {viewingQrId}</p>
              </div>
              <div className="p-6 bg-white rounded-[2rem] shadow-inner border border-border/10">
                <QRCodeCanvas
                  value={`${window.location.origin}/custody?id=${viewingQrId}`}
                  size={200}
                />
              </div>
              <div className="w-full space-y-3">
                <Button className="w-full rounded-2xl h-12 font-bold uppercase tracking-widest text-xs" onClick={() => toast.info("Label downloaded (simulated)")}>Download high-res label</Button>
                <Button variant="ghost" onClick={() => setViewingQrId(null)} className="w-full rounded-2xl h-12 text-muted-foreground font-bold uppercase tracking-widest text-xs">Close Authorization</Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Propose Supplement Modal */}
        {supplementTargetEvidence && (
          <ProposeSupplementDialog
            evidenceId={supplementTargetEvidence.id}
            caseNumber={supplementTargetEvidence.caseNumber}
            open={isProposeSupplementOpen}
            onOpenChange={setIsProposeSupplementOpen}
            onSuccess={loadEvidence}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default EvidenceBoard;
