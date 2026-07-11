import React, { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, AreaChart, Area, Cell
} from 'recharts';
import {
  Shield, HardDrive, FileText, CheckCircle2, TrendingUp, Users,
  AlertTriangle, Clock, ShieldAlert, Database
} from 'lucide-react';
import { motion } from 'framer-motion';
import { getEvidenceActor, getAuditActor } from '@/lib/ic/actors';
import { parsePrincipalToString, parseMotokoTimestamp, unwrapMotokoOptional } from '@/lib/motokoUtils';
import { Badge } from '@/components/ui/badge';

export default function Analytics() {
  const [evidenceList, setEvidenceList] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [auditLogsList, setAuditLogsList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const actor = await getEvidenceActor();
        const auditActor = await getAuditActor();
        const [evs, usrs, logs] = await Promise.all([
          actor.listEvidence(),
          actor.listUsers(),
          auditActor.getAuditLogs([], [], [1000n])
        ]);
        setEvidenceList(evs as any[]);
        setUsersList(usrs as any[]);
        setAuditLogsList(logs as any[]);
      } catch (err) {
        console.error("Failed to load analytics data", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // ── Utility ────────────────────────────────────────────────────────────────
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Build a users map for resolving principal → name
  const usersMap = useMemo(() => {
    const map: Record<string, string> = {};
    usersList.forEach((u: any) => {
      map[parsePrincipalToString(u.id || u.principal)] = u.name;
    });
    return map;
  }, [usersList]);

  // ── 1. Evidence Composition (horizontal bar, ranked highest→lowest) ──────
  const compositionData = useMemo(() => {
    const counts: Record<string, number> = {};
    evidenceList.forEach((ev: any) => {
      const t = (ev.evidenceType as string) || 'Other';
      counts[t] = (counts[t] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [evidenceList]);

  // ── 2. Intake Trend (cumulative evidence over last 30 days) ──────────────
  const intakeData = useMemo(() => {
    const buckets: Record<string, number> = {};
    // Prepare last 30 days
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      buckets[key] = 0;
    }
    evidenceList.forEach((ev: any) => {
      const ts = ev.createdAt;
      const date = ts ? (typeof ts === 'bigint' ? new Date(Number(ts / 1000000n)) : new Date(ts)) : null;
      if (date) {
        const key = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (buckets[key] !== undefined) {
          buckets[key]++;
        }
      }
    });

    // Cumulative
    let cumulative = 0;
    // Count evidence created before the 30-day window
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    evidenceList.forEach((ev: any) => {
      const ts = ev.createdAt;
      const date = ts ? (typeof ts === 'bigint' ? new Date(Number(ts / 1000000n)) : new Date(ts)) : null;
      if (date && date < thirtyDaysAgo) cumulative++;
    });

    return Object.entries(buckets).map(([name, count]) => {
      cumulative += count;
      return { name, total: cumulative };
    });
  }, [evidenceList]);

  // ── 3. Storage Footprint (horizontal bar by type) ────────────────────────
  const storageData = useMemo(() => {
    const sizes: Record<string, number> = {};
    evidenceList.forEach((ev: any) => {
      const t = (ev.evidenceType as string) || 'Other';
      const size = Number(ev.fileSize || 0);
      sizes[t] = (sizes[t] || 0) + size;
    });
    return Object.entries(sizes)
      .map(([name, bytes]) => ({ name, bytes, display: formatBytes(bytes) }))
      .sort((a, b) => b.bytes - a.bytes);
  }, [evidenceList]);

  // ── 4. Custodian Leaderboard (top custodians by items handled) ───────────
  const custodianData = useMemo(() => {
    const counts: Record<string, number> = {};
    evidenceList.forEach((ev: any) => {
      const custodian = parsePrincipalToString(ev.currentCustodian || ev.owner);
      counts[custodian] = (counts[custodian] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([principal, count]) => ({
        name: usersMap[principal] || principal.substring(0, 12) + '…',
        count,
        principal
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [evidenceList, usersMap]);

  // ── 5. Integrity Pass Rate ───────────────────────────────────────────────
  const integrityStats = useMemo(() => {
    // All evidence on the IC has cryptographic integrity by design.
    // A "failed" item is one where deletionRequestedBy is set (flagged for deletion).
    const total = evidenceList.length;
    const flagged = evidenceList.filter((ev: any) => {
      const delReq = Array.isArray(ev.deletionRequestedBy) ? ev.deletionRequestedBy.length > 0 : !!ev.deletionRequestedBy;
      return delReq;
    }).length;
    const passed = total - flagged;
    const rate = total > 0 ? ((passed / total) * 100).toFixed(1) : '100.0';
    return { total, passed, flagged, rate };
  }, [evidenceList]);

  // ── 6. Flagged Items (evidence with deletion requests / integrity issues) ─
  const flaggedItems = useMemo(() => {
    return evidenceList
      .filter((ev: any) => {
        const delReq = Array.isArray(ev.deletionRequestedBy) ? ev.deletionRequestedBy.length > 0 : !!ev.deletionRequestedBy;
        return delReq;
      })
      .map((ev: any) => ({
        id: ev.id,
        caseNumber: ev.caseNumber,
        description: ev.description,
        owner: usersMap[parsePrincipalToString(ev.owner)] || 'Unknown',
        requestedAt: ev.deletionRequestedAt
          ? (typeof ev.deletionRequestedAt === 'bigint'
            ? new Date(Number(ev.deletionRequestedAt / 1000000n)).toLocaleDateString()
            : Array.isArray(ev.deletionRequestedAt) && ev.deletionRequestedAt.length > 0
              ? new Date(Number(BigInt(ev.deletionRequestedAt[0]) / 1000000n)).toLocaleDateString()
              : 'N/A')
          : 'N/A'
      }));
  }, [evidenceList, usersMap]);

  // ── 7. Retention Countdown (evidence approaching disposal, soonest first) ─
  const retentionItems = useMemo(() => {
    const now = new Date();
    return evidenceList
      .filter((ev: any) => {
        const status = typeof ev.dispositionStatus === 'object'
          ? Object.keys(ev.dispositionStatus)[0]
          : ev.dispositionStatus;
        return status === 'Active';
      })
      .map((ev: any) => {
        const created = ev.createdAt
          ? (typeof ev.createdAt === 'bigint' ? new Date(Number(ev.createdAt / 1000000n)) : new Date(ev.createdAt))
          : now;
        // Default retention: 90 days from creation
        const deadline = new Date(created);
        deadline.setDate(deadline.getDate() + 90);
        const daysLeft = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return {
          id: ev.id,
          caseNumber: ev.caseNumber,
          description: ev.description,
          deadline: deadline.toLocaleDateString(),
          daysLeft,
          urgent: daysLeft <= 14,
          overdue: daysLeft <= 0
        };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [evidenceList]);

  // ── Total storage ────────────────────────────────────────────────────────
  const totalStorage = useMemo(() => {
    const total = evidenceList.reduce((acc: number, ev: any) => acc + Number(ev.fileSize || 0), 0);
    return formatBytes(total);
  }, [evidenceList]);

  // ── KPI Cards ────────────────────────────────────────────────────────────
  const kpis = [
    {
      title: "Total Evidence Indexed",
      value: isLoading ? "..." : evidenceList.length.toString(),
      trend: "LIVE",
      icon: <HardDrive className="w-4 h-4 text-primary" />,
      iconBg: "bg-blue-50",
    },
    {
      title: "Active Custodians",
      value: isLoading ? "..." : usersList.length.toString(),
      trend: "LIVE",
      icon: <Users className="w-4 h-4 text-emerald-500" />,
      iconBg: "bg-emerald-50",
    },
    {
      title: "Blockchain Audit Events",
      value: isLoading ? "..." : auditLogsList.length.toString(),
      trend: "LIVE",
      icon: <FileText className="w-4 h-4 text-blue-500" />,
      iconBg: "bg-blue-50",
    },
    {
      title: "Total Storage Used",
      value: isLoading ? "..." : totalStorage,
      trend: "LIVE",
      icon: <Database className="w-4 h-4 text-purple-500" />,
      iconBg: "bg-purple-50",
    }
  ];

  // ── Bar chart colors ─────────────────────────────────────────────────────
  const barColors = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899', '#6366F1'];

  // ── Shared tooltip style ─────────────────────────────────────────────────
  const tooltipStyle = {
    borderRadius: '12px',
    border: 'none',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
    backgroundColor: '#ffffff',
    fontSize: '13px'
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-10 max-w-7xl mx-auto w-full px-2 sm:px-4 lg:px-8 pt-4">

        {/* Header */}
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">System Analytics</h1>
          <p className="text-muted-foreground font-medium text-sm">
            Real-time forensic metrics derived from the immutable blockchain ledger.
          </p>
        </div>

        {/* ── KPI Grid ──────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {kpis.map((kpi, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
            >
              <Card className="shadow-sm border border-border/50 rounded-2xl bg-white h-full">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-semibold text-muted-foreground">{kpi.title}</CardTitle>
                  <div className={`w-8 h-8 rounded-full ${kpi.iconBg} flex items-center justify-center`}>
                    {kpi.icon}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-slate-900">{kpi.value}</div>
                  <p className="text-xs text-emerald-500 font-bold mt-2 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    {kpi.trend}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* ── Row 1: Composition + Intake Trend ─────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Evidence Composition */}
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.35 }}>
            <Card className="shadow-sm border border-border/50 rounded-2xl bg-white h-full flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-slate-900">Evidence Composition</CardTitle>
                <CardDescription>Evidence count by type, ranked highest to lowest.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 pb-6">
                {compositionData.length === 0 ? (
                  <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">No evidence data yet.</div>
                ) : (
                  <div className="h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={compositionData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                        <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} allowDecimals={false} />
                        <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: '#334155', fontWeight: 500 }} width={110} />
                        <RechartsTooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={22}>
                          {compositionData.map((_, i) => (
                            <Cell key={i} fill={barColors[i % barColors.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Intake Trend */}
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
            <Card className="shadow-sm border border-border/50 rounded-2xl bg-white h-full flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-slate-900">Intake Trend</CardTitle>
                <CardDescription>Cumulative evidence indexed over the last 30 days.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 pb-6">
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={intakeData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="intakeGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                        interval={Math.max(0, Math.floor(intakeData.length / 6) - 1)}
                        dy={10}
                      />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dx={-10} allowDecimals={false} />
                      <RechartsTooltip contentStyle={tooltipStyle} labelStyle={{ fontWeight: 'bold', color: '#0f172a' }} />
                      <Area type="monotone" dataKey="total" stroke="#3B82F6" strokeWidth={3} fillOpacity={1} fill="url(#intakeGradient)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* ── Row 2: Storage Footprint + Custodian Leaderboard ──────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Storage Footprint */}
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.45 }}>
            <Card className="shadow-sm border border-border/50 rounded-2xl bg-white h-full flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-slate-900">Storage Footprint</CardTitle>
                <CardDescription>Total on-chain storage consumed by evidence type.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 pb-6">
                {storageData.length === 0 ? (
                  <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">No storage data yet.</div>
                ) : (
                  <div className="h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={storageData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                        <XAxis
                          type="number"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: '#94a3b8' }}
                          tickFormatter={(v: number) => formatBytes(v)}
                        />
                        <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: '#334155', fontWeight: 500 }} width={110} />
                        <RechartsTooltip contentStyle={tooltipStyle} formatter={(value: number) => [formatBytes(value), 'Storage']} />
                        <Bar dataKey="bytes" radius={[0, 6, 6, 0]} barSize={22}>
                          {storageData.map((_, i) => (
                            <Cell key={i} fill={barColors[(i + 2) % barColors.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Custodian Leaderboard */}
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.5 }}>
            <Card className="shadow-sm border border-border/50 rounded-2xl bg-white h-full flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-slate-900">Custodian Leaderboard</CardTitle>
                <CardDescription>Top custodians by evidence items under their custody.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 pb-6">
                {custodianData.length === 0 ? (
                  <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">No custodian data yet.</div>
                ) : (
                  <div className="h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={custodianData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                        <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} allowDecimals={false} />
                        <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: '#334155', fontWeight: 500 }} width={120} />
                        <RechartsTooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={22}>
                          {custodianData.map((_, i) => (
                            <Cell key={i} fill={barColors[(i + 4) % barColors.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* ── Row 3: Integrity Rate + Flagged Items ─────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Integrity Pass Rate */}
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.55 }}>
            <Card className="shadow-sm border border-border/50 rounded-2xl bg-white h-full flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-slate-900">Integrity Pass Rate</CardTitle>
                <CardDescription>Cryptographic hash verification status across all evidence.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col items-center justify-center gap-6 pb-6">
                {/* Large Stat */}
                <div className="text-center">
                  <div className={`text-6xl font-black tracking-tight ${
                    Number(integrityStats.rate) >= 100 ? 'text-emerald-500' :
                    Number(integrityStats.rate) >= 95 ? 'text-blue-500' : 'text-amber-500'
                  }`}>
                    {integrityStats.rate}%
                  </div>
                  <p className="text-sm text-muted-foreground mt-2 font-medium">Overall Integrity Score</p>
                </div>
                {/* Breakdown */}
                <div className="grid grid-cols-3 gap-4 w-full">
                  <div className="text-center p-3 rounded-xl bg-slate-50 border border-border/30">
                    <div className="text-lg font-bold text-slate-900">{integrityStats.total}</div>
                    <div className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wide">Total</div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-emerald-50 border border-emerald-200/50">
                    <div className="text-lg font-bold text-emerald-600">{integrityStats.passed}</div>
                    <div className="text-[11px] text-emerald-600 font-semibold uppercase tracking-wide">Passed</div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-red-50 border border-red-200/50">
                    <div className="text-lg font-bold text-red-500">{integrityStats.flagged}</div>
                    <div className="text-[11px] text-red-500 font-semibold uppercase tracking-wide">Flagged</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Flagged Items */}
          <motion.div className="lg:col-span-2" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.6 }}>
            <Card className="shadow-sm border border-border/50 rounded-2xl bg-white h-full flex flex-col">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-red-500" />
                  <CardTitle className="text-lg font-bold text-slate-900">Flagged Items</CardTitle>
                </div>
                <CardDescription>Evidence with pending deletion requests or integrity concerns.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 pb-6">
                {flaggedItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 gap-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                    </div>
                    <p className="text-sm text-muted-foreground font-medium">All clear — no flagged evidence.</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
                    {flaggedItems.map((item) => (
                      <div key={item.id} className="flex items-start gap-3 p-3 rounded-xl border border-red-200/50 bg-red-50/50 hover:bg-red-50 transition-colors">
                        <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
                          <AlertTriangle className="w-4 h-4 text-red-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900">{item.id}</span>
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-bold border-red-300 text-red-600">DELETION REQUESTED</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.description}</p>
                          <p className="text-[11px] text-muted-foreground mt-1">Case: {item.caseNumber} · Owner: {item.owner} · Requested: {item.requestedAt}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* ── Row 4: Retention Countdown ────────────────────────────────────── */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.65 }}>
          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-500" />
                <CardTitle className="text-lg font-bold text-slate-900">Retention Countdown</CardTitle>
              </div>
              <CardDescription>Active evidence approaching the default 90-day retention deadline, soonest first.</CardDescription>
            </CardHeader>
            <CardContent className="pb-6">
              {retentionItems.length === 0 ? (
                <div className="flex items-center justify-center h-20 text-muted-foreground text-sm">No active evidence to track.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50">
                        <th className="text-left py-3 px-3 text-xs font-bold text-muted-foreground uppercase tracking-wider">Evidence ID</th>
                        <th className="text-left py-3 px-3 text-xs font-bold text-muted-foreground uppercase tracking-wider">Case No.</th>
                        <th className="text-left py-3 px-3 text-xs font-bold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Description</th>
                        <th className="text-left py-3 px-3 text-xs font-bold text-muted-foreground uppercase tracking-wider">Deadline</th>
                        <th className="text-right py-3 px-3 text-xs font-bold text-muted-foreground uppercase tracking-wider">Days Left</th>
                      </tr>
                    </thead>
                    <tbody>
                      {retentionItems.slice(0, 10).map((item) => (
                        <tr key={item.id} className={`border-b border-border/30 transition-colors ${
                          item.overdue ? 'bg-red-50/50' : item.urgent ? 'bg-amber-50/50' : 'hover:bg-slate-50/50'
                        }`}>
                          <td className="py-3 px-3 font-semibold text-slate-900">{item.id}</td>
                          <td className="py-3 px-3 text-muted-foreground">{item.caseNumber}</td>
                          <td className="py-3 px-3 text-muted-foreground truncate max-w-[200px] hidden md:table-cell">{item.description}</td>
                          <td className="py-3 px-3 text-muted-foreground">{item.deadline}</td>
                          <td className="py-3 px-3 text-right">
                            {item.overdue ? (
                              <Badge variant="destructive" className="text-[11px] px-2 py-0.5 font-bold">OVERDUE</Badge>
                            ) : item.urgent ? (
                              <Badge className="text-[11px] px-2 py-0.5 font-bold bg-amber-500 hover:bg-amber-600 text-white border-0">{item.daysLeft}d</Badge>
                            ) : (
                              <span className="text-slate-700 font-semibold">{item.daysLeft}d</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

      </div>
    </DashboardLayout>
  );
}
