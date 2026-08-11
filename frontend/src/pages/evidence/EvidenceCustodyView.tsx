import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock, ShieldCheck, ArrowRightLeft, CheckCircle2, FileBox } from 'lucide-react';
import { getEvidenceActor, getAuditActor } from '@/lib/ic/actors';
import { parseMotokoTimestamp, unwrapMotokoOptional, parsePrincipalToString } from '@/lib/motokoUtils';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

export default function EvidenceCustodyView() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [events, setEvents] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadTimeline = async () => {
            if (!id) return;
            try {
                const auditActor = await getAuditActor();
                const rawLogs = await auditActor.getAuditLogs([], [], []) as any[];
                
                const filteredLogs = rawLogs.filter(log => unwrapMotokoOptional(log.evidenceId) === id);

                const normalizedLogs = filteredLogs.map(log => ({
                    id: log.id.toString(),
                    actionType: log.eventType || 'Unknown',
                    userId: parsePrincipalToString(log.userId),
                    userName: parsePrincipalToString(log.userId), // simplified, actual user name requires user map
                    details: log.details,
                    timestamp: format(parseMotokoTimestamp(log.timestamp)!, 'PP pp'),
                    rawTimestamp: parseMotokoTimestamp(log.timestamp)?.getTime() || 0
                }));
                
                normalizedLogs.sort((a, b) => b.rawTimestamp - a.rawTimestamp);
                setEvents(normalizedLogs);
            } catch (err) {
                console.error(err);
                toast.error("Failed to load chain of custody");
            } finally {
                setIsLoading(false);
            }
        };
        
        loadTimeline();
    }, [id]);

    return (
        <DashboardLayout>
            <div className="max-w-4xl mx-auto p-6 space-y-8">
                <div className="flex items-center gap-4 border-b pb-6">
                    <Button variant="ghost" onClick={() => navigate(-1)} className="rounded-full w-10 h-10 p-0">
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Chain of Custody</h1>
                        <p className="text-muted-foreground flex items-center gap-2 mt-1">
                            <FileBox className="w-4 h-4" /> Evidence ID: {id}
                        </p>
                    </div>
                </div>

                <div className="bg-card border rounded-xl p-8 shadow-sm">
                    {isLoading ? (
                        <div className="flex justify-center p-12">
                            <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                        </div>
                    ) : (
                        <div className="relative pl-6 space-y-8 before:absolute before:inset-0 before:ml-[11px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                            {events.length === 0 ? (
                                <div className="text-center text-muted-foreground italic py-12">No tracking history found.</div>
                            ) : (
                                events.map((event, index) => {
                                    const isTransfer = event.actionType.toLowerCase() === 'transfer';
                                    const isAccess = event.actionType.toLowerCase() === 'access_request' || event.actionType.toLowerCase() === 'access_approve' || event.actionType.toLowerCase() === 'download_requested' || event.actionType.toLowerCase() === 'custody_requested';
                                    const isCreation = event.actionType.toLowerCase() === 'create';
                                    
                                    let Icon = CheckCircle2;
                                    let color = "text-muted-foreground bg-background border-border";
                                    
                                    if (isCreation) {
                                        Icon = FileBox;
                                        color = "text-primary bg-primary/10 border-primary/20";
                                    } else if (isTransfer) {
                                        Icon = ArrowRightLeft;
                                        color = "text-blue-500 bg-blue-500/10 border-blue-500/20";
                                    } else if (isAccess) {
                                        Icon = ShieldCheck;
                                        color = "text-amber-500 bg-amber-500/10 border-amber-500/20";
                                    }

                                    return (
                                        <motion.div 
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: index * 0.1 }}
                                            key={event.id} 
                                            className="relative flex items-start gap-4"
                                        >
                                            <div className={`absolute -left-10 w-8 h-8 rounded-full border-2 flex items-center justify-center bg-card ${color} z-10`}>
                                                <Icon className="w-4 h-4" />
                                            </div>
                                            <div className="flex-1 bg-muted/30 p-5 rounded-2xl border hover:shadow-md transition-shadow">
                                                <div className="flex justify-between items-start mb-2">
                                                    <span className="font-bold text-lg capitalize">
                                                        {event.actionType.replace('_', ' ')}
                                                    </span>
                                                    <span className="text-sm font-semibold text-muted-foreground flex items-center gap-1 bg-background px-3 py-1 rounded-full border">
                                                        <Clock className="w-3 h-3" />
                                                        {event.timestamp}
                                                    </span>
                                                </div>
                                                <p className="text-foreground/80 mb-4 whitespace-pre-wrap leading-relaxed">
                                                    {event.details}
                                                </p>
                                                <div className="flex items-center gap-3 mt-4 pt-4 border-t border-border/50">
                                                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                                                        {event.userName?.charAt(0).toUpperCase() || 'U'}
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-bold uppercase text-muted-foreground tracking-wider mb-0.5">Actor</p>
                                                        <p className="text-sm font-medium text-foreground">{event.userName || event.userId}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    );
                                })
                            )}
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
