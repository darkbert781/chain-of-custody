import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getEvidenceActor, getAuditActor } from '@/lib/ic/actors';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, ShieldCheck, FileKey, AlertTriangle } from 'lucide-react';
import { Canvas } from '@react-three/fiber';
import { Sphere, OrbitControls, Stars } from '@react-three/drei';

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
      <div className="relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-slate-950">
        
        {/* 3D Background */}
        <div className="absolute inset-0 z-0">
          <Canvas camera={{ position: [0, 0, 6] }}>
            <ambientLight intensity={0.2} />
            <directionalLight position={[10, 10, 5]} intensity={2} color="#3b82f6" />
            <directionalLight position={[-10, -10, -5]} intensity={1} color="#8b5cf6" />
            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
            <Sphere args={[2.5, 64, 64]} visible position={[0, 0, 0]}>
              <meshStandardMaterial 
                color="#0ea5e9" 
                wireframe 
                transparent 
                opacity={0.15} 
                emissive="#0284c7"
                emissiveIntensity={0.5}
              />
            </Sphere>
            {/* Inner solid core */}
            <Sphere args={[2.45, 32, 32]} visible position={[0, 0, 0]}>
              <meshStandardMaterial 
                color="#0f172a" 
                transparent 
                opacity={0.9} 
                roughness={0.8}
              />
            </Sphere>
            <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.8} />
          </Canvas>
          {/* Subtle gradient overlay to blend 3D with the UI */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-950/50 to-slate-950 pointer-events-none" />
        </div>

        {/* Foreground Glassmorphic Content */}
        <div className="relative z-10 space-y-8 pb-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-8">
          
          <div className="flex flex-col gap-2 mb-10">
            <h1 className="text-4xl font-extrabold text-white tracking-tight drop-shadow-md">
              Global Threat Analytics
            </h1>
            <p className="text-slate-300 font-medium text-base max-w-2xl">
              Real-time monitoring of decentralized chain of custody operations, cryptographic transfers, and system integrity alerts.
            </p>
          </div>

          {/* Top KPI row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="shadow-2xl border border-white/10 rounded-2xl bg-white/5 backdrop-blur-xl hover:bg-white/10 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-slate-300">Immutable Events</CardTitle>
                <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                  <Activity className="w-4 h-4 text-blue-400" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-black text-white tracking-tight">{loading ? '...' : kpi.totalEvents}</div>
                <p className="text-xs text-blue-300/80 mt-2 font-medium uppercase tracking-wider">Verified on-chain</p>
              </CardContent>
            </Card>

            <Card className="shadow-2xl border border-white/10 rounded-2xl bg-white/5 backdrop-blur-xl hover:bg-white/10 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-slate-300">Active Operators</CardTitle>
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-black text-white tracking-tight">{loading ? '...' : kpi.activeUsers}</div>
                <p className="text-xs text-emerald-300/80 mt-2 font-medium uppercase tracking-wider">Authorized Access</p>
              </CardContent>
            </Card>

            <Card className="shadow-2xl border border-white/10 rounded-2xl bg-white/5 backdrop-blur-xl hover:bg-white/10 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-slate-300">Secure Transfers</CardTitle>
                <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center border border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.3)]">
                  <FileKey className="w-4 h-4 text-amber-400" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-black text-white tracking-tight">{loading ? '...' : kpi.secureTransfers}</div>
                <p className="text-xs text-amber-300/80 mt-2 font-medium uppercase tracking-wider">Zero-Trust Logs</p>
              </CardContent>
            </Card>

            <Card className="shadow-2xl border border-white/10 rounded-2xl bg-white/5 backdrop-blur-xl hover:bg-white/10 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-slate-300">Security Alerts</CardTitle>
                <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center border border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.3)]">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-black text-white tracking-tight">{loading ? '...' : kpi.alerts}</div>
                <p className="text-xs text-red-300/80 mt-2 font-medium uppercase tracking-wider">Action Required</p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4">
            
            {/* Audit Trends Bar Chart */}
            <Card className="lg:col-span-2 shadow-2xl border border-white/10 rounded-2xl bg-white/5 backdrop-blur-xl flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white">Event Composition Topology</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 pb-8">
                <div className="h-[350px] w-full">
                  {loading ? (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">Synchronizing nodes...</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={auditTrendData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                        <defs>
                          <linearGradient id="colorUploads" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#10B981" />
                            <stop offset="100%" stopColor="#34D399" />
                          </linearGradient>
                          <linearGradient id="colorTransfers" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#3B82F6" />
                            <stop offset="100%" stopColor="#60A5FA" />
                          </linearGradient>
                          <linearGradient id="colorAccess" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#F59E0B" />
                            <stop offset="100%" stopColor="#FBBF24" />
                          </linearGradient>
                          <linearGradient id="colorAdmin" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#8B5CF6" />
                            <stop offset="100%" stopColor="#A78BFA" />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.5} />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#cbd5e1' }} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#cbd5e1' }} dx={-10} allowDecimals={false} />
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)' }}
                          labelStyle={{ fontWeight: 'bold', color: '#f8fafc' }}
                          cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                        />
                        <Legend wrapperStyle={{ paddingTop: '20px', fontSize: '12px', color: '#cbd5e1' }} />
                        <Bar dataKey="Uploads" stackId="a" fill="url(#colorUploads)" radius={[0, 0, 4, 4]} />
                        <Bar dataKey="Transfers" stackId="a" fill="url(#colorTransfers)" />
                        <Bar dataKey="Access" stackId="a" fill="url(#colorAccess)" />
                        <Bar dataKey="Admin" stackId="a" fill="url(#colorAdmin)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Disposition Pie Chart */}
            <Card className="shadow-2xl border border-white/10 rounded-2xl bg-white/5 backdrop-blur-xl flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white">Payload Distribution</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 pb-8 flex flex-col items-center justify-center">
                <div className="h-[300px] w-full">
                  {loading ? (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">Synchronizing nodes...</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dispositionData}
                          cx="50%"
                          cy="50%"
                          innerRadius={70}
                          outerRadius={100}
                          paddingAngle={8}
                          dataKey="value"
                          stroke="none"
                        >
                          {dispositionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)' }}
                          itemStyle={{ color: '#f8fafc', fontWeight: 'bold' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px', color: '#cbd5e1' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
