import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
import { unwrapMotokoOptional, parseMotokoTimestamp, parsePrincipalToString } from '@/lib/motokoUtils';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  FileBox,
  Clock,
  User,
  Shield,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface AccessRequest {
  id: string;
  evidenceId: string;
  requester: string;
  justification: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestedAt: Date | null;
  resolvedAt: Date | null;
  resolvedBy: string | null;
  tokenValue: string | null;
}

export default function AccessApprovals() {
  const { user } = useAuthStore();
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin';

  const loadRequests = async () => {
    setIsLoading(true);
    try {
      const actor = await getEvidenceActor();
      let rawRequests: any[] = [];
      
      if (isAdmin) {
        rawRequests = await actor.listPendingAccessRequests();
      } else {
        // Just show the user's own requests
        // Note: the backend method is getMyAccessRequests, but we haven't typed it in the UI perfectly if they aren't admin
        // Actually, let's just make this page Admin-only for approvals, and maybe show user their requests?
        // Let's assume Admin only for now
        toast.error("Unauthorized: Only Admins can view pending requests.");
        setIsLoading(false);
        return;
      }

      const normalized: AccessRequest[] = rawRequests.map((raw: any) => ({
        id: raw.id,
        evidenceId: raw.evidenceId,
        requester: parsePrincipalToString(raw.requester),
        justification: raw.justification,
        status: Object.keys(raw.status || { 'Pending': null })[0] as any,
        requestedAt: parseMotokoTimestamp(raw.requestedAt),
        resolvedAt: parseMotokoTimestamp(unwrapMotokoOptional(raw.resolvedAt)),
        resolvedBy: parsePrincipalToString(unwrapMotokoOptional(raw.resolvedBy)),
        tokenValue: unwrapMotokoOptional(raw.tokenValue),
      }));

      setRequests(normalized.sort((a, b) => (b.requestedAt?.getTime() || 0) - (a.requestedAt?.getTime() || 0)));
    } catch (err) {
      toast.error("Failed to load access requests");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadRequests();
    }
  }, [isAdmin]);

  const handleResolve = async (id: string, approve: boolean) => {
    setIsActionLoading(id);
    try {
      const actor = await getEvidenceActor();
      await actor.resolveAccessRequest(id, approve);
      toast.success(`Request ${approve ? 'Approved' : 'Rejected'}`);
      setRequests(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      toast.error("Failed to resolve request");
    } finally {
      setIsActionLoading(null);
    }
  };

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <Shield className="w-16 h-16 text-destructive/50 mb-4" />
          <h2 className="text-2xl font-bold text-foreground">Access Denied</h2>
          <p className="text-muted-foreground mt-2">Only Administrators can approve evidence payloads.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1">
          <div className="space-y-1.5">
            <h1 className="text-4xl font-extrabold tracking-tight text-foreground/90">
              Access <span className="text-primary italic">Approvals</span>
            </h1>
            <p className="text-muted-foreground flex items-center gap-2 font-medium">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Zero-Trust Payload Dispensation
            </p>
          </div>
          <Button
            variant="outline"
            onClick={loadRequests}
            disabled={isLoading}
            className="rounded-2xl h-12 px-5 border-border/40 bg-card/50 backdrop-blur-xl hover:bg-muted/50 transition-all font-bold text-xs uppercase tracking-widest"
          >
            <RefreshCw className={cn("w-4 h-4 mr-3", isLoading && "animate-spin")} />
            Sync Queue
          </Button>
        </div>

        {requests.length === 0 && !isLoading && (
          <div className="flex flex-col items-center justify-center py-20 bg-card/30 rounded-[2rem] border border-border/30">
            <ShieldCheck className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-xl font-bold text-foreground/70">Queue Clear</h3>
            <p className="text-muted-foreground mt-2">No pending access requests.</p>
          </div>
        )}

        <div className="grid gap-6">
          <AnimatePresence>
            {requests.map(req => (
              <motion.div
                key={req.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-card border border-border/40 p-6 rounded-[2rem] shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row gap-6 justify-between items-start md:items-center relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent pointer-events-none" />
                
                <div className="flex-1 space-y-4 relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <FileBox className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black tracking-widest uppercase text-foreground/80">Evidence ID</h3>
                      <p className="text-lg font-mono text-primary font-bold">{req.evidenceId}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-1">Requester</h4>
                      <p className="flex items-center gap-2 text-sm font-medium">
                        <User className="w-4 h-4 text-muted-foreground/60" />
                        <span className="font-mono text-xs">{req.requester}</span>
                      </p>
                    </div>
                    <div>
                      <h4 className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-1">Time</h4>
                      <p className="flex items-center gap-2 text-sm font-medium">
                        <Clock className="w-4 h-4 text-muted-foreground/60" />
                        {req.requestedAt?.toLocaleString() || 'Unknown'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-1">Justification</h4>
                    <div className="bg-muted/30 p-3 rounded-xl border border-border/30 text-sm italic">
                      "{req.justification}"
                    </div>
                  </div>
                </div>

                <div className="flex flex-row md:flex-col gap-3 w-full md:w-auto relative z-10 mt-4 md:mt-0">
                  <Button
                    onClick={() => handleResolve(req.id, true)}
                    disabled={isActionLoading === req.id}
                    className="flex-1 md:w-40 rounded-xl bg-success/10 text-success hover:bg-success hover:text-success-foreground border border-success/20 transition-all font-bold tracking-widest text-xs uppercase"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                  <Button
                    onClick={() => handleResolve(req.id, false)}
                    disabled={isActionLoading === req.id}
                    variant="outline"
                    className="flex-1 md:w-40 rounded-xl hover:bg-destructive hover:text-destructive-foreground border-destructive/20 text-destructive transition-all font-bold tracking-widest text-xs uppercase"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </DashboardLayout>
  );
}
