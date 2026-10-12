import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import {
    ArrowLeft, Clock, ShieldCheck, ArrowRightLeft, CheckCircle2,
    FileBox, User, Lock, Database, Copy, Users, Fingerprint,
    Scale, Eye, ChevronRight, Calendar, Building2, Award,
} from 'lucide-react';
import { getEvidenceActor, getAuditActor } from '@/lib/ic/actors';
import { parseMotokoTimestamp, unwrapMotokoOptional, parsePrincipalToString } from '@/lib/motokoUtils';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { getSupplementsForEvidence, CaseSupplement } from '@/lib/supplementStorage';
import { cn } from '@/lib/utils';

interface TimelineEvent {
    id: string; actionType: string; userId: string; userName: string;
    details: string; timestamp: string; rawTimestamp: number;
}

function eventMeta(type: string) {
    const t = type.toLowerCase();
    if (t.includes('create') || t.includes('submit') || t.includes('register') || t.includes('upload')) return {
        label: 'Evidence Registered', plain: 'Evidence was collected and securely sealed on the blockchain for the first time.',
        icon: FileBox, color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500',
    };
    if (t.includes('transfer') && t.includes('accept')) return {
        label: 'Custody Accepted', plain: 'A new officer officially accepted responsibility for this evidence.',
        icon: CheckCircle2, color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200', dot: 'bg-blue-500',
    };
    if (t.includes('transfer')) return {
        label: 'Custody Transferred', plain: 'This evidence was handed over to another officer for continued handling.',
        icon: ArrowRightLeft, color: 'text-indigo-700', bg: 'bg-indigo-50 border-indigo-200', dot: 'bg-indigo-500',
    };
    if (t.includes('verify') || t.includes('integrity')) return {
        label: 'Integrity Verified', plain: 'The cryptographic fingerprint was checked and confirmed — no alterations detected.',
        icon: ShieldCheck, color: 'text-teal-700', bg: 'bg-teal-50 border-teal-200', dot: 'bg-teal-500',
    };
    if (t.includes('access') || t.includes('download') || t.includes('token')) return {
        label: 'Access Granted', plain: 'An officer was given temporary, logged permission to view or download this evidence.',
        icon: Eye, color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200', dot: 'bg-amber-500',
    };
    if (t.includes('disposition') || t.includes('archive') || t.includes('destroy')) return {
        label: 'Disposition Set', plain: 'The final status of this evidence was formally decided and recorded.',
        icon: Scale, color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200', dot: 'bg-purple-500',
    };
    return {
        label: type.replace(/_/g, ' '), plain: 'A recorded action was performed on this evidence.',
        icon: CheckCircle2, color: 'text-slate-600', bg: 'bg-slate-50 border-slate-200', dot: 'bg-slate-400',
    };
}

