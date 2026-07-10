import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getEvidenceActor, getAuditActor } from '@/lib/ic/actors';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, ShieldCheck, FileKey, AlertTriangle } from 'lucide-react';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

export default function Analytics() {
  const [loading, setLoading] = useState(true);
  const [kpi, setKpi] = useState({ totalEvents: 0, activeUsers: 0, secureTransfers: 0, alerts: 0 });
  const [dispositionData, setDispositionData] = useState<any[]>([]);
  const [auditTrendData, setAuditTrendData] = useState<any[]>([]);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const evidenceActor = await getEvidenceActor();
        const auditActor = await getAuditActor();
        
        const [sysStats, auditLogs, evidenceList] = await Promise.all([
          evidenceActor.getStatistics() as any,
          auditActor.getAuditLogs([], [], [200n]) as any,
          evidenceActor.listEvidence() as any
        ]);

        // 1. KPI Processing
        let transfers = 0;
        let alerts = 0;
        auditLogs.forEach((log: any) => {
          const ev = log.eventType.toLowerCase();
          if(ev.includes('transfer')) transfers++;
          if(ev.includes('reject') || ev.includes('fail') || ev.includes('error')) alerts++;
        });
        
        setKpi({
          totalEvents: auditLogs.length,
          activeUsers: Number(sysStats.totalUsers || sysStats.users || 0),
          secureTransfers: transfers,
          alerts
        });

        // 2. Disposition Data Processing
        const dispCounts: Record<string, number> = {};
        evidenceList.forEach((ev: any) => {
          const statusKey = Object.keys(ev.dispositionStatus || { Active: null })[0];
          dispCounts[statusKey] = (dispCounts[statusKey] || 0) + 1;
        });
        
        const dData = Object.entries(dispCounts).map(([name, value]) => ({ name, value }));
        setDispositionData(dData.length ? dData : [{ name: 'No Evidence', value: 1 }]);

        // 3. Audit Trend Data Processing
        const trendMap: Record<string, any> = {};
        auditLogs.forEach((log: any) => {
          const date = new Date(Number(log.timestamp) / 1000000);
          const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          if (!trendMap[dateStr]) trendMap[dateStr] = { name: dateStr, Uploads: 0, Transfers: 0, Admin: 0, Access: 0 };
          
          const ev = log.eventType.toLowerCase();
          if (ev.includes('upload') || ev.includes('create') || ev.includes('add')) trendMap[dateStr].Uploads += 1;
          else if (ev.includes('transfer')) trendMap[dateStr].Transfers += 1;
          else if (ev.includes('admin') || ev.includes('user') || ev.includes('role')) trendMap[dateStr].Admin += 1;
          else trendMap[dateStr].Access += 1;
        });
        
        // Sort keys chronologically
        const sortedDates = Object.keys(trendMap).sort((a,b) => new Date(a).getTime() - new Date(b).getTime());
        const tData = sortedDates.map(k => trendMap[k]).slice(-7); // take last 7 active days
        setAuditTrendData(tData.length ? tData : [{ name: 'Today', Uploads: 0, Transfers: 0, Admin: 0, Access: 0 }]);

        setLoading(false);
      } catch (err) {
        console.error("Analytics fetch failed", err);
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-10 max-w-7xl mx-auto w-full px-2 sm:px-4 lg:px-8 pt-4">
        
        <div className="flex flex-col gap-1 mb-8">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            System Analytics
          </h1>
          <p className="text-muted-foreground font-medium text-sm">
            Deep insights into chain of custody, dispositions, and overall system health.
          </p>
        </div>

        {/* Top KPI row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Total Events Logged</CardTitle>
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                <Activity className="w-4 h-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{loading ? '...' : kpi.totalEvents}</div>
              <p className="text-xs text-muted-foreground mt-2">Immutable records</p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Active Members</CardTitle>
              <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{loading ? '...' : kpi.activeUsers}</div>
              <p className="text-xs text-muted-foreground mt-2">Authorized personnel</p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Custody Transfers</CardTitle>
              <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center">
                <FileKey className="w-4 h-4 text-amber-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{loading ? '...' : kpi.secureTransfers}</div>
              <p className="text-xs text-muted-foreground mt-2">Cryptographically verified</p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Security Alerts</CardTitle>
              <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-red-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{loading ? '...' : kpi.alerts}</div>
              <p className="text-xs text-muted-foreground mt-2">Failed or rejected actions</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Audit Trends Bar Chart */}
          <Card className="lg:col-span-2 shadow-sm border border-border/50 rounded-2xl bg-white flex flex-col">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-slate-900">Audit Event Composition</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 pb-8">
              <div className="h-[300px] w-full">
                {loading ? (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">Loading chart...</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={auditTrendData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                      <defs>
                        <linearGradient id="colorUploads" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#059669" />
                          <stop offset="50%" stopColor="#34D399" />
                          <stop offset="100%" stopColor="#065F46" />
                        </linearGradient>
                        <linearGradient id="colorTransfers" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#2563EB" />
                          <stop offset="50%" stopColor="#60A5FA" />
                          <stop offset="100%" stopColor="#1E3A8A" />
                        </linearGradient>
                        <linearGradient id="colorAccess" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#D97706" />
                          <stop offset="50%" stopColor="#FBBF24" />
                          <stop offset="100%" stopColor="#92400E" />
                        </linearGradient>
                        <linearGradient id="colorAdmin" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#7C3AED" />
                          <stop offset="50%" stopColor="#A78BFA" />
                          <stop offset="100%" stopColor="#4C1D95" />
                        </linearGradient>
                        <filter id="barShadow" x="-20%" y="-20%" width="140%" height="140%">
                          <feDropShadow dx="2" dy="4" stdDeviation="3" floodOpacity="0.2" floodColor="#000" />
                        </filter>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dx={-10} allowDecimals={false} />
                      <RechartsTooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        labelStyle={{ fontWeight: 'bold', color: '#0f172A' }}
                        cursor={{ fill: '#f1f5f9' }}
                      />
                      <Legend wrapperStyle={{ paddingTop: '20px', fontSize: '12px' }} />
                      <Bar dataKey="Uploads" stackId="a" fill="url(#colorUploads)" filter="url(#barShadow)" radius={[0, 0, 4, 4]} />
                      <Bar dataKey="Transfers" stackId="a" fill="url(#colorTransfers)" filter="url(#barShadow)" />
                      <Bar dataKey="Access" stackId="a" fill="url(#colorAccess)" filter="url(#barShadow)" />
                      <Bar dataKey="Admin" stackId="a" fill="url(#colorAdmin)" filter="url(#barShadow)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Disposition Pie Chart */}
          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white flex flex-col">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-slate-900">Disposition Status</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 pb-8 flex flex-col items-center justify-center">
              <div className="h-[250px] w-full">
                {loading ? (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">Loading chart...</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <defs>
                        <filter id="pieShadow" x="-20%" y="-20%" width="140%" height="140%">
                          <feDropShadow dx="3" dy="8" stdDeviation="6" floodOpacity="0.4" floodColor="#000" />
                          <feComponentTransfer><feFuncA type="linear" slope="0.5"/></feComponentTransfer>
                        </filter>
                        {COLORS.map((color, index) => (
                          <radialGradient key={`grad-${index}`} id={`pieGrad-${index}`} cx="30%" cy="30%" r="70%">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.6} />
                            <stop offset="40%" stopColor={color} stopOpacity={1} />
                            <stop offset="100%" stopColor={color} stopOpacity={0.7} />
                          </radialGradient>
                        ))}
                      </defs>
                      <Pie
                        data={dispositionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={95}
                        paddingAngle={6}
                        dataKey="value"
                        stroke="none"
                        filter="url(#pieShadow)"
                      >
                        {dispositionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={`url(#pieGrad-${index % COLORS.length})`} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        itemStyle={{ color: '#0f172A', fontWeight: '500' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </DashboardLayout>
  );
}
