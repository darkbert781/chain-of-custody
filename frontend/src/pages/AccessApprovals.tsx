import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
import { unwrapMotokoOptional, parseMotokoTimestamp, parsePrincipalToString } from '@/lib/motokoUtils';
import { Principal } from '@dfinity/principal';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  FileBox,
  Clock,
  User,
  Shield,
  RefreshCw,
  Users,
  Settings,
  Ban,
  Check
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotificationStore } from '@/stores/notificationStore';

interface AccessRequest {
  id: string;
  evidenceId: string;
  requester: string;
  justification: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestedAt: Date | null;
}

interface TeamMember {
  id: string;
  name: string;
  department: string;
  role: string;
  isActive: boolean;
  createdAt: Date | null;
}

export default function AccessApprovals() {
  const { user } = useAuthStore();
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'requests' | 'team'>('team');
  const addNotification = useNotificationStore(state => state.addNotification);

  const isAdmin = user?.role === 'admin';

  const loadData = async () => {
    setIsLoading(true);
    try {
      const actor = await getEvidenceActor();

      if (activeTab === 'requests') {
        const rawRequests = await actor.listPendingAccessRequests() as any[];
        const normalized: AccessRequest[] = rawRequests.map((raw: any) => ({
          id: raw.id,
          evidenceId: raw.evidenceId,
          requester: parsePrincipalToString(raw.requester),
          justification: raw.justification,
          status: Object.keys(raw.status || { 'Pending': null })[0] as any,
          requestedAt: parseMotokoTimestamp(raw.requestedAt),
        }));
        setRequests(normalized.sort((a, b) => (b.requestedAt?.getTime() || 0) - (a.requestedAt?.getTime() || 0)));
      } else {
        if (isAdmin) {
          const rawUsers = await actor.listUsers() as any[];
          const normalizedTeam: TeamMember[] = rawUsers.map((raw: any) => ({
            id: parsePrincipalToString(raw.id),
            name: raw.name,
            department: raw.department,
            role: Object.keys(raw.role || { 'Viewer': null })[0],
            isActive: raw.isActive,
            createdAt: parseMotokoTimestamp(raw.createdAt)
          }));
          setTeam(normalizedTeam);
        } else {
          toast.error("Unauthorized: Only Admins can view the team page.");
        }
      }
    } catch (err) {
      toast.error("Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const handleResolveRequest = async (id: string, approve: boolean) => {
    setIsActionLoading(id);
    try {
      const actor = await getEvidenceActor();
      await actor.resolveAccessRequest(id, approve);
      toast.success(`Request ${approve ? 'Approved' : 'Rejected'}`);
      addNotification({
        title: 'Access Request Resolved',
        message: `Request for evidence has been ${approve ? 'approved' : 'rejected'}.`,
        type: approve ? 'success' : 'error'
      });
      setRequests(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      toast.error("Failed to resolve request");
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleRoleChange = async (memberId: string, newRole: string) => {
    setIsActionLoading(`role-${memberId}`);
    try {
      const actor = await getEvidenceActor();
      const roleVariant = { [newRole]: null };
      await actor.setUserRole(Principal.fromText(memberId), roleVariant as any);
      toast.success(`Role updated to ${newRole}`);
      setTeam(prev => prev.map(m => m.id === memberId ? { ...m, role: newRole } : m));
    } catch (err) {
      toast.error("Failed to change role");
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleToggleStatus = async (memberId: string, currentStatus: boolean) => {
    setIsActionLoading(`status-${memberId}`);
    try {
      const actor = await getEvidenceActor();
      await actor.toggleUserStatus(Principal.fromText(memberId));
      toast.success(currentStatus ? 'Account Frozen' : 'Account Activated');
      setTeam(prev => prev.map(m => m.id === memberId ? { ...m, isActive: !m.isActive } : m));
    } catch (err) {
      toast.error("Failed to update status");
    } finally {
      setIsActionLoading(null);
    }
  };

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <Shield className="w-16 h-16 text-destructive/50 mb-4" />
          <h2 className="text-2xl font-bold text-slate-900">Access Denied</h2>
          <p className="text-muted-foreground mt-2">Only Administrators can manage the team.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-10 max-w-7xl mx-auto w-full px-2 sm:px-4 lg:px-8 pt-4">

        <div className="flex flex-col gap-1 mb-8">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Team Management</h1>
          <p className="text-muted-foreground font-medium text-sm">
            Manage roles, freeze accounts, and approve evidence access.
          </p>
        </div>

        <div className="flex border-b border-border/50 mb-6">
          <button
            className={cn("px-6 py-3 font-semibold text-sm border-b-2 transition-colors", activeTab === 'team' ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-slate-900")}
            onClick={() => setActiveTab('team')}
          >
            Team Directory
          </button>
          <button
            className={cn("px-6 py-3 font-semibold text-sm border-b-2 transition-colors", activeTab === 'requests' ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-slate-900")}
            onClick={() => setActiveTab('requests')}
          >
            Pending Requests
          </button>
        </div>

        {/* TEAM DIRECTORY TAB */}
        {activeTab === 'team' && (
          <div className="grid gap-4">
            {team.length === 0 && !isLoading && <p className="text-muted-foreground">No team members found.</p>}
            {team.map(member => (
              <Card key={member.id} className="shadow-sm border border-border/50 bg-white">
                <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                      <User className="w-6 h-6 text-slate-500" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 flex items-center gap-2">
                        {member.name}
                        {!member.isActive && <span className="text-[10px] bg-destructive/10 text-destructive px-2 py-0.5 rounded-full uppercase tracking-wider">Frozen</span>}
                      </h3>
                      <p className="text-sm text-muted-foreground">{member.department} • {member.id.substring(0, 15)}...</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full md:w-auto mt-4 md:mt-0">
                    <div className="flex flex-col gap-1 w-full md:w-32">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Role</span>
                      <select
                        className="text-sm border border-slate-200 rounded-md p-2 bg-white text-slate-900 outline-none"
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.id, e.target.value)}
                        disabled={isActionLoading === `role-${member.id}`}
                      >
                        <option value="Admin">Admin</option>
                        <option value="Investigator">Investigator</option>
                        <option value="Auditor">Auditor</option>
                        <option value="Viewer">Viewer</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Status</span>
                      <Button
                        variant={member.isActive ? "outline" : "default"}
                        className={cn("w-32 font-bold", member.isActive ? "text-destructive border-destructive/30 hover:bg-destructive/10" : "bg-emerald-500 hover:bg-emerald-600")}
                        onClick={() => handleToggleStatus(member.id, member.isActive)}
                        disabled={isActionLoading === `status-${member.id}`}
                      >
                        {member.isActive ? (
                          <><Ban className="w-4 h-4 mr-2" /> Freeze</>
                        ) : (
                          <><Check className="w-4 h-4 mr-2 text-white" /> <span className="text-white">Unfreeze</span></>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* ACCESS REQUESTS TAB */}
        {activeTab === 'requests' && (
          <div className="grid gap-4">
            {requests.length === 0 && !isLoading && (
              <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-2xl border border-slate-100">
                <ShieldCheck className="w-16 h-16 text-slate-300 mb-4" />
                <h3 className="text-xl font-bold text-slate-900">Queue Clear</h3>
                <p className="text-muted-foreground mt-2">No pending access requests.</p>
              </div>
            )}

            <AnimatePresence>
              {requests.map(req => (
                <motion.div
                  key={req.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white border border-border/50 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row gap-6 justify-between items-start md:items-center"
                >
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                        <FileBox className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-muted-foreground uppercase">Evidence ID</h3>
                        <p className="text-lg text-slate-900 font-bold">{req.evidenceId}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Requester</h4>
                        <p className="flex items-center gap-2 text-sm font-medium text-slate-900">
                          <User className="w-4 h-4 text-slate-400" />
                          <span className="font-mono text-xs">{req.requester}</span>
                        </p>
                      </div>
                      <div>
                        <h4 className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Time</h4>
                        <p className="flex items-center gap-2 text-sm font-medium text-slate-900">
                          <Clock className="w-4 h-4 text-slate-400" />
                          {req.requestedAt?.toLocaleString() || 'Unknown'}
                        </p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Justification</h4>
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-sm italic text-slate-700">
                        "{req.justification}"
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-row md:flex-col gap-3 w-full md:w-auto mt-4 md:mt-0">
                    <Button
                      onClick={() => handleResolveRequest(req.id, true)}
                      disabled={isActionLoading === req.id}
                      className="flex-1 md:w-40 rounded-xl bg-emerald-500 text-white hover:bg-emerald-600 font-bold tracking-widest text-xs uppercase"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2 text-white" />
                      <span className="text-white">Approve</span>
                    </Button>
                    <Button
                      onClick={() => handleResolveRequest(req.id, false)}
                      disabled={isActionLoading === req.id}
                      variant="outline"
                      className="flex-1 md:w-40 rounded-xl hover:bg-destructive hover:text-white border-destructive/30 text-destructive transition-all font-bold tracking-widest text-xs uppercase"
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
