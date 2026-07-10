import { useEffect, useMemo, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { getAuditActor, getEvidenceActor } from '@/lib/ic/actors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  History,
  Download,
  RefreshCw,
  Search,
  Filter,
  Calendar as CalendarIcon,
  User as UserIcon,
  ShieldCheck,
  Package,
  ArrowRightLeft,
  FileBox,
  BrainCircuit,
  Terminal,
  Clock,
  Plus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

import { Principal } from '@dfinity/principal';

interface AuditLog {
  id: string;
  eventType: string;
  userId: string;
  evidenceId: string | null;
  details: string;
  timestamp: string;
}

const EVENT_CONFIG: Record<string, { icon: any; color: string; bg: string }> = {
  'Submission': { icon: Plus, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  'TransferRequested': { icon: ArrowRightLeft, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  'TransferAccepted': { icon: ShieldCheck, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  'SetDisposition': { icon: History, color: 'text-slate-500', bg: 'bg-slate-500/10' },
  'IntegrityCheck': { icon: ShieldCheck, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  'AISummary': { icon: BrainCircuit, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  'UserRegistration': { icon: UserIcon, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  'UserLogin': { icon: UserIcon, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  'AccessDenied': { icon: ShieldCheck, color: 'text-red-500', bg: 'bg-red-500/10' },
};

const AuditTrail = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [evidenceFilter, setEvidenceFilter] = useState('');
  const [limit, setLimit] = useState('200');

  const loadLogs = async () => {
    setIsLoading(true);
    try {
      const auditActor = await getAuditActor();
      const fromTs = fromDate ? (BigInt(new Date(fromDate).getTime()) * 1000000n) : null;
      const toTs = toDate ? (BigInt(new Date(toDate).getTime()) * 1000000n) : null;
      const limitNum = limit.trim() ? Number(limit) : NaN;

      const evidenceActor = await getEvidenceActor();
      const [result, evidenceListRaw] = await Promise.all([
        auditActor.getAuditLogs(
          fromTs === null ? [] : [fromTs],
          toTs === null ? [] : [toTs],
          Number.isNaN(limitNum) ? [] : [BigInt(limitNum)],
        ) as any,
        evidenceActor.listEvidence() as any
      ]);

      const evidenceMap = new Map();
      (evidenceListRaw || []).forEach((ev: any) => {
        evidenceMap.set(ev.id, ev);
      });
      
      // Normalize raw Motoko data into standard TypeScript interface
      const normalizedLogs: AuditLog[] = (result || []).map((raw: any) => {
        const evId = raw.evidenceId && raw.evidenceId[0] ? raw.evidenceId[0] : null;
        let enhancedDetails = raw.details;
        
        if (raw.eventType === 'CREATE' && evId && evidenceMap.has(evId)) {
           const ev = evidenceMap.get(evId);
           enhancedDetails = `Registered new evidence - Case: ${ev.caseNumber} | Type: ${ev.evidenceType} | Desc: ${ev.description}`;
        }

        return {
          id: String(raw.id),
          eventType: raw.eventType,
          userId: raw.userId?.toText ? raw.userId.toText() : String(raw.userId),
          evidenceId: evId,
          details: enhancedDetails,
          timestamp: typeof raw.timestamp === 'bigint' ? new Date(Number(raw.timestamp / 1000000n)).toLocaleString() : String(raw.timestamp)
        };
      });
      
      setLogs(normalizedLogs);
    } catch (err) {
      toast.error('Failed to load audit logs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const formatTimestamp = (ts: any) => {
    if (typeof ts === 'bigint') {
      const ms = Number(ts / 1000000n);
      return new Date(ms).toLocaleString();
    }
    return String(ts);
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const userMatch = !userFilter || log.userId.toLowerCase().includes(userFilter.toLowerCase());
      const evMatch = !evidenceFilter || (log.evidenceId && log.evidenceId.toLowerCase().includes(evidenceFilter.toLowerCase()));
      return userMatch && evMatch;
    });
  }, [logs, userFilter, evidenceFilter]);

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      events: filteredLogs
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-export-${new Date().getTime()}.json`;
    a.click();
    toast.success("Audit export triggered");
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-10 max-w-7xl mx-auto w-full px-2 sm:px-4 lg:px-8 pt-4">
        {/* Professional Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1 mb-8">
          <div className="flex flex-col gap-1 mb-2">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Audit Trail
            </h1>
            <p className="text-muted-foreground font-medium text-sm flex items-center gap-2">
              <Terminal className="w-4 h-4 text-primary" />
              Immutable visual timeline of all authorized operations on the ForensicChain network.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={handleExport}
              className="rounded-xl h-10 px-5 font-bold text-xs uppercase tracking-widest bg-white border border-border/50"
            >
              <Download className="w-4 h-4 mr-3" />
              Export Protocol
            </Button>
            <Button
              onClick={loadLogs}
              disabled={isLoading}
              className="rounded-xl h-10 px-6 font-bold text-xs uppercase tracking-widest bg-primary hover:bg-primary/90 text-white shadow-sm border-0"
            >
              <RefreshCw className={cn("w-4 h-4 mr-3", isLoading && "animate-spin")} />
              Sync Ledger
            </Button>
          </div>
        </div>

        {/* Global Filters Panel */}
        <div className="p-6 rounded-2xl bg-card border border-border/50 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="space-y-1.5 col-span-1">
            <Label className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1.5">
              <UserIcon className="w-3 h-3" /> Investigator
            </Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
              <Input
                placeholder="Principal ID..."
                className="pl-9 h-10 rounded-xl bg-muted/30 border-none focus:ring-1 focus:ring-primary/40 transition-all"
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5 col-span-1">
            <Label className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1.5">
              <FileBox className="w-3 h-3" /> Evidence
            </Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
              <Input
                placeholder="Evidence ID..."
                className="pl-9 h-10 rounded-xl bg-muted/30 border-none focus:ring-1 focus:ring-primary/40 transition-all"
                value={evidenceFilter}
                onChange={(e) => setEvidenceFilter(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5 col-span-1">
            <Label className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1.5">
              <CalendarIcon className="w-3 h-3" /> Since
            </Label>
            <Input
              type="date"
              className="h-10 rounded-xl bg-muted/30 border-none focus:ring-1 focus:ring-primary/40 transition-all"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 col-span-1">
            <Label className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1.5">
              <Filter className="w-3 h-3" /> Limit
            </Label>
            <Input
              type="number"
              className="h-10 rounded-xl bg-muted/30 border-none focus:ring-1 focus:ring-primary/40 transition-all"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
            />
          </div>
        </div>

        {/* Vertical Timeline */}
        <div className="timeline-container px-4">
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {filteredLogs.map((log, i) => {
                const config = EVENT_CONFIG[log.eventType] || { icon: Terminal, color: 'text-muted-foreground', bg: 'bg-muted' };
                const Icon = config.icon;
                const evId = log.evidenceId && log.evidenceId[0] ? log.evidenceId[0] : null;

                return (
                  <motion.div
                    key={log.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="timeline-item group"
                  >
                    {/* The Node Icon */}
                    <div className={cn(
                      "timeline-node",
                      config.bg,
                      config.color
                    )}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>

                    {/* The Event Card */}
                    <div className="timeline-content">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                        <div className="flex items-center gap-3">
                          <div className={cn("px-2.5 py-1 rounded-lg font-bold text-[10px] uppercase tracking-wider border", config.bg, config.color)}>
                            {log.eventType}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                            <Clock className="w-3.5 h-3.5" />
                            {log.timestamp}
                          </div>
                        </div>
                        <div className="text-[10px] font-mono font-bold text-muted-foreground bg-muted/50 px-2 py-1 rounded border border-border/30">
                          LOG-ID: {log.id.padStart(6, '0')}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <p className="text-[15px] font-semibold text-foreground leading-snug">
                          {log.details}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-border/40">
                          <div className="space-y-2">
                            <div className="text-[10px] uppercase text-muted-foreground font-black tracking-widest">Authorized Investigator</div>
                            <div className="flex items-center gap-2 group/principal">
                              <UserIcon className="w-3.5 h-3.5 text-primary/40" />
                              <code className="text-[11px] font-mono text-foreground/70 break-all bg-muted/20 px-2 py-1 rounded-lg border border-border/20">
                                {log.userId}
                              </code>
                            </div>
                          </div>
                          {log.evidenceId && (
                            <div className="space-y-2">
                              <div className="text-[10px] uppercase text-muted-foreground font-black tracking-widest">Cryptographic Object</div>
                              <div className="flex items-center gap-2">
                                <FileBox className="w-3.5 h-3.5 text-primary/40" />
                                <span className="font-mono text-[11px] text-primary font-bold bg-primary/5 px-2 py-1 rounded-lg border border-primary/10">
                                  {log.evidenceId}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {filteredLogs.length === 0 && !isLoading && (
              <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-50">
                <History className="w-12 h-12" />
                <p className="text-sm font-medium">No events found in the audit ledger</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AuditTrail;
