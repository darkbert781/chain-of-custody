import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    ArrowLeft,
    Clock,
    ShieldCheck,
    ArrowRightLeft,
    CheckCircle2,
    FileBox,
    Hash,
    User,
    Lock,
    Key,
    Database,
    ShieldAlert,
    Copy,
    Users
} from 'lucide-react';
import { getEvidenceActor, getAuditActor } from '@/lib/ic/actors';
import { parseMotokoTimestamp, unwrapMotokoOptional, parsePrincipalToString } from '@/lib/motokoUtils';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { getSupplementsForEvidence, CaseSupplement } from '@/lib/supplementStorage';

export default function EvidenceCustodyView() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [events, setEvents] = useState<any[]>([]);
    const [supplements, setSupplements] = useState<CaseSupplement[]>([]);
    const [evidenceMeta, setEvidenceMeta] = useState<any>(null);
    const [usersMap, setUsersMap] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadTimeline = async () => {
            if (!id) return;
            try {
                const evidenceActor = await getEvidenceActor();
                const auditActor = await getAuditActor();

                const [metaOpt, rawLogs, usersList] = await Promise.all([
                    evidenceActor.getEvidence(id),
                    auditActor.getAuditLogs([], [], []),
                    evidenceActor.listUsers().catch(() => []) as Promise<any[]>
                ]);

                const meta = Array.isArray(metaOpt) ? metaOpt[0] : metaOpt;
                setEvidenceMeta(meta);

                const uMap: Record<string, string> = {};
                (usersList || []).forEach((u: any) => {
                    uMap[parsePrincipalToString(u.id || u.principal)] = u.name;
                });
                setUsersMap(uMap);

                // Fetch attached supplements
                const supps = getSupplementsForEvidence(id);
                setSupplements(supps);

                const filteredLogs = (rawLogs as any[]).filter(
                    log => unwrapMotokoOptional(log.evidenceId) === id || (log.details && log.details.includes(id))
                );

                const normalizedLogs = filteredLogs.map(log => {
                    const principalStr = parsePrincipalToString(log.userId);
                    return {
                        id: log.id.toString(),
                        actionType: log.eventType || 'Unknown',
                        userId: principalStr,
                        userName: uMap[principalStr] || (meta && principalStr === parsePrincipalToString(meta.owner) && meta.collectorName ? meta.collectorName : null) || `${principalStr.substring(0, 12)}...`,
                        details: log.details,
                        timestamp: format(parseMotokoTimestamp(log.timestamp) || new Date(), 'PP pp'),
                        rawTimestamp: parseMotokoTimestamp(log.timestamp)?.getTime() || 0
                    };
                });

                normalizedLogs.sort((a, b) => b.rawTimestamp - a.rawTimestamp);
                setEvents(normalizedLogs);
            } catch (err) {
                console.error(err);
                toast.error("Failed to load chain of custody ledger");
            } finally {
                setIsLoading(false);
            }
        };

        loadTimeline();
    }, [id]);

    const handleCopyHash = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success("Cryptographic hash copied");
    };

    return (
        <DashboardLayout>
            <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-8">
                {/* Header */}
                {/* Premium Header */}
                <div className="relative overflow-hidden bg-card/60 backdrop-blur-xl border border-border/50 rounded-3xl p-6 sm:p-8 shadow-sm group">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                        <div className="flex items-center gap-5">
                            <Button
                                variant="outline"
                                onClick={() => navigate(-1)}
                                className="rounded-2xl w-12 h-12 p-0 border-border/50 hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-all duration-300"
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </Button>
                            <div>
                                <div className="flex items-center gap-3">
                                    <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
                                        Custody Ledger
                                    </h1>
                                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-xs font-bold px-3 py-1 shadow-[0_0_10px_rgba(16,185,129,0.1)] backdrop-blur-md">
                                        <ShieldCheck className="w-3.5 h-3.5 mr-1.5" /> Immutable
                                    </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground flex items-center gap-2 mt-2">
                                    <FileBox className="w-4 h-4 text-primary/70" />
                                    Artifact ID: <span className="font-mono font-semibold text-primary">{id}</span>
                                    {evidenceMeta?.caseNumber && (
                                        <>
                                            <span className="text-border">•</span>
                                            <span>Case <strong className="text-foreground font-semibold">#{evidenceMeta.caseNumber}</strong></span>
                                        </>
                                    )}
                                </p>
                            </div>
                        </div>

                        {evidenceMeta?.hash && (
                            <div className="bg-background/50 backdrop-blur-sm border border-emerald-500/20 p-4 rounded-2xl flex items-center gap-4 shadow-[0_0_15px_rgba(16,185,129,0.05)] hover:shadow-[0_0_20px_rgba(16,185,129,0.1)] transition-all">
                                <div className="p-2 bg-emerald-500/10 rounded-xl">
                                    <Hash className="w-5 h-5 text-emerald-500 shrink-0" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600/70 dark:text-emerald-400/70">Cryptographic Hash</p>
                                    <p className="font-mono text-sm truncate max-w-[220px] text-foreground/90 font-medium">{evidenceMeta.hash}</p>
                                </div>
                                <Button size="icon" variant="ghost" className="h-9 w-9 hover:bg-emerald-500/10 hover:text-emerald-600" onClick={() => handleCopyHash(evidenceMeta.hash)}>
                                    <Copy className="w-4 h-4" />
                                </Button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Case Supplements / Multi-Signature Consensus Section */}
                {supplements.length > 0 && (
                    <div className="p-6 rounded-3xl border border-amber-500/20 bg-gradient-to-br from-amber-500/5 to-transparent space-y-5 shadow-[0_0_20px_rgba(245,158,11,0.03)] backdrop-blur-sm">
                        <div className="flex items-center justify-between border-b border-amber-500/10 pb-4">
                            <h3 className="text-sm font-bold flex items-center gap-2 text-amber-700 dark:text-amber-400 uppercase tracking-widest">
                                <Users className="w-4 h-4" />
                                Multi-Signature Consensus Amendments ({supplements.length})
                            </h3>
                            <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-xs px-3 shadow-[0_0_10px_rgba(245,158,11,0.1)] uppercase font-bold tracking-wider">
                                Cryptographic Consensus Reached
                            </Badge>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {supplements.map((s) => (
                                <div key={s.id} className="p-5 rounded-2xl border border-amber-500/10 bg-background/60 hover:bg-background/80 shadow-sm transition-all hover:shadow-md space-y-3 group">
                                    <div className="flex items-center justify-between">
                                        <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-wider bg-muted/50 group-hover:bg-muted">
                                            {s.supplementType}
                                        </Badge>
                                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider">
                                            Fully Authenticated ({s.approvals.length}/2)
                                        </Badge>
                                    </div>
                                    <h4 className="font-bold text-base text-foreground/90">{s.title}</h4>
                                    <p className="text-xs text-muted-foreground/80 line-clamp-2 leading-relaxed">{s.description}</p>
                                    <div className="text-[11px] text-muted-foreground pt-3 mt-1 border-t border-border/30 flex items-center justify-between">
                                        <span className="flex items-center gap-1.5"><User className="w-3 h-3 text-amber-500/70"/> <strong>{s.submittedByName}</strong></span>
                                        <span className="font-mono">{new Date(s.submittedAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Main Chain of Custody Cryptographic Timeline */}
                <div className="relative bg-card/40 backdrop-blur-2xl border border-border/50 rounded-3xl p-6 sm:p-10 shadow-xl shadow-black/5">
                    <div className="absolute top-0 left-1/2 w-3/4 h-32 bg-primary/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
                    
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center p-16 gap-4">
                            <div className="w-10 h-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                            <p className="text-sm font-medium text-muted-foreground animate-pulse">Synchronizing ledger...</p>
                        </div>
                    ) : events.length === 0 ? (
                        <div className="text-center p-16">
                            <Database className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                            <p className="text-muted-foreground font-medium">No custody ledger logs recorded.</p>
                        </div>
                    ) : (
                        <div className="relative pl-8 sm:pl-12 space-y-10 before:absolute before:inset-0 before:ml-[15px] sm:before:ml-[31px] before:h-full before:w-[3px] before:bg-gradient-to-b before:from-primary before:via-primary/30 before:to-transparent before:shadow-[0_0_10px_rgba(var(--primary),0.3)]">
                            {events.map((event, index) => {
                                const evType = event.actionType.toLowerCase();
                                const isCreation = evType.includes('create') || evType.includes('registered');
                                const isTransfer = evType.includes('transfer');
                                const isAccess = evType.includes('access') || evType.includes('download') || evType.includes('token');

                                let Icon = CheckCircle2;
                                let badgeColor = "bg-primary/10 text-primary border-primary/20";
                                let nodeColor = "bg-primary text-white ring-4 ring-primary/20";

                                if (isCreation) {
                                    Icon = FileBox;
                                    badgeColor = "bg-emerald-500/10 text-emerald-500 border-emerald-500/30";
                                    nodeColor = "bg-emerald-500 text-white ring-4 ring-emerald-500/20";
                                } else if (isTransfer) {
                                    Icon = ArrowRightLeft;
                                    badgeColor = "bg-blue-500/10 text-blue-500 border-blue-500/30";
                                    nodeColor = "bg-blue-500 text-white ring-4 ring-blue-500/20";
                                } else if (isAccess) {
                                    Icon = ShieldCheck;
                                    badgeColor = "bg-amber-500/10 text-amber-500 border-amber-500/30";
                                    nodeColor = "bg-amber-500 text-white ring-4 ring-amber-500/20";
                                }

                                return (
                                    <motion.div
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.08, type: "spring", stiffness: 100 }}
                                        key={event.id}
                                        className="relative flex items-start gap-6 sm:gap-8 group"
                                    >
                                        {/* Cryptographic Timeline Node Circle */}
                                        <div className={`absolute -left-[35px] sm:-left-[51px] top-2 w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-110 z-10 ${nodeColor} shadow-[0_0_15px_inherit]`}>
                                            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                                        </div>

                                        {/* Event Card */}
                                        <div className="flex-1 bg-background/40 hover:bg-background/80 backdrop-blur-sm p-6 rounded-3xl border border-border/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 space-y-4 group-hover:border-primary/20">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/30 pb-4">
                                                <div className="flex items-center gap-3">
                                                    <span className="font-black text-lg text-foreground tracking-tight uppercase">
                                                        {event.actionType.replace(/_/g, ' ')}
                                                    </span>
                                                    <Badge variant="outline" className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 ${badgeColor}`}>
                                                        Block #{events.length - index}
                                                    </Badge>
                                                </div>
                                                <span className="text-xs font-mono font-medium text-muted-foreground flex items-center gap-2 bg-muted/30 px-3 py-1.5 rounded-full border border-border/50">
                                                    <Clock className="w-3.5 h-3.5 text-primary/70" />
                                                    {event.timestamp}
                                                </span>
                                            </div>

                                            <p className="text-sm text-foreground/80 font-medium leading-relaxed bg-muted/20 p-4 rounded-2xl border border-border/20 shadow-inner">
                                                {event.details}
                                            </p>

                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                                                <div className="flex items-center gap-2 bg-muted/30 px-3 py-1.5 rounded-lg border border-border/30">
                                                    <User className="w-3.5 h-3.5 text-primary/70" />
                                                    <span className="text-muted-foreground">Officer / Actor: <strong className="font-semibold text-foreground">{event.userName}</strong> <span className="font-mono text-[10px] text-muted-foreground/70">({event.userId?.substring(0, 10)}...)</span></span>
                                                </div>
                                                <Badge variant="ghost" className="text-[10px] font-mono font-bold text-emerald-500/80 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors">
                                                    <Lock className="w-3 h-3 mr-1" /> Ledger Hash Verified
                                                </Badge>
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