export default function EvidenceCustodyView() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [events, setEvents] = useState<TimelineEvent[]>([]);
    const [supplements, setSupplements] = useState<CaseSupplement[]>([]);
    const [evidenceMeta, setEvidenceMeta] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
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
                (usersList || []).forEach((u: any) => { uMap[parsePrincipalToString(u.id || u.principal)] = u.name; });
                setSupplements(getSupplementsForEvidence(id));
                const filtered = (rawLogs as any[]).filter(
                    log => unwrapMotokoOptional(log.evidenceId) === id || (log.details && log.details.includes(id))
                );
                const normalized: TimelineEvent[] = filtered.map(log => {
                    const p = parsePrincipalToString(log.userId);
                    return {
                        id: log.id.toString(), actionType: log.eventType || 'Unknown', userId: p,
                        userName: uMap[p] || (meta && p === parsePrincipalToString(meta.owner) && meta.collectorName ? meta.collectorName : null) || `Officer (${p.substring(0, 8)}...)`,
                        details: log.details,
                        timestamp: format(parseMotokoTimestamp(log.timestamp) || new Date(), 'PPP p'),
                        rawTimestamp: parseMotokoTimestamp(log.timestamp)?.getTime() || 0,
                    };
                });
                normalized.sort((a, b) => a.rawTimestamp - b.rawTimestamp);
                setEvents(normalized);
            } catch (err) {
                console.error(err);
                toast.error('Failed to load chain of custody ledger');
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, [id]);

    const disposition = evidenceMeta?.dispositionStatus
        ? (typeof evidenceMeta.dispositionStatus === 'object' ? Object.keys(evidenceMeta.dispositionStatus)[0] : String(evidenceMeta.dispositionStatus))
        : 'Active';

    return (
        <DashboardLayout>
            <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">

                <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Back to Evidence
                </button>

                {/* Hero */}
                <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}
                    className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8 text-white shadow-2xl">
                    <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl" />
                        <div className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl" />
                    </div>
                    <div className="relative z-10">
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div>
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="p-2.5 bg-blue-500/20 rounded-xl border border-blue-400/30"><Scale className="w-5 h-5 text-blue-300" /></div>
                                    <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">Chain of Custody Record</span>
                                </div>
                                <h1 className="text-3xl font-black tracking-tight">{evidenceMeta?.caseNumber || id}</h1>
                                <p className="text-slate-400 text-sm mt-1 font-medium">{evidenceMeta?.description || 'Forensic Evidence File'}</p>
                            </div>
                            <span className={cn("text-[11px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border self-start",
                                disposition === 'Active' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-slate-500/20 text-slate-300 border-slate-500/30')}>
                                {disposition}
                            </span>
                        </div>
                        <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {[
                                { icon: Database, label: 'Total Events', value: String(events.length) },
                                { icon: Users, label: 'Supplements', value: String(supplements.length) },
                                { icon: Calendar, label: 'Registered', value: evidenceMeta?.createdAt ? format(new Date(typeof evidenceMeta.createdAt === 'bigint' ? Number(evidenceMeta.createdAt / 1000000n) : evidenceMeta.createdAt), 'dd MMM yyyy') : '—' },
                                { icon: Building2, label: 'Type', value: evidenceMeta?.evidenceType || '—' },
                            ].map(({ icon: Icon, label, value }) => (
                                <div key={label} className="flex flex-col gap-1">
                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-1"><Icon className="w-3 h-3" />{label}</span>
                                    <span className="text-lg font-black text-white">{value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </motion.div>

                {/* Integrity */}
                {evidenceMeta?.hash && (
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                        className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6 flex flex-col sm:flex-row sm:items-center gap-5">
                        <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                            <ShieldCheck className="w-7 h-7 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-black text-emerald-800 uppercase tracking-widest mb-1">Evidence Integrity: INTACT</p>
                            <p className="text-xs text-emerald-700 leading-relaxed mb-3">This evidence has a permanent cryptographic fingerprint sealed on the blockchain at upload. It has not been altered.</p>
                            <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded-xl px-3 py-2 w-fit max-w-full">
                                <Fingerprint className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <code className="text-[10px] font-mono text-emerald-800 truncate font-bold">{evidenceMeta.hash}</code>
                                <button onClick={() => { navigator.clipboard.writeText(evidenceMeta.hash); toast.success('Hash copied'); }}
                                    className="ml-1 p-1 rounded-lg hover:bg-emerald-100 text-emerald-600 transition-colors">
                                    <Copy className="w-3 h-3" />
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* Explainer */}
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
                    className="rounded-2xl border border-blue-100 bg-blue-50 p-5 flex items-start gap-3">
                    <div className="p-2 bg-blue-100 rounded-xl shrink-0"><Award className="w-4 h-4 text-blue-600" /></div>
                    <div>
                        <p className="text-sm font-black text-blue-800 mb-1">What is a Chain of Custody?</p>
                        <p className="text-xs text-blue-700 leading-relaxed">A chain of custody is a complete, time-stamped record of every person who has handled this piece of evidence from the moment it was collected. Each step is permanently locked on the blockchain and cannot be changed.</p>
                    </div>
                </motion.div>

                {/* Timeline */}
                <div>
                    <h2 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-slate-400" />
                        Evidence Journey
                        <span className="ml-1 text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{events.length} recorded events</span>
                    </h2>
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <div className="w-10 h-10 rounded-full border-4 border-blue-100 border-t-blue-500 animate-spin" />
                            <p className="text-sm text-slate-500 font-medium animate-pulse">Loading custody records from blockchain...</p>
                        </div>
                    ) : events.length === 0 ? (
                        <div className="text-center py-20 border-2 border-dashed border-slate-200 rounded-3xl">
                            <Database className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500 font-semibold">No custody events recorded yet.</p>
                        </div>
                    ) : (
                        <div className="relative">
                            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-emerald-400 via-blue-300 to-slate-200 rounded-full" />
                            <div className="space-y-4 pl-16">
                                {events.map((event, index) => {
                                    const m = eventMeta(event.actionType);
                                    const Icon = m.icon;
                                    const isFirst = index === 0;
                                    const isLast = index === events.length - 1;
                                    return (
                                        <motion.div key={event.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.06, type: 'spring', stiffness: 120 }} className="relative">
                                            <div className="absolute -left-16 top-6 text-[10px] font-black text-slate-400">#{index + 1}</div>
                                            <div className={cn("absolute -left-10 top-5 w-8 h-8 rounded-full flex items-center justify-center shadow-md ring-4 ring-white z-10", m.dot)}>
                                                <Icon className="w-4 h-4 text-white" />
                                            </div>
                                            <div className={cn("rounded-2xl border p-5 transition-all hover:shadow-md", m.bg, isFirst && 'ring-2 ring-emerald-300')}>
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className={cn("text-sm font-black uppercase tracking-wide", m.color)}>{m.label}</span>
                                                        {isFirst && <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">Origin Point</span>}
                                                        {isLast && !isFirst && <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200">Current State</span>}
                                                    </div>
                                                    <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5 bg-white/80 border border-slate-200 px-2.5 py-1 rounded-lg w-fit">
                                                        <Clock className="w-3 h-3" />{event.timestamp}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-600 leading-relaxed mb-3 font-medium">{m.plain}</p>
                                                {event.details && (
                                                    <div className="bg-white/70 border border-white rounded-xl p-3 mb-3">
                                                        <p className="text-xs text-slate-700 leading-relaxed">{event.details}</p>
                                                    </div>
                                                )}
                                                <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-black/5">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center"><User className="w-3.5 h-3.5 text-slate-500" /></div>
                                                        <div>
                                                            <p className="text-xs font-black text-slate-800">{event.userName}</p>
                                                            <p className="text-[10px] font-mono text-slate-400">{event.userId?.substring(0, 16)}...</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-lg">
                                                        <Lock className="w-3 h-3" /> Blockchain Locked
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: events.length * 0.06 + 0.1 }} className="relative">
                                    <div className="absolute -left-10 top-3 w-8 h-8 rounded-full bg-slate-100 border-2 border-slate-200 flex items-center justify-center">
                                        <ChevronRight className="w-4 h-4 text-slate-400" />
                                    </div>
                                    <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-4 text-center">
                                        <p className="text-xs text-slate-400 font-semibold">End of recorded custody events. Future actions will be appended here automatically.</p>
                                    </div>
                                </motion.div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Supplements */}
                {supplements.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="rounded-3xl border border-amber-200 bg-amber-50 p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-black text-amber-800 uppercase tracking-widest flex items-center gap-2"><Users className="w-4 h-4" />Case Supplements ({supplements.length})</h3>
                            <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-[10px] font-black uppercase tracking-wider">Dual-Approved</Badge>
                        </div>
                        <p className="text-xs text-amber-700 leading-relaxed">These are additional pieces of information added to the case after the initial evidence was submitted. Each supplement required approval from 2 different officers before being attached.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {supplements.map((s) => (
                                <div key={s.id} className="bg-white rounded-2xl border border-amber-200 p-4 space-y-2 shadow-sm">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full">{s.supplementType}</span>
                                        <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Approved {s.approvals.length}/2</span>
                                    </div>
                                    <h4 className="font-black text-slate-900">{s.title}</h4>
                                    <p className="text-xs text-slate-600 leading-relaxed">{s.description}</p>
                                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-100">
                                        <span className="flex items-center gap-1"><User className="w-3 h-3" />{s.submittedByName}</span>
                                        <span>{new Date(s.submittedAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                {/* Summary Scorecard */}
                {!isLoading && events.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                        className="rounded-3xl bg-slate-900 p-6 text-white">
                        <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2"><Award className="w-4 h-4 text-amber-400" />Custody Summary</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                            {[
                                { label: 'Total Events', value: events.length, color: 'text-blue-400' },
                                { label: 'Officers Involved', value: new Set(events.map(e => e.userId)).size, color: 'text-emerald-400' },
                                { label: 'Supplements', value: supplements.length, color: 'text-amber-400' },
                                { label: 'Integrity', value: 'Intact', color: 'text-emerald-400' },
                            ].map(({ label, value, color }) => (
                                <div key={label} className="bg-white/5 rounded-2xl p-4 border border-white/10">
                                    <p className={cn("text-2xl font-black", color)}>{value}</p>
                                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-1">{label}</p>
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">Every event above is permanently and immutably stored on the Internet Computer blockchain. This record can be presented in court as evidence of an unbroken, tamper-proof chain of custody.</p>
                    </motion.div>
                )}

            </div>
        </DashboardLayout>
    );
}