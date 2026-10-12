import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
    Users,
    CheckCircle2,
    XCircle,
    FileText,
    Camera,
    FileUp,
    ShieldCheck,
    Clock,
    UserCheck,
    AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
import { useNotificationStore } from '@/stores/notificationStore';
import {
    getPendingSupplements,
    approveCaseSupplement,
    rejectCaseSupplement,
    CaseSupplement
} from '@/lib/supplementStorage';

interface PendingSupplementsWidgetProps {
    onRefresh?: () => void;
}

export function PendingSupplementsWidget({ onRefresh }: PendingSupplementsWidgetProps) {
    const { user } = useAuthStore();
    const addNotification = useNotificationStore(state => state.addNotification);
    const [pendingList, setPendingList] = useState<CaseSupplement[]>(() => getPendingSupplements());
    const [approvalNotes, setApprovalNotes] = useState<Record<string, string>>({});
    const [isActionLoading, setIsActionLoading] = useState<string | null>(null);

    const refreshData = () => {
        setPendingList(getPendingSupplements());
        if (onRefresh) onRefresh();
    };

    const handleApprove = async (supplement: CaseSupplement) => {
        if (!user) {
            toast.error("You must be logged in to approve case supplements.");
            return;
        }

        setIsActionLoading(supplement.id);
        try {
            const note = approvalNotes[supplement.id] || '';
            const { updatedSupplement, isCommitted } = approveCaseSupplement(
                supplement.id,
                user.principal,
                user.name || 'Investigator',
                user.role || 'Investigator',
                note
            );

            if (isCommitted) {
                toast.success(`Consensus Reached (2/2)! Supplement "${supplement.title}" is now attached to Case ${supplement.caseNumber}.`);
                addNotification({
                    title: "Supplement Approved & Attached",
                    message: `Case ${supplement.caseNumber}: "${supplement.title}" received 2/2 approvals and was permanently committed on-chain.`,
                    type: 'info'
                });
            } else {
                toast.info(`Signature Recorded (1/2)! Requires 1 more approval signature.`);
            }

            refreshData();
        } catch (err: any) {
            toast.error(err.message || "Approval failed");
        } finally {
            setIsActionLoading(null);
        }
    };

    const handleReject = async (supplement: CaseSupplement) => {
        if (!user) return;
        setIsActionLoading(supplement.id);
        try {
            rejectCaseSupplement(
                supplement.id,
                user.principal,
                user.name || 'Investigator',
                'Rejected by reviewer'
            );
            toast.warning(`Supplement proposal "${supplement.title}" was rejected.`);
            refreshData();
        } catch (err: any) {
            toast.error(err.message || "Rejection failed");
        } finally {
            setIsActionLoading(null);
        }
    };

    if (pendingList.length === 0) return null;

    return (
        <Card className="border border-amber-500/30 bg-gradient-to-r from-amber-500/5 via-background to-transparent rounded-2xl shadow-sm mb-6">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
                        <Users className="w-5 h-5" />
                    </div>
                    <div>
                        <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                            Pending Case Amendments Awaiting Multi-Party Consensus
                            <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/40 text-[10px] font-bold">
                                {pendingList.length} Awaiting Approval
                            </Badge>
                        </CardTitle>
                        <p className="text-xs text-muted-foreground">
                            Requires **2 independent signatures** before being committed to the immutable blockchain ledger.
                        </p>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-1">
                {pendingList.map((supp) => {
                    const isSubmitter = user?.principal === supp.submittedBy;
                    const hasApproved = supp.approvals.some(a => a.approver === user?.principal);
                    const approvalCount = supp.approvals.length;

                    return (
                        <div
                            key={supp.id}
                            className="p-4 rounded-xl border border-border bg-card/80 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
                        >
                            {/* Left: Info */}
                            <div className="space-y-2 flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                                        Case #{supp.caseNumber}
                                    </span>
                                    <Badge variant="outline" className="text-[10px] uppercase font-bold border-border">
                                        {supp.supplementType === 'CrimeScenePhoto' && <Camera className="w-3 h-3 mr-1 text-amber-500 inline" />}
                                        {supp.supplementType === 'File' && <FileUp className="w-3 h-3 mr-1 text-blue-500 inline" />}
                                        {supp.supplementType === 'ForensicNote' && <FileText className="w-3 h-3 mr-1 text-emerald-500 inline" />}
                                        {supp.supplementType}
                                    </Badge>
                                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] font-bold">
                                        {approvalCount} / 2 Approvals Received
                                    </Badge>
                                </div>

                                <h4 className="font-bold text-sm text-foreground leading-snug">
                                    {supp.title}
                                </h4>
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                    {supp.description}
                                </p>

                                <div className="flex items-center gap-4 text-[11px] text-muted-foreground/80 font-medium pt-1">
                                    <span>Proposed by: <strong className="text-foreground">{supp.submittedByName}</strong> ({supp.submittedByRole})</span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {new Date(supp.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>

                                {/* Approved Signatures List */}
                                {supp.approvals.length > 0 && (
                                    <div className="flex items-center gap-2 pt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                        <UserCheck className="w-3.5 h-3.5" />
                                        <span>Current Approvers: {supp.approvals.map(a => a.approverName).join(', ')}</span>
                                    </div>
                                )}
                            </div>

                            {/* Right: Actions */}
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                                {isSubmitter ? (
                                    <Badge variant="secondary" className="text-xs py-1.5 px-3 bg-muted text-muted-foreground">
                                        Submitted by You (Cannot Self-Approve)
                                    </Badge>
                                ) : hasApproved ? (
                                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/30 text-xs py-1.5 px-3 font-bold flex items-center gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5" /> Your Signature Recorded
                                    </Badge>
                                ) : (
                                    <>
                                        <Button
                                            size="sm"
                                            variant="default"
                                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 rounded-xl gap-1.5 shadow-sm"
                                            disabled={isActionLoading === supp.id}
                                            onClick={() => handleApprove(supp)}
                                        >
                                            <CheckCircle2 className="w-4 h-4" />
                                            Approve Supplement ({approvalCount + 1}/2)
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="border-red-500/30 text-red-500 hover:bg-red-500/10 font-semibold text-xs h-9 px-3 rounded-xl gap-1"
                                            disabled={isActionLoading === supp.id}
                                            onClick={() => handleReject(supp)}
                                        >
                                            <XCircle className="w-4 h-4" />
                                            Reject
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </CardContent>
        </Card>
    );
}
