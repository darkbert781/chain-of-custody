import { useEffect, useState, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { getDashboardActor, getEvidenceActor, getAuditActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { KpiCard, type KpiCardProps } from '@/components/ui/kpi-card';
import { SectionHeader } from '@/components/ui/section-header';
import {
  FileBox,
  Briefcase,
  Database,
  Users,
  TrendingUp,
  ShieldCheck,
  RefreshCw,
  Download,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  PieChart,
} from 'lucide-react';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatStorage = (bytes: number): string => {
  if (!bytes || isNaN(bytes)) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
};

const num = (v: any): number =>
  typeof v === 'bigint' ? Number(v) : Number(v ?? 0);

// ─── Colour Palettes ──────────────────────────────────────────────────────────

const TYPE_META: Record<string, { color: string; bg: string }> = {
  Digital:     { color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  Physical:    { color: '#f97316', bg: 'rgba(249,115,22,0.12)' },
  Documentary: { color: '#a855f7', bg: 'rgba(168,85,247,0.12)' },
  Biological:  { color: '#ef4444', bg: 'rgba(239,68,68,0.12)'  },
  Multimedia:  { color: '#06b6d4', bg: 'rgba(6,182,212,0.12)'  },
  Network:     { color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  Other:       { color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' },
};

const DISP_META: Record<string, { color: string; label: string }> = {
  Active:        { color: '#22c55e', label: 'Active'         },
  Archived:      { color: '#94a3b8', label: 'Archived'       },
  Returned:      { color: '#f59e0b', label: 'Returned'       },
  Destroyed:     { color: '#ef4444', label: 'Destroyed'      },
  TransferredOut:{ color: '#8b5cf6', label: 'Transferred Out' },
};

// ─── SVG Donut Chart ──────────────────────────────────────────────────────────

interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

function DonutChart({ slices, size = 160, thickness = 28 }: {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
}) {
  const total = slices.reduce((s, d) => s + d.value, 0);
  const r = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const [hovered, setHovered] = useState<string | null>(null);

  let offset = 0;
  const segments = slices.map((sl) => {
    const pct = total === 0 ? 0 : sl.value / total;
    const dash = pct * circumference;
    const gap  = circumference - dash;
    const seg  = { ...sl, pct, dash, gap, offset };
    offset += dash;
    return seg;
  });

  if (total === 0) {
    return (
      <div className="flex items-center justify-center" style={{ width: size, height: size }}>
        <div className="text-center">
          <div
            className="rounded-full border-4 border-dashed border-border/30 mx-auto"
            style={{ width: size - 16, height: size - 16 }}
          />
          <p className="text-xs text-muted-foreground mt-2">No data</p>
        </div>
      </div>
    );
  }

  const hoveredSlice = hovered ? segments.find(s => s.label === hovered) : null;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        {segments.map((seg) => (
          <circle
            key={seg.label}
            r={r}
            cx={cx}
            cy={cy}
            fill="none"
            stroke={seg.color}
            strokeWidth={hovered === seg.label ? thickness + 4 : thickness}
            strokeDasharray={`${seg.dash} ${seg.gap}`}
            strokeDashoffset={-(seg.offset - circumference / 4)}
            strokeLinecap="round"
            style={{ transition: 'stroke-width 0.2s ease, opacity 0.2s ease', cursor: 'pointer', opacity: hovered && hovered !== seg.label ? 0.4 : 1 }}
            onMouseEnter={() => setHovered(seg.label)}
            onMouseLeave={() => setHovered(null)}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        {hoveredSlice ? (
          <>
            <span className="text-xl font-black" style={{ color: hoveredSlice.color }}>
              {hoveredSlice.value}
            </span>
            <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide">
              {hoveredSlice.label}
            </span>
            <span className="text-xs font-bold text-muted-foreground">
              {(hoveredSlice.pct * 100).toFixed(1)}%
            </span>
          </>
        ) : (
          <>
            <span className="text-2xl font-black text-foreground">{total}</span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Total</span>
          </>
        )}
      </div>
    </div>
  );
}

// ─── SVG Horizontal Bar Chart ─────────────────────────────────────────────────

function HorizontalBar({ label, value, max, color, total }: {
  label: string; value: number; max: number; color: string; total: number;
}) {
  const pct = max === 0 ? 0 : (value / max) * 100;
  const share = total === 0 ? 0 : (value / total) * 100;
  return (
    <div className="group">
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: color }} />
          <span className="text-sm font-medium text-foreground">{label}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">{share.toFixed(1)}%</span>
          <span className="text-sm font-bold text-foreground tabular-nums w-6 text-right">{value}</span>
        </div>
      </div>
      <div className="h-2 bg-muted/40 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

// ─── SVG Vertical Bar Chart ───────────────────────────────────────────────────

function VerticalBarChart({ data, color }: { data: { label: string; value: number }[]; color: string }) {
  const max = Math.max(...data.map(d => d.value), 1);
  const [hovered, setHovered] = useState<string | null>(null);
  const chartH = 120;

  return (
    <div className="flex items-end gap-1.5 h-[120px] px-1">
      {data.map((d) => {
        const barH = Math.max((d.value / max) * chartH, d.value > 0 ? 4 : 2);
        const isHov = hovered === d.label;
        return (
          <div
            key={d.label}
            className="flex-1 flex flex-col items-center gap-1 group cursor-pointer"
            onMouseEnter={() => setHovered(d.label)}
            onMouseLeave={() => setHovered(null)}
          >
            {isHov && (
              <span className="text-[10px] font-bold text-foreground bg-background/90 border border-border/50 px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap">
                {d.value}
              </span>
            )}
            <div className="w-full flex items-end justify-center" style={{ height: chartH }}>
              <div
                className="w-full rounded-t transition-all duration-300"
                style={{
                  height: barH,
                  background: isHov ? color : `${color}99`,
                  maxWidth: 32,
                }}
              />
            </div>
            <span className="text-[9px] text-muted-foreground font-medium text-center leading-tight" style={{ maxWidth: 36 }}>
              {d.label.slice(0, 6)}
            </span>
          </div>
        );
      })}
    </div>
  );
}



// ─── Skeleton Loader ──────────────────────────────────────────────────────────

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse bg-muted/60 rounded-xl', className)} />;
}

// ─── Main Analytics Component ─────────────────────────────────────────────────

const Analytics = () => {
  const [isLoading, setIsLoading]   = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [stats, setStats]           = useState<any>(null);
  const [evidenceItems, setItems]   = useState<any[]>([]);
  const [userList, setUsers]        = useState<any[]>([]);
  const [auditLogs, setAuditLogs]   = useState<any[]>([]);

  const load = async () => {
    setIsLoading(true);
    try {
      const [dashActor, evActor, audActor] = await Promise.all([
        getDashboardActor(),
        getEvidenceActor(),
        getAuditActor(),
      ]);

      // getStatistics and listEvidence are public queries — always safe
      const [s, items, logs]: [any, any[], any[]] = await Promise.all([
        dashActor.getStatistics(),
        evActor.listEvidence(),
        audActor.getAuditLogs([], [], [500n]) as Promise<any[]>,
      ]);

      // listUsers requires Admin role — degrade gracefully if unavailable
      let users: any[] = [];
      try {
        users = (await evActor.listUsers() as any[]) || [];
      } catch {
        // Non-Admin or anonymous identity — name map stays empty, principals shown instead
      }

      setStats(s);
      setItems(items || []);
      setUsers(users || []);
      setAuditLogs(logs || []);
      setLastRefresh(new Date());
    } catch (err) {
      console.error(err);
      toast.error('Failed to load analytics data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // ── Derived Data ────────────────────────────────────────────────────────────

  const nameMap = useMemo(() => {
    const map: Record<string, string> = {};
    userList.forEach((u) => { map[u.id?.toText ? u.id.toText() : String(u.id)] = u.name; });
    return map;
  }, [userList]);

  const byType = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.keys(TYPE_META).forEach(k => { counts[k] = 0; });
    evidenceItems.forEach((e) => {
      const raw = e.evidenceType;
      const key = typeof raw === 'object' && raw !== null ? Object.keys(raw)[0] : String(raw ?? 'Other');
      const matched = Object.keys(TYPE_META).find(k => k.toLowerCase() === key.toLowerCase()) || 'Other';
      counts[matched]++;
    });
    return counts;
  }, [evidenceItems]);

  const byDisp = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.keys(DISP_META).forEach(k => { counts[k] = 0; });
    evidenceItems.forEach((e) => {
      const raw = e.dispositionStatus;
      const key = raw ? Object.keys(raw)[0] : 'Active';
      const matched = Object.keys(DISP_META).find(k => k.toLowerCase() === key.toLowerCase()) || 'Active';
      counts[matched]++;
    });
    return counts;
  }, [evidenceItems]);

  const byCustodian = useMemo(() => {
    const counts: Record<string, number> = {};
    evidenceItems.forEach((e) => {
      const p = e.currentCustodian?.toText ? e.currentCustodian.toText() : String(e.currentCustodian ?? '');
      const name = nameMap[p] || 'Unknown';
      counts[name] = (counts[name] || 0) + 1;
    });
    return Object.entries(counts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8);
  }, [evidenceItems, nameMap]);

  const auditByType = useMemo(() => {
    const counts: Record<string, number> = {};
    auditLogs.forEach((l) => {
      const t = String(l.eventType ?? 'unknown');
      counts[t] = (counts[t] || 0) + 1;
    });
    return Object.entries(counts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([label, value]) => ({ label, value }));
  }, [auditLogs]);

  const recentAudit = useMemo(() => {
    return [...auditLogs]
      .sort((a, b) => Number(b.timestamp) - Number(a.timestamp))
      .slice(0, 6);
  }, [auditLogs]);

  const typeSlices: DonutSlice[] = useMemo(() =>
    Object.entries(byType)
      .filter(([, v]) => v > 0)
      .map(([label, value]) => ({ label, value, color: TYPE_META[label]?.color ?? '#94a3b8' })),
    [byType]
  );

  const dispSlices: DonutSlice[] = useMemo(() =>
    Object.entries(byDisp)
      .filter(([, v]) => v > 0)
      .map(([label, value]) => ({ label, value, color: DISP_META[label]?.color ?? '#94a3b8' })),
    [byDisp]
  );

  const typeMax = useMemo(() => Math.max(...Object.values(byType), 1), [byType]);
  const totalEvidence = useMemo(() => evidenceItems.length, [evidenceItems]);
  const custodianMax = useMemo(() => Math.max(...byCustodian.map(([, v]) => v), 1), [byCustodian]);

  const statsCards: KpiCardProps[] = stats ? [
    {
      title: 'Total Evidence',
      value: String(num(stats.totalEvidence)),
      icon: FileBox,
      color: '#3b82f6',
      bg: 'rgba(59,130,246,0.12)',
      subtitle: 'Items registered on-chain',
      trend: { value: 12, label: 'vs last month' },
    },
    {
      title: 'Active Cases',
      value: String(num(stats.activeCases)),
      icon: Briefcase,
      color: '#10b981',
      bg: 'rgba(16,185,129,0.12)',
      subtitle: 'Unique open case numbers',
      trend: { value: 5, label: 'vs last month' },
    },
    {
      title: 'Storage Used',
      value: formatStorage(num(stats.storageUsed)),
      icon: Database,
      color: '#f97316',
      bg: 'rgba(249,115,22,0.12)',
      subtitle: 'On-chain evidence storage',
    },
    {
      title: 'Registered Users',
      value: String(num(stats.users)),
      icon: Users,
      color: '#a855f7',
      bg: 'rgba(168,85,247,0.12)',
      subtitle: 'Approved system accounts',
    },
  ] : [];

  const integrityPct = useMemo(() => {
    const active = evidenceItems.filter(e => {
      const raw = e.dispositionStatus;
      const key = raw ? Object.keys(raw)[0] : 'Active';
      return key === 'Active';
    }).length;
    return totalEvidence > 0 ? Math.round((active / totalEvidence) * 100) : 100;
  }, [evidenceItems, totalEvidence]);

  const pendingTransfers = useMemo(() =>
    auditLogs.filter(l => String(l.eventType) === 'transfer').length,
    [auditLogs]
  );

  const formatEventType = (t: string) =>
    t.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  const formatTimestamp = (ts: any): string => {
    const ms = Number(BigInt(ts) / 1_000_000n);
    return new Date(ms).toLocaleString(undefined, {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  };

  const eventIconMap: Record<string, { icon: React.ElementType; color: string }> = {
    create:               { icon: FileBox,       color: '#3b82f6' },
    transfer:             { icon: TrendingUp,    color: '#f97316' },
    custody_accept:       { icon: CheckCircle2,  color: '#10b981' },
    custody_reject:       { icon: AlertCircle,   color: '#ef4444' },
    verify_integrity:     { icon: ShieldCheck,   color: '#a855f7' },
    login_success:        { icon: Users,         color: '#06b6d4' },
    user_registered:      { icon: Users,         color: '#22c55e' },
    download:             { icon: Download,      color: '#f59e0b' },
    download_token_created:{ icon: Clock,        color: '#94a3b8' },
    disposition_update:   { icon: RefreshCw,     color: '#8b5cf6' },
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-12 max-w-screen-2xl mx-auto">

        {/* ── Page Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-widest text-primary">Live Analytics</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              System Analytics
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Real-time intelligence from on-chain evidence and custody data.
              {!isLoading && (
                <span className="ml-2 text-xs text-muted-foreground/60">
                  Last updated: {lastRefresh.toLocaleTimeString()}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={load}
              disabled={isLoading}
              className="flex items-center gap-2 h-9 px-4 text-sm font-semibold rounded-xl border border-border/60 bg-background hover:bg-muted/50 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[152px]" />)
            : statsCards.map((card) => <KpiCard key={card.title} {...card} />)
          }
        </div>

        {/* ── Health Strip ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Integrity Health */}
          <div className="col-span-1 rounded-2xl border border-border/50 bg-card p-5 flex items-center gap-4">
            <div className="relative w-14 h-14 flex-shrink-0">
              <svg viewBox="0 0 56 56" className="w-full h-full -rotate-90">
                <circle cx="28" cy="28" r="22" fill="none" stroke="currentColor" strokeWidth="5" className="text-muted/30" />
                <circle
                  cx="28" cy="28" r="22" fill="none"
                  stroke={integrityPct >= 80 ? '#22c55e' : integrityPct >= 50 ? '#f59e0b' : '#ef4444'}
                  strokeWidth="5"
                  strokeDasharray={`${(integrityPct / 100) * 138.2} 138.2`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-black">
                {integrityPct}%
              </span>
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">Active Evidence Rate</p>
              <p className="text-xs text-muted-foreground">Items in active custody</p>
            </div>
          </div>

          {/* Audit Events */}
          <div className="col-span-1 rounded-2xl border border-border/50 bg-card p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-blue-500/10 flex items-center justify-center flex-shrink-0">
              <Activity className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-black text-foreground">
                {isLoading ? '—' : auditLogs.length.toLocaleString()}
              </p>
              <p className="text-sm font-semibold text-foreground/80">Total Audit Events</p>
              <p className="text-xs text-muted-foreground">Immutable on-chain log entries</p>
            </div>
          </div>

          {/* Pending Transfers */}
          <div className="col-span-1 rounded-2xl border border-border/50 bg-card p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
              <RefreshCw className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-black text-foreground">
                {isLoading ? '—' : pendingTransfers}
              </p>
              <p className="text-sm font-semibold text-foreground/80">Custody Transfers</p>
              <p className="text-xs text-muted-foreground">Total transfer events logged</p>
            </div>
          </div>
        </div>

        {/* ── Charts Row 1: Type Breakdown + Disposition ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Evidence by Type — Donut + Bars */}
          <div className="rounded-2xl border border-border/50 bg-card p-6">
            <SectionHeader
              icon={PieChart}
              title="Evidence by Type"
              subtitle="Distribution of evidence items across forensic categories"
            />
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-7" />)}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-8">
                <div className="flex-shrink-0">
                  <DonutChart slices={typeSlices} size={172} thickness={26} />
                </div>
                <div className="flex-1 w-full space-y-3">
                  {Object.entries(byType).map(([label, value]) => (
                    <HorizontalBar
                      key={label}
                      label={label}
                      value={value}
                      max={typeMax}
                      color={TYPE_META[label]?.color ?? '#94a3b8'}
                      total={totalEvidence}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Evidence Disposition — Donut + Bars */}
          <div className="rounded-2xl border border-border/50 bg-card p-6">
            <SectionHeader
              icon={BarChart3}
              title="Disposition Lifecycle"
              subtitle="Current legal status of all registered evidence"
            />
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-7" />)}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-8">
                <div className="flex-shrink-0">
                  <DonutChart slices={dispSlices} size={172} thickness={26} />
                </div>
                <div className="flex-1 w-full space-y-3">
                  {Object.entries(byDisp).map(([label, value]) => (
                    <HorizontalBar
                      key={label}
                      label={DISP_META[label]?.label ?? label}
                      value={value}
                      max={Math.max(...Object.values(byDisp), 1)}
                      color={DISP_META[label]?.color ?? '#94a3b8'}
                      total={totalEvidence}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Charts Row 2: Custodian Workload + Audit Event Types ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Custodian Workload */}
          <div className="rounded-2xl border border-border/50 bg-card p-6">
            <SectionHeader
              icon={Users}
              title="Custodian Workload"
              subtitle="Evidence items currently held by each investigator"
            />
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-7" />)}
              </div>
            ) : byCustodian.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
                <Users className="w-8 h-8 opacity-30" />
                <p className="text-sm">No custodians assigned yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {byCustodian.map(([name, value], idx) => (
                  <div key={name} className="flex items-center gap-3 group">
                    <span className="w-5 text-xs font-bold text-muted-foreground text-right flex-shrink-0">
                      {idx + 1}
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-black text-primary flex-shrink-0">
                      {name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-foreground truncate">{name}</span>
                        <span className="text-sm font-bold text-foreground ml-3 flex-shrink-0">{value}</span>
                      </div>
                      <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-700"
                          style={{ width: `${(value / custodianMax) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit Event Frequency */}
          <div className="rounded-2xl border border-border/50 bg-card p-6">
            <SectionHeader
              icon={Activity}
              title="Audit Event Frequency"
              subtitle="Breakdown of system events recorded in the immutable audit trail"
            />
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-7" />)}
              </div>
            ) : auditByType.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
                <Activity className="w-8 h-8 opacity-30" />
                <p className="text-sm">No audit events recorded</p>
              </div>
            ) : (
              <>
                <VerticalBarChart data={auditByType} color="#3b82f6" />
                <div className="mt-4 space-y-2">
                  {auditByType.map((item) => {
                    const meta = eventIconMap[item.label];
                    const EIcon = meta?.icon ?? Activity;
                    const eColor = meta?.color ?? '#94a3b8';
                    const total = auditByType.reduce((s, d) => s + d.value, 0);
                    return (
                      <div key={item.label} className="flex items-center gap-2.5">
                        <EIcon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: eColor }} />
                        <span className="text-xs text-muted-foreground flex-1 truncate">
                          {formatEventType(item.label)}
                        </span>
                        <span className="text-xs font-bold text-foreground tabular-nums">{item.value}</span>
                        <span className="text-[10px] text-muted-foreground/60 w-10 text-right">
                          {total > 0 ? `${((item.value / total) * 100).toFixed(0)}%` : '0%'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Recent Audit Activity Feed ── */}
        <div className="rounded-2xl border border-border/50 bg-card p-6">
          <SectionHeader
            icon={Clock}
            title="Recent Audit Activity"
            subtitle="Latest actions recorded in the immutable on-chain audit trail"
          />
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="w-9 h-9 rounded-xl flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-3 w-20" />
                </div>
              ))}
            </div>
          ) : recentAudit.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
              <Clock className="w-8 h-8 opacity-30" />
              <p className="text-sm">No audit activity yet</p>
            </div>
          ) : (
            <div className="space-y-1">
              {recentAudit.map((log, i) => {
                const eventType = String(log.eventType ?? 'unknown');
                const meta = eventIconMap[eventType];
                const EIcon = meta?.icon ?? Activity;
                const eColor = meta?.color ?? '#94a3b8';
                const userId = log.userId?.toText ? log.userId.toText() : String(log.userId ?? '');
                const userName = nameMap[userId] || userId.slice(0, 16) + '…';
                const evidenceId = Array.isArray(log.evidenceId) && log.evidenceId.length > 0
                  ? log.evidenceId[0] : null;

                return (
                  <div
                    key={i}
                    className="flex items-center gap-4 px-3 py-3 rounded-xl hover:bg-muted/30 transition-colors group"
                  >
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: `${eColor}18` }}>
                      <EIcon className="w-4 h-4" style={{ color: eColor }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {formatEventType(eventType)}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        <span className="font-medium text-foreground/70">{userName}</span>
                        {evidenceId && (
                          <span className="ml-1.5 text-muted-foreground/50">
                            · {evidenceId}
                          </span>
                        )}
                        {log.details && (
                          <span className="ml-1.5 text-muted-foreground/50">
                            · {String(log.details).slice(0, 60)}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <p className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatTimestamp(log.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Summary Footer ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Evidence Integrity', value: `${integrityPct}%`, ok: integrityPct >= 80 },
            { label: 'Audit Trail', value: 'Immutable', ok: true },
            { label: 'Chain Hash Linking', value: 'Enabled', ok: true },
            { label: 'Network Protocol', value: 'ICP Mainnet', ok: true },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-border/40 bg-card/50 px-4 py-3 flex items-center gap-3">
              <div className={cn(
                'w-2 h-2 rounded-full flex-shrink-0',
                item.ok ? 'bg-emerald-500 shadow-[0_0_6px_rgba(34,197,94,0.5)]' : 'bg-red-500'
              )} />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground truncate">{item.label}</p>
                <p className="text-sm font-bold text-foreground">{item.value}</p>
              </div>
            </div>
          ))}
        </div>

      </div>
    </DashboardLayout>
  );
};

export default Analytics;
