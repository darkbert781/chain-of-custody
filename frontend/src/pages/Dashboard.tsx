import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getEvidenceActor, getAuditActor } from '@/lib/ic/actors';
import { useAuthStore } from '@/stores/authStore';
import { Users, FileBox, FolderOpen, TrendingUp, HelpCircle, HardDrive, Camera, Eye, Sparkles } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { getAllCrimeScenePhotos, StoredCrimeScenePhoto } from '@/lib/photoStorage';
import { ImageLightboxModal } from '@/components/evidence/ImageLightboxModal';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    users: 0,
    evidence: 0,
    projects: 128,
    conversion: 7.6,
    storage: "0 B"
  });

  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [systemActivity, setSystemActivity] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);

  // Crime Scene Photos Lightbox State
  const [crimeScenePhotos, setCrimeScenePhotos] = useState<StoredCrimeScenePhoto[]>([]);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  // Utility to format bytes
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  useEffect(() => {
    // Load local crime scene photos
    setCrimeScenePhotos(getAllCrimeScenePhotos());

    const fetchDashboardData = async () => {
      try {
        const evidenceActor = await getEvidenceActor();
        const auditActor = await getAuditActor();
        
        const [sysStats, auditLogs, evidenceList] = await Promise.all([
          evidenceActor.getStatistics() as any,
          auditActor.getAuditLogs([], [], [100n]) as any,
          evidenceActor.listEvidence() as any
        ]);

        // 1. Set KPI Stats
        setStats(prev => ({
          ...prev,
          evidence: Number(sysStats.totalEvidence || 0),
          users: Number(sysStats.totalUsers || sysStats.users || 0),
          projects: Number(sysStats.activeCases) || 0,
          storage: formatBytes(Number(sysStats.storageUsed || 0))
        }));

        // 2. Map Recent Activity
        // Note: logs are returned in order of creation (oldest to newest usually).
        // Let's reverse them so the newest is first.
        const sortedLogs = [...auditLogs].reverse();
        
        const mappedActivity = sortedLogs.slice(0, 5).map((log: any) => {
          let icon = FileBox;
          let color = 'text-primary';
          const eventType = log.eventType.toLowerCase();
          
          if (eventType.includes('user') || eventType.includes('login')) {
            icon = Users;
          } else if (eventType.includes('transfer') || eventType.includes('access')) {
            icon = TrendingUp;
            color = 'text-blue-500';
          } else if (eventType.includes('upload') || eventType.includes('create')) {
            color = 'text-emerald-500';
          }
          
          const date = new Date(Number(log.timestamp) / 1000000);
          const diffMs = Date.now() - date.getTime();
          const diffMins = Math.max(0, Math.floor(diffMs / 60000));
          let timeStr = diffMins < 60 ? `${diffMins} minutes ago` : `${Math.floor(diffMins/60)} hours ago`;
          if (diffMins < 1) timeStr = 'Just now';
          if (diffMins > 1440) timeStr = `${Math.floor(diffMins/1440)} days ago`;

          return {
            id: log.id.toString(),
            title: log.details,
            time: timeStr,
            icon,
            color
          };
        });
        setRecentActivity(mappedActivity);

        // 3. System Activity Progress Bars
        const typeCounts: Record<string, number> = {};
        auditLogs.forEach((log: any) => {
          typeCounts[log.eventType] = (typeCounts[log.eventType] || 0) + 1;
        });
        
        const totalLogs = auditLogs.length || 1;
        const sysActivityData = Object.entries(typeCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([name, count]) => {
            const percent = ((count / totalLogs) * 100).toFixed(1);
            return {
              name: name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
              value: `${percent}%`,
              width: `${percent}%`
            };
          });
          
        if (sysActivityData.length === 0) {
          sysActivityData.push({ name: 'No Activity Yet', value: '0%', width: '0%' });
        }
        setSystemActivity(sysActivityData);

        // 4. Chart Data (Last 7 Days Evidence Volume)
        const evidenceByDate: Record<string, number> = {};
        evidenceList.forEach((ev: any) => {
          const date = new Date(Number(ev.createdAt) / 1000000);
          const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          evidenceByDate[dateStr] = (evidenceByDate[dateStr] || 0) + 1;
        });
        
        const newChartData = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          newChartData.push({
            name: dateStr,
            value: evidenceByDate[dateStr] || 0
          });
        }
        setChartData(newChartData);

      } catch (err) {
        console.error("Failed to load dashboard data", err);
      }
    };
    fetchDashboardData();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-10 max-w-7xl mx-auto w-full px-2 sm:px-4 lg:px-8 pt-4">
        
        {/* Welcome Section */}
        <div className="flex flex-col gap-1 mb-8">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            Welcome back, {user?.name || 'Admin'} 👋
          </h1>
          <p className="text-muted-foreground font-medium text-sm">
            Here's what's happening with your workspace.
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Total Users</CardTitle>
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                <Users className="w-4 h-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{stats.users}</div>
              <p className="text-xs text-emerald-500 font-bold mt-2 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Live
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Total Evidence</CardTitle>
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                <FileBox className="w-4 h-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{stats.evidence}</div>
              <p className="text-xs text-emerald-500 font-bold mt-2 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Live
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Active Projects</CardTitle>
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                <FolderOpen className="w-4 h-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{stats.projects}</div>
              <p className="text-xs text-emerald-500 font-bold mt-2 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Live
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Storage Used</CardTitle>
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                <HardDrive className="w-4 h-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{stats.storage}</div>
              <p className="text-xs text-emerald-500 font-bold mt-2 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Live
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Analytics Chart & Side Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 shadow-sm border border-border/50 rounded-2xl bg-white flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-bold text-slate-900">Evidence Volume (Last 7 Days)</CardTitle>
              <select className="text-sm border border-border/50 rounded-md px-3 py-1.5 text-muted-foreground bg-white outline-none">
                <option>7 Days</option>
              </select>
            </CardHeader>
            <CardContent className="flex-1 pb-8">
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dx={-10} allowDecimals={false} />
                    <RechartsTooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      labelStyle={{ fontWeight: 'bold', color: '#0f172A' }}
                    />
                    <Area type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* System Activity */}
          <Card className="shadow-sm border border-border/50 rounded-2xl bg-white flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-bold text-slate-900">System Activity</CardTitle>
              <span className="text-primary text-sm font-medium cursor-pointer hover:underline">View all</span>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-5 pt-4">
              {systemActivity.map((stat, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-slate-900 truncate pr-2">{stat.name}</span>
                    <span className="text-muted-foreground whitespace-nowrap">{stat.value}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: stat.width }}></div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Crime Scene Photos & Visual Media Gallery Card */}
        {crimeScenePhotos.length > 0 && (
          <Card className="shadow-sm border border-amber-500/20 rounded-2xl bg-gradient-to-r from-amber-500/5 via-amber-500/10 to-transparent p-2">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    Crime Scene Visual Evidence Gallery
                    <span className="text-xs bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full">
                      {crimeScenePhotos.length} Photo{crimeScenePhotos.length === 1 ? '' : 's'}
                    </span>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Click any image to inspect in full resolution with cryptographic SHA-256 verification & metadata.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedPhotoIndex(0);
                  setIsLightboxOpen(true);
                }}
                className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 rounded-xl border border-amber-500/30 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" /> Launch In-System Lightbox
              </button>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {crimeScenePhotos.slice(0, 6).map((photo, idx) => (
                  <div
                    key={photo.id}
                    onClick={() => {
                      setSelectedPhotoIndex(idx);
                      setIsLightboxOpen(true);
                    }}
                    className="group relative aspect-square rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-950 cursor-pointer hover:border-amber-500 transition-all hover:scale-[1.03] shadow-md"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.name}
                      className="w-full h-full object-cover group-hover:opacity-90 transition-opacity"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-end">
                      <p className="text-[11px] font-bold text-white truncate">{photo.name}</p>
                      <p className="text-[10px] text-amber-400 truncate">{photo.caseNumber || 'Case'}</p>
                    </div>
                    <div className="absolute top-2 right-2 p-1 rounded-lg bg-black/60 backdrop-blur-md text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Eye className="w-3.5 h-3.5" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Bottom Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 shadow-sm border border-border/50 rounded-2xl bg-white">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-slate-900">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {recentActivity.length === 0 ? (
                <p className="text-sm text-muted-foreground">No recent activity found.</p>
              ) : (
                recentActivity.map((activity) => (
                  <div key={activity.id} className="flex gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                      <activity.icon className={`w-4 h-4 ${activity.color}`} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-900">{activity.title}</p>
                      <p className="text-xs font-medium text-muted-foreground">{activity.time}</p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm border-0 rounded-2xl bg-primary text-primary-foreground relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-blue-600 opacity-90"></div>
            <CardHeader className="relative z-10 flex flex-row justify-between items-start">
              <CardTitle className="text-lg font-bold text-white">Boost your productivity</CardTitle>
              <HelpCircle className="w-5 h-5 text-white/70" />
            </CardHeader>
            <CardContent className="relative z-10 space-y-4">
              <p className="text-sm text-white/90 leading-relaxed">
                Integrate with tools you already use to maximize forensics tracking.
              </p>
              <div className="flex items-center gap-2 pt-2">
                <div className="w-8 h-8 rounded bg-white/20 flex items-center justify-center"><Users className="w-4 h-4 text-white" /></div>
                <div className="w-8 h-8 rounded bg-white/20 flex items-center justify-center"><FileBox className="w-4 h-4 text-white" /></div>
                <div className="w-8 h-8 rounded bg-white/20 flex items-center justify-center"><FolderOpen className="w-4 h-4 text-white" /></div>
              </div>
              <button className="w-full mt-4 bg-white text-primary font-bold text-sm py-3 rounded-lg hover:bg-white/90 transition-colors shadow-lg">
                Explore Integrations
              </button>
            </CardContent>
          </Card>
        </div>

      </div>

      {/* Lightbox Modal Viewer */}
      <ImageLightboxModal
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        initialIndex={selectedPhotoIndex}
        images={crimeScenePhotos.map((photo) => ({
          id: photo.id,
          url: photo.dataUrl,
          title: photo.name,
          caption: photo.caption,
          caseNumber: photo.caseNumber,
          evidenceId: photo.evidenceId,
          mimeType: photo.mimeType,
          fileSize: photo.size,
          hash: photo.hash,
          createdAt: photo.createdAt,
          collectorName: photo.collectorName,
          isCrimeScenePhoto: true
        }))}
      />
    </DashboardLayout>
  );
}
