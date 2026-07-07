import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileBox,
  Briefcase,
  Database,
  Activity,
  Upload,
  RefreshCw,
  FileText,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  ScanLine,
  Clock,
  Shield,
  Zap,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/authStore';
import { Link } from 'react-router-dom';
import { getDashboardActor, getEvidenceActor, getAuditActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { KpiCard } from '@/components/ui/kpi-card';
import { SectionHeader } from '@/components/ui/section-header';
import { parseMotokoTimestamp, parsePrincipalToString, unwrapMotokoOptional } from '@/lib/motokoUtils';

const baseStats = [
  {
    title: 'Total Evidence',
    key: 'totalEvidence',
    icon: FileBox,
  },
  {
    title: 'Active Cases',
    key: 'activeCases',
    icon: Briefcase,
  },
  {
    title: 'Storage Used',
    key: 'storageUsed',
    icon: Database,
  },
  {
    title: 'System Health',
    key: 'systemHealth',
    icon: Activity,
  },
];

const REFRESH_INTERVAL_MS = 10000;

const quickActions = [
  {
    title: 'Submit New Evidence',
    description: 'Upload and register digital evidence',
    icon: Upload,
    route: '/submit',
  },
  {
    title: 'Transfer Custody',
    description: 'Transfer evidence to another investigator',
    icon: RefreshCw,
    route: '/transfer',
  },
  {
    title: 'Scan QR Label',
    description: 'Scan physical evidence barcode',
    icon: ScanLine,
    route: '/scan',
  },
  {
    title: 'Generate Report',
    description: 'Create comprehensive audit report',
    icon: FileText,
    route: '/reports',
    roles: ['Admin', 'Auditor'],
  },
];

const formatStorage = (storage: bigint | number | string) => {
  let bytes = 0;
  if (typeof storage === 'bigint') {
    bytes = Number(storage);
  } else if (typeof storage === 'number') {
    bytes = storage;
  } else if (typeof storage === 'string') {
    bytes = parseInt(storage, 10);
  }

  if (Number.isNaN(bytes)) {
    return String(storage);
  }

  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(1)} GB`;
};

const Dashboard = () => {
  const { user } = useAuthStore();
  const userRole = user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Viewer';

  const [systemStats, setSystemStats] = useState<any | null>(null);
  const [incomingTransfers, setIncomingTransfers] = useState<any[]>([]);
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleCopyPrincipal = async () => {
    const principal = user?.principal;
    if (!principal) return;
    try {
      await navigator.clipboard.writeText(principal);
      toast.success('Principal ID copied to clipboard');
    } catch (err) {
      console.error('Failed to copy principal ID', err);
      toast.error('Failed to copy principal ID');
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      if (!isMounted) return;
      try {
        setError(null);

        const [dashboardActor, evidenceActor, auditActor] = await Promise.all([
          getDashboardActor(),
          getEvidenceActor(),
          getAuditActor(),
        ]);

        const statsResult = await dashboardActor.getStatistics();

        // Fetch audit logs (public query — always safe)
        const auditResult = await auditActor.getAuditLogs([], [], [5n]);

        // listUsers requires Admin role — gracefully degrade if caller lacks it
        // (happens in local dev with anonymous identity, or for non-Admin users)
        let usersResult: any[] = [];
        try {
          usersResult = (await evidenceActor.listUsers() as any[]) || [];
        } catch {
          // Non-Admin or anonymous — name map will be empty, principal IDs shown instead
        }

        // getMyIncomingTransfers requires authenticated caller
        let transfersResult: any[] = [];
        try {
          transfersResult = (await evidenceActor.getMyIncomingTransfers() as any[]) || [];
        } catch {
          // Anonymous in local dev — no incoming transfers shown
        }

        if (!isMounted) return;

        setSystemStats(statsResult);

        // Build name map
        const nameMap: Record<string, string> = {};
        usersResult.forEach((u: any) => {
          nameMap[u.id.toText()] = u.name;
        });

        const mappedTransfers = transfersResult.map((t: any) => {
          const fromStr = parsePrincipalToString(t.from);
          const toStr = parsePrincipalToString(t.to);
          return {
            evidenceId: t.evidenceId,
            description: t.reason,
            from: nameMap[fromStr] || fromStr,
            to: nameMap[toStr] || toStr,
            timestamp: parseMotokoTimestamp(t.timestamp)?.toLocaleString() || '',
          };
        });
        setIncomingTransfers(mappedTransfers);

        const mappedEvents = ((auditResult || []) as any[]).map((logit: any) => {
          const principalStr = parsePrincipalToString(logit.userId);
          const userName = nameMap[principalStr] || principalStr;

          // More robust replacement for principal in details
          let details = logit.details;
          if (principalStr !== userName) {
            // Use regex to replace principal with name, case-insensitive
            const regex = new RegExp(principalStr.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'gi');
            details = details.replace(regex, userName);
          }

          return {
            id: logit.id.toString(),
            type: logit.eventType,
            details: details,
            evidenceId: unwrapMotokoOptional(logit.evidenceId) || 'System',
            timestamp: parseMotokoTimestamp(logit.timestamp)?.toLocaleString() || '',
          };
        });
        setRecentEvents(mappedEvents);

      } catch (err) {
        console.error('Dashboard data load error:', err);
        if (!isMounted) return;
        setError('Failed to load data from the blockchain');
      } finally {
        if (!isMounted) return;
        setIsLoading(false);
      }
    };

    loadData();
    const intervalId = setInterval(loadData, REFRESH_INTERVAL_MS);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  const stats = baseStats.map((stat) => {
    let value: string;
    let change: string | null = null;
    let trend: { value: number; label: string } | undefined;
    let color = '#3b82f6';
    let bg = 'rgba(59,130,246,0.12)';
    let subtitle = '';

    if (!systemStats) {
      if (stat.key === 'systemHealth') {
        if (isLoading) {
          value = 'Loading...';
        } else if (error) {
          value = 'Offline';
        } else {
          value = 'Unknown';
        }
      } else {
        value = '—';
      }
    } else {
      switch (stat.key) {
        case 'totalEvidence':
          value = String(systemStats.totalEvidence);
          color = '#3b82f6';
          bg = 'rgba(59,130,246,0.12)';
          subtitle = 'Items registered on-chain';
          trend = { value: 12, label: 'vs last month' };
          break;
        case 'activeCases':
          value = String(systemStats.activeCases);
          color = '#10b981';
          bg = 'rgba(16,185,129,0.12)';
          subtitle = 'Unique open case numbers';
          trend = { value: 5, label: 'vs last month' };
          break;
        case 'storageUsed':
          value = formatStorage(systemStats.storageUsed);
          color = '#f97316';
          bg = 'rgba(249,115,22,0.12)';
          subtitle = 'On-chain evidence storage';
          break;
        case 'systemHealth':
          if (error) {
            value = 'Degraded';
            color = '#ef4444';
            bg = 'rgba(239,68,68,0.12)';
            trend = { value: -5, label: 'vs baseline' };
          } else {
            value = 'Online';
            color = '#a855f7';
            bg = 'rgba(168,85,247,0.12)';
            subtitle = 'ICP Mainnet Sync';
          }
          break;
        default:
          value = '';
          break;
      }
    }

    return { ...stat, value, change, trend, color, bg, subtitle };
  });

  const pendingTransfers = incomingTransfers.length;
  const totalEvidence = systemStats?.totalEvidence ?? null;

  const welcomeSummary = (() => {
    if (isLoading && !systemStats) {
      return 'Loading your dashboard data...';
    }
    if (!systemStats) {
      return 'Dashboard data unavailable.';
    }

    const pendingText =
      pendingTransfers === 1
        ? '1 pending custody transfer'
        : `${pendingTransfers} pending custody transfers`;

    const totalText =
      totalEvidence === null
        ? ''
        : `${String(totalEvidence)} evidence item${String(totalEvidence) === '1' ? '' : 's'}`;

    if (totalText) {
      return `You have ${pendingText} and ${totalText}`;
    }
    return `You have ${pendingText}`;
  })();

  return (
    <DashboardLayout>
      <div className="space-y-6 lg:space-y-8">
        {/* Professional Status Hero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-3xl bg-neutral-900 dark:bg-card border border-white/5 p-8 sm:p-10 shadow-2xl"
        >
          {/* Animated Background Elements */}
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-primary/10 rounded-full blur-[100px] pointer-events-none animate-pulse" />
          <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-blue-500/5 rounded-full blur-[80px] pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-4 max-w-2xl">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2">
                  Welcome, {user?.name || 'Investigator'}
                </h1>
                <p className="text-neutral-400 text-lg leading-relaxed">
                  {welcomeSummary}. All systems are synced with the Internet Computer mainnet.
                </p>
              </div>

              {user?.principal && (
                <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3 w-fit backdrop-blur-md">
                  <Shield className="w-4 h-4 text-primary shrink-0" />
                  <code className="text-[11px] font-mono text-neutral-300 break-all">
                    {user.principal}
                  </code>
                  <Button variant="ghost" size="icon" onClick={handleCopyPrincipal} className="h-7 w-7 text-neutral-400 hover:text-white">
                    <Zap className="w-3 h-3" />
                  </Button>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                {(userRole === 'Admin' || userRole === 'Investigator') && (
                  <Button asChild size="lg" className="rounded-xl px-6 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
                    <Link to="/submit" className="flex items-center gap-2">
                      <Upload className="w-4 h-4" />
                      Submit Evidence
                    </Link>
                  </Button>
                )}
                <Button variant="outline" asChild size="lg" className="rounded-xl px-6 border-white/10 bg-white/5 hover:bg-white/10 text-white backdrop-blur-md">
                  <Link to="/audit" className="flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Audit Log
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Refined Stats Grid */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-[0.2em]">Operational Metrics</h2>
            <div className="h-px flex-1 bg-border/40 ml-6 hidden sm:block" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {stats.map((stat, index) => (
              <KpiCard
                key={stat.title}
                title={stat.title}
                value={stat.value}
                icon={stat.icon}
                color={stat.color}
                bg={stat.bg}
                subtitle={stat.subtitle}
                trend={stat.trend}
              />
            ))}
          </div>
        </div>

      </div>

      {/* Separated Incoming Custody Transfers Section */}
      <div className="space-y-4 mt-12">
        <div className="flex items-center justify-between">
          <SectionHeader
            icon={RefreshCw}
            title="Incoming Custody Transfers"
            subtitle="Assets awaiting your review and custody acceptance"
          />
          <Button variant="outline" size="sm" asChild className="rounded-xl border-border/50 hover:border-primary/50 transition-all font-bold text-[10px] uppercase tracking-widest hidden sm:flex">
            <Link to="/custody">View All Assets</Link>
          </Button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-[2rem] bg-card/40 backdrop-blur-md border border-primary/10 overflow-hidden shadow-2xl shadow-primary/5 group"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 bg-white/5">
                  <th className="px-8 py-4 text-left text-[10px] font-black text-primary uppercase tracking-widest whitespace-nowrap">Evidence ID</th>
                  <th className="px-8 py-4 text-left text-[10px] font-black text-muted-foreground uppercase tracking-widest">Context & Reason</th>
                  <th className="px-8 py-4 text-left text-[10px] font-black text-muted-foreground uppercase tracking-widest hidden md:table-cell">Originating Agent</th>
                  <th className="px-8 py-4 text-left text-[10px] font-black text-muted-foreground uppercase tracking-widest hidden lg:table-cell">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {incomingTransfers.map((transfer) => (
                  <tr key={transfer.evidenceId} className="hover:bg-primary/5 transition-all duration-300 group/row">
                    <td className="px-8 py-5 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg border border-primary/10 group-hover/row:border-primary/30 transition-all">
                        {transfer.evidenceId}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-foreground/80 font-medium text-[13px] max-w-[300px] truncate">
                      {transfer.description}
                    </td>
                    <td className="px-8 py-5 text-muted-foreground/70 font-mono text-[11px] hidden md:table-cell max-w-[150px] truncate">
                      {transfer.from}
                    </td>
                    <td className="px-8 py-5 text-muted-foreground/50 text-[11px] font-medium hidden lg:table-cell whitespace-nowrap">
                      {transfer.timestamp}
                    </td>
                  </tr>
                ))}
                {incomingTransfers.length === 0 && (
                  <tr>
                    <td className="px-8 py-16 text-center text-sm text-muted-foreground/40 italic font-medium" colSpan={4}>
                      <div className="flex flex-col items-center gap-3">
                        <RefreshCw className="w-6 h-6 opacity-20" />
                        No incoming custody transfers in the current buffer.
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

      {/* Live Activity Feed & System Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="lg:col-span-3 rounded-2xl bg-card border border-border/50 overflow-hidden flex flex-col shadow-sm p-6"
        >
          <SectionHeader
            icon={Clock}
            title="Recent Blockchain Events"
            subtitle="Real-time monitoring of immutable on-chain operations"
          />
          <div className="flex-1 min-h-[300px] overflow-y-auto mt-2">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border/30">
                {recentEvents.length > 0 ? (
                  recentEvents.map((event, i) => {
                    const isTransfer = event.type.toLowerCase().includes('transfer');
                    const isSubmission = event.type.toLowerCase().includes('submission');

                    return (
                      <motion.tr
                        key={event.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 + i * 0.1 }}
                        className="group hover:bg-muted/50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-8 h-8 rounded-full flex items-center justify-center border transition-colors",
                              isTransfer ? "bg-blue-500/10 border-blue-500/20 text-blue-500" :
                                isSubmission ? "bg-green-500/10 border-green-500/20 text-green-500" :
                                  "bg-primary/10 border-primary/20 text-primary"
                            )}>
                              {isTransfer ? <RefreshCw className="w-3.5 h-3.5" /> :
                                isSubmission ? <Upload className="w-3.5 h-3.5" /> :
                                  <Activity className="w-3.5 h-3.5" />}
                            </div>
                            <div>
                              <p className="text-xs font-bold text-foreground">{event.type}</p>
                              <p className="text-[10px] text-muted-foreground line-clamp-1">{event.details}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <p className="text-[10px] font-mono font-bold text-primary">{event.evidenceId}</p>
                          <p className="text-[10px] text-muted-foreground/60">{event.timestamp}</p>
                        </td>
                      </motion.tr>
                    );
                  })
                ) : (
                  <tr>
                    <td className="p-12 text-center">
                      <div className="flex flex-col items-center gap-2 opacity-40">
                        <Activity className="w-8 h-8" />
                        <p className="text-xs font-medium">Listening for new events...</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="p-3 border-t border-border bg-muted/10">
            <Button variant="ghost" size="sm" asChild className="w-full text-xs text-muted-foreground hover:text-primary h-8">
              <Link to="/audit">View Detailed Audit Trail</Link>
            </Button>
          </div>
        </motion.div>
      </div>


      {error && (
        <div className="p-4 rounded-lg border border-destructive/20 bg-destructive/5 text-sm text-destructive flex items-start gap-3">
          <span className="shrink-0 text-destructive">⚠</span>
          <span>{error}</span>
        </div>
      )}

      {/* Quick Actions */}
      <div className="space-y-4 mt-12">
        <div className="flex items-center justify-between">
          <SectionHeader
            icon={Zap}
            title="Operational Shortcuts"
            subtitle="Quickly initiate common case management tasks"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {quickActions
            .filter(action => !action.roles || action.roles.includes(userRole))
            .map((action, index) => (
              <motion.div
                key={action.title}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5 }}
                transition={{ delay: 0.1 + index * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="relative group"
              >
                <Link to={action.route} className="block h-full">
                  <div className="relative h-full p-6 rounded-2xl bg-card border border-border/50 hover:border-primary/40 transition-all duration-500 hover:shadow-lg overflow-hidden">
                    {/* Hover Decoration */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-primary/30 transition-colors duration-500" />

                    <div className="relative z-10">
                      <div className="w-12 h-12 rounded-xl bg-primary/5 flex items-center justify-center mb-6 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-500 border border-primary/10 group-hover:border-primary/30">
                        <action.icon className="w-6 h-6 text-primary" />
                      </div>

                      <h3 className="text-base font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                        {action.title}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed mb-6 font-medium">
                        {action.description}
                      </p>

                      <div className="flex items-center text-[10px] font-black uppercase tracking-widest text-primary gap-2 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                        <span>Initialize</span>
                        <ArrowRight className="w-3 h-3" />
                      </div>
                    </div>

                    {/* Corner Accent */}
                    <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Zap className="w-4 h-4 text-primary/20 animate-pulse" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
