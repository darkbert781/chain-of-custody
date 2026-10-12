import { useEffect, useMemo, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { getAuditActor, getEvidenceActor } from '@/lib/ic/actors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  ArrowRightLeft,
  FileBox,
  BrainCircuit,
  Terminal,
  Clock,
  Plus,
  Hash,
  Activity,
  Users,
  ChevronDown,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface AuditLog {
  id: string;
  eventType: string;
  userId: string;
  evidenceId: string | null;
  details: string;
  timestamp: string;
}

type EventKey =
  | 'Submission' | 'TransferRequested' | 'TransferAccepted'
  | 'SetDisposition' | 'IntegrityCheck' | 'AISummary'
  | 'UserRegistration' | 'UserLogin' | 'AccessDenied' | 'CREATE' | 'other';

const EVENT_CONFIG: Record<string, { icon: any; label: string; color: string; dot: string; chip: string }> = {
  'CREATE':           { icon: Plus,           label: 'Submission',     color: 'text-emerald-600',  dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  'Submission':       { icon: Plus,           label: 'Submission',     color: 'text-emerald-600',  dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  'TransferRequested':{ icon: ArrowRightLeft, label: 'Transfer Req.',  color: 'text-blue-600',     dot: 'bg-blue-500',    chip: 'bg-blue-50 text-blue-700 border-blue-200' },
  'TransferAccepted': { icon: ShieldCheck,    label: 'Transfer OK',    color: 'text-emerald-600',  dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  'SetDisposition':   { icon: FileBox,        label: 'Disposition',    color: 'text-slate-600',    dot: 'bg-slate-400',   chip: 'bg-slate-50 text-slate-700 border-slate-200' },
  'IntegrityCheck':   { icon: ShieldCheck,    label: 'Integrity',      color: 'text-blue-600',     dot: 'bg-blue-500',    chip: 'bg-blue-50 text-blue-700 border-blue-200' },
  'AISummary':        { icon: BrainCircuit,   label: 'AI Summary',     color: 'text-purple-600',   dot: 'bg-purple-500',  chip: 'bg-purple-50 text-purple-700 border-purple-200' },
  'UserRegistration': { icon: UserIcon,       label: 'Registration',   color: 'text-emerald-600',  dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  'UserLogin':        { icon: UserIcon,       label: 'Login',          color: 'text-blue-600',     dot: 'bg-blue-500',    chip: 'bg-blue-50 text-blue-700 border-blue-200' },
  'AccessDenied':     { icon: ShieldCheck,    label: 'Access Denied',  color: 'text-red-600',      dot: 'bg-red-500',     chip: 'bg-red-50 text-red-700 border-red-200' },
};

const getFallbackConfig = () => ({
  icon: Terminal, label: 'System Event', color: 'text-slate-500',
  dot: 'bg-slate-300', chip: 'bg-slate-50 text-slate-600 border-slate-200'
});

const AuditTrail = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [evidenceFilter, setEvidenceFilter] = useState('');
  const [limit, setLimit] = useState('200');
  const [activeEventFilter, setActiveEventFilter] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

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

      const normalizedLogs: AuditLog[] = (result || []).map((raw: any) => {
        const evId = raw.evidenceId && raw.evidenceId[0] ? raw.evidenceId[0] : null;
        let enhancedDetails = raw.details;
        if (raw.eventType === 'CREATE' && evId && evidenceMap.has(evId)) {
          const ev = evidenceMap.get(evId);
          enhancedDetails = `Registered new evidence — Case: ${ev.caseNumber} | Type: ${ev.evidenceType} | ${ev.description}`;
        }
        return {
          id: String(raw.id),
          eventType: raw.eventType,
          userId: raw.userId?.toText ? raw.userId.toText() : String(raw.userId),
          evidenceId: evId,
          details: enhancedDetails,
          timestamp: typeof raw.timestamp === 'bigint'
            ? new Date(Number(raw.timestamp / 1000000n)).toLocaleString()
            : String(raw.timestamp)
        };
      });

      setLogs(normalizedLogs);
    } catch (err) {
      toast.error('Failed to load audit logs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadLogs(); }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const userMatch = !userFilter || log.userId.toLowerCase().includes(userFilter.toLowerCase());
      const evMatch = !evidenceFilter || (log.evidenceId && log.evidenceId.toLowerCase().includes(evidenceFilter.toLowerCase()));
      const typeMatch = !activeEventFilter || log.eventType === activeEventFilter;
      return userMatch && evMatch && typeMatch;
    });
  }, [logs, userFilter, evidenceFilter, activeEventFilter]);

  // Compute stats
  const stats = useMemo(() => {
    const uniqueUsers = new Set(logs.map(l => l.userId)).size;
    const uniqueEvidence = new Set(logs.filter(l => l.evidenceId).map(l => l.evidenceId)).size;
    const typeCounts: Record<string, number> = {};
    logs.forEach(l => { typeCounts[l.eventType] = (typeCounts[l.eventType] || 0) + 1; });
    return { total: logs.length, uniqueUsers, uniqueEvidence, typeCounts };
  }, [logs]);

  const eventTypes = useMemo(() => {
    const types = [...new Set(logs.map(l => l.eventType))];
    return types.sort();
  }, [logs]);

  const handleExport = () => {
    const payload = { exportedAt: new Date().toISOString(), totalEvents: filteredLogs.length, events: filteredLogs };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forensicchain-audit-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Audit log exported');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6">

        {/* ── Page Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <div className="p-2 bg-slate-900 rounded-xl">
                <History className="w-5 h-5 text-white" />
              </div>
              Audit Trail
            </h1>
            <p className="text-sm text-slate-500 mt-1.5 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-blue-500" />
              Immutable on-chain event ledger — all authorized operations on the ForensicChain network
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              onClick={handleExport}
              className="rounded-xl h-9 px-4 font-bold text-xs border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export JSON
            </Button>
            <Button
              onClick={loadLogs}
              disabled={isLoading}
              className="rounded-xl h-9 px-4 font-bold text-xs bg-slate-900 hover:bg-slate-800 text-white border-0"
            >
              <RefreshCw className={cn("w-3.5 h-3.5 mr-1.5", isLoading && "animate-spin")} />
              Sync Ledger
            </Button>
          </div>
        </div>

        {/* ── Stats Strip ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Events', value: stats.total.toLocaleString(), icon: Activity, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
            { label: 'Unique Investigators', value: stats.uniqueUsers.toLocaleString(), icon: Users, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
            { label: 'Evidence Referenced', value: stats.uniqueEvidence.toLocaleString(), icon: FileBox, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
            { label: 'Filtered Results', value: filteredLogs.length.toLocaleString(), icon: Filter, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100' },
          ].map(({ label, value, icon: Icon, color, bg, border }) => (
            <div key={label} className={cn("rounded-2xl border p-4 flex items-center gap-3", bg, border)}>
              <div className={cn("p-2 rounded-xl bg-white border", border)}>
                <Icon className={cn("w-4 h-4", color)} />
              </div>
              <div>
                <div className="text-xl font-black text-slate-900">{value}</div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Event Type Filter Chips ── */}
        {eventTypes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-1">Filter by type:</span>
            <button
              onClick={() => setActiveEventFilter(null)}
              className={cn(
                "px-3 py-1 rounded-full text-[11px] font-bold border transition-all",
                activeEventFilter === null
                  ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
              )}
            >
              All ({logs.length})
            </button>
            {eventTypes.map(type => {
              const cfg = EVENT_CONFIG[type] || getFallbackConfig();
              const count = stats.typeCounts[type] || 0;
              return (
                <button
                  key={type}
                  onClick={() => setActiveEventFilter(activeEventFilter === type ? null : type)}
                  className={cn(
                    "px-3 py-1 rounded-full text-[11px] font-bold border transition-all flex items-center gap-1.5",
                    activeEventFilter === type
                      ? cfg.chip + " shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                  )}
                >
                  <span className={cn("w-1.5 h-1.5 rounded-full", cfg.dot)} />
                  {cfg.label} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* ── Search / Filter Panel ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <button
            onClick={() => setShowFilters(v => !v)}
            className="w-full flex items-center justify-between px-5 py-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              Advanced Filters
              {(userFilter || evidenceFilter || fromDate || toDate) && (
                <span className="text-[10px] font-black bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Active</span>
              )}
            </span>
            <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform", showFilters && "rotate-180")} />
          </button>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden border-t border-slate-100"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
                      <UserIcon className="w-3 h-3" /> Investigator Principal
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300" />
                      <Input
                        placeholder="Search by Principal ID..."
                        className="pl-9 h-9 rounded-xl bg-slate-50 border-slate-200 text-sm focus-visible:ring-blue-500/30"
                        value={userFilter}
                        onChange={e => setUserFilter(e.target.value)}
                      />
                      {userFilter && (
                        <button onClick={() => setUserFilter('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                          <X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
                      <Hash className="w-3 h-3" /> Evidence ID
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300" />
                      <Input
                        placeholder="Search by Evidence ID..."
                        className="pl-9 h-9 rounded-xl bg-slate-50 border-slate-200 text-sm focus-visible:ring-blue-500/30"
                        value={evidenceFilter}
                        onChange={e => setEvidenceFilter(e.target.value)}
                      />
                      {evidenceFilter && (
                        <button onClick={() => setEvidenceFilter('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                          <X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
                      <CalendarIcon className="w-3 h-3" /> From Date
                    </label>
                    <Input
                      type="date"
                      className="h-9 rounded-xl bg-slate-50 border-slate-200 text-sm focus-visible:ring-blue-500/30"
                      value={fromDate}
                      onChange={e => setFromDate(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
                      <Filter className="w-3 h-3" /> Result Limit
                    </label>
                    <Input
                      type="number"
                      className="h-9 rounded-xl bg-slate-50 border-slate-200 text-sm focus-visible:ring-blue-500/30"
                      value={limit}
                      onChange={e => setLimit(e.target.value)}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Audit Table ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

          {/* Table header */}
          <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <Activity className="w-3.5 h-3.5" />
              {filteredLogs.length} event{filteredLogs.length !== 1 ? 's' : ''}
              {activeEventFilter && <span className="text-blue-600">· filtered by: {EVENT_CONFIG[activeEventFilter]?.label || activeEventFilter}</span>}
            </span>
            {isLoading && (
              <span className="flex items-center gap-1.5 text-[10px] font-bold text-blue-500">
                <RefreshCw className="w-3 h-3 animate-spin" />
                Syncing...
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/70 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">#</th>
                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Event</th>
                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Details</th>
                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Evidence Object</th>
                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Investigator</th>
                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 whitespace-nowrap">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <AnimatePresence mode="popLayout">
                  {filteredLogs.map((log, i) => {
                    const config = EVENT_CONFIG[log.eventType] || getFallbackConfig();
                    const Icon = config.icon;
                    return (
                      <motion.tr
                        key={log.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(i * 0.015, 0.3), duration: 0.25 }}
                        className="group hover:bg-slate-50/80 transition-colors"
                      >
                        {/* Row number */}
                        <td className="px-5 py-4 align-top">
                          <span className="text-[11px] font-mono text-slate-300 font-bold">{String(i + 1).padStart(3, '0')}</span>
                        </td>

                        {/* Event type badge */}
                        <td className="px-5 py-4 align-top whitespace-nowrap">
                          <div className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-black border",
                            config.chip
                          )}>
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            {config.label}
                          </div>
                        </td>

                        {/* Details */}
                        <td className="px-5 py-4 align-top max-w-xs">
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed" title={log.details}>
                            {log.details || <span className="italic text-slate-400">No details</span>}
                          </p>
                        </td>

                        {/* Evidence ID */}
                        <td className="px-5 py-4 align-top">
                          {log.evidenceId ? (
                            <code className="text-[10px] font-mono text-blue-700 bg-blue-50 border border-blue-200 px-2 py-1 rounded-lg whitespace-nowrap block w-fit">
                              {log.evidenceId.length > 18
                                ? `${log.evidenceId.substring(0, 8)}…${log.evidenceId.slice(-6)}`
                                : log.evidenceId}
                            </code>
                          ) : (
                            <span className="text-[11px] text-slate-300 italic font-medium">System</span>
                          )}
                        </td>

                        {/* Investigator */}
                        <td className="px-5 py-4 align-top">
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                              <UserIcon className="w-2.5 h-2.5 text-slate-400" />
                            </div>
                            <code className="text-[10px] font-mono text-slate-500" title={log.userId}>
                              {log.userId.length > 18
                                ? `${log.userId.substring(0, 12)}…`
                                : log.userId}
                            </code>
                          </div>
                        </td>

                        {/* Timestamp */}
                        <td className="px-5 py-4 align-top whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                            <Clock className="w-3 h-3 text-slate-300 shrink-0" />
                            {log.timestamp}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>

                {/* Empty state */}
                {filteredLogs.length === 0 && !isLoading && (
                  <tr>
                    <td colSpan={6} className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                          <History className="w-8 h-8 text-slate-300" />
                        </div>
                        <div>
                          <h3 className="font-black text-slate-700 text-base">No events found</h3>
                          <p className="text-sm text-slate-400 mt-1">
                            {logs.length === 0
                              ? 'The ledger is empty. Submit evidence or perform actions to generate audit entries.'
                              : 'Try clearing your filters or changing the event type selection.'}
                          </p>
                        </div>
                        {(activeEventFilter || userFilter || evidenceFilter) && (
                          <button
                            onClick={() => { setActiveEventFilter(null); setUserFilter(''); setEvidenceFilter(''); }}
                            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" /> Clear all filters
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}

                {/* Loading skeleton */}
                {isLoading && logs.length === 0 && (
                  [...Array(6)].map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      {[...Array(6)].map((_, j) => (
                        <td key={j} className="px-5 py-4">
                          <div className="h-4 bg-slate-100 rounded-lg w-full" />
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          {filteredLogs.length > 0 && (
            <div className="flex items-center justify-between px-5 py-3 bg-slate-50 border-t border-slate-200">
              <span className="text-[11px] text-slate-400 font-medium">
                Showing <span className="font-black text-slate-700">{filteredLogs.length}</span> of <span className="font-black text-slate-700">{logs.length}</span> events
              </span>
              <span className="text-[10px] font-mono text-slate-300 uppercase tracking-widest">
                Ledger synced · Tamper-evident · ICP
              </span>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AuditTrail;
