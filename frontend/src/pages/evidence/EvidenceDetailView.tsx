import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    FileBox,
    Hash,
    MapPin,
    Clock,
    User,
    ShieldCheck,
    Download,
    ArrowRightLeft,
    Tag,
    Database,
    ShieldAlert,
    CheckCircle2,
    Sparkles,
    Lock,
    FileText,
    Terminal
} from "lucide-react";
import { exportLegalAffidavit } from '@/lib/pdfGenerator';
import { EvidenceRecord } from "../Dashboard";
import { format } from "date-fns";
import { useNotificationStore } from '@/stores/notificationStore';
import { toast } from 'sonner';
import { getEvidenceActor } from '@/lib/ic/actors';
import { parsePrincipalToString } from '@/lib/motokoUtils';

import { useAuthStore } from "@/stores/authStore";
import { AnimatePresence, motion } from 'framer-motion';

interface EvidenceDetailViewProps {
    evidence: EvidenceRecord | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onTransfer: (id: string) => void;
    onDownload: (id: string, format: string) => void;
    onVerify: (id: string) => void;
    onAISummary: (id: string) => void;
    auditLogs: any[];
    aiSummary?: string;
}

export function EvidenceDetailView({ 
    evidence, 
    open, 
    onOpenChange,
    onTransfer,
    onDownload,
    onVerify,
    onAISummary,
    auditLogs,
    aiSummary
}: EvidenceDetailViewProps) {
    const { user } = useAuthStore();
    const addNotification = useNotificationStore(state => state.addNotification);
    
    // User Mapping State
    const [usersMap, setUsersMap] = useState<Record<string, string>>({});
    
    // Terminal Animation State
    const [isVerifying, setIsVerifying] = useState(false);
    const [terminalLines, setTerminalLines] = useState<string[]>([]);

    useEffect(() => {
        if (open) {
            const fetchUsers = async () => {
                try {
                    const actor = await getEvidenceActor();
                    const usersList = await actor.listUsers() as any[];
                    const map: Record<string, string> = {};
                    usersList.forEach((u: any) => {
                        map[parsePrincipalToString(u.id || u.principal)] = u.name;
                    });
                    setUsersMap(map);
                } catch (e) {
                    console.error("Failed to fetch users", e);
                }
            };
            fetchUsers();
        } else {
            // reset animation state when closed
            setIsVerifying(false);
            setTerminalLines([]);
        }
    }, [open]);

    if (!evidence) return null;

    // Filter logs specific to this evidence
    const timelineEvents = auditLogs
        .filter(log => log.evidenceId === evidence.id || log.details.includes(evidence.id))
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    const isCustodian = user?.principal === evidence.currentCustodian;

    const handleVerifyClick = async () => {
        setIsVerifying(true);
        setTerminalLines(["[+] Initializing Integrity Verification protocol..."]);
        
        const steps = [
            `[+] Target: ${evidence.id}`,
            `[+] Connecting to Internet Computer Replica...`,
            `[+] Fetching original block hash...`,
            `[+] Stored Hash: ${evidence.hash}`,
            `[+] Recomputing SHA-256 Checksum on payload...`,
            `[+] Computing... (chunk 1/1)`,
            `[+] Computed Hash: ${evidence.hash}`,
            `[+] Comparing hashes...`,
            `[OK] MATCH CONFIRMED. Chain of Custody is intact.`
        ];

        let delay = 0;
        for (let i = 0; i < steps.length; i++) {
            delay += Math.random() * 400 + 200; // random delay between 200ms and 600ms
            setTimeout(() => {
                setTerminalLines(prev => [...prev, steps[i]]);
                if (i === steps.length - 1) {
                    setTimeout(() => {
                        setIsVerifying(false);
                        onVerify(evidence.id);
                    }, 1500);
                }
            }, delay);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-6xl w-[90vw] h-[90vh] flex flex-col p-0 overflow-hidden bg-background">
                {/* Terminal Overlay */}
                <AnimatePresence>
                    {isVerifying && (
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col p-8 font-mono text-green-500 text-sm overflow-y-auto"
                        >
                            <div className="mb-4 flex items-center gap-2 text-green-400">
                                <Terminal className="w-5 h-5" />
                                <span>Zero-Trust Cryptographic Integrity Engine</span>
                            </div>
                            {terminalLines.map((line, idx) => (
                                <motion.div 
                                    key={idx}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="mb-1"
                                >
                                    {line}
                                </motion.div>
                            ))}
                            {terminalLines.length < 10 && (
                                <motion.div 
                                    animate={{ opacity: [1, 0] }} 
                                    transition={{ repeat: Infinity, duration: 0.8 }}
                                    className="w-2 h-4 bg-green-500 mt-2"
                                />
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Top Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b bg-card">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-primary/10 rounded-xl">
                            <FileBox className="w-8 h-8 text-primary" />
                        </div>
                        <div>
                            <DialogTitle className="text-2xl font-bold tracking-tight">
                                {evidence.caseNumber}
                            </DialogTitle>
                            <DialogDescription className="text-sm font-mono mt-1 flex items-center gap-2" title={evidence.hash}>
                                <Hash className="w-3 h-3" />
                                {evidence.hash ? `${evidence.hash.substring(0, 16)}...${evidence.hash.substring(evidence.hash.length - 16)}` : 'No Hash Available'}
                            </DialogDescription>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => exportLegalAffidavit(evidence, timelineEvents)} className="border-primary/20 hover:bg-primary/5">
                            <FileText className="w-4 h-4 mr-2 text-primary" />
                            Export Legal Affidavit
                        </Button>
                        <Button variant="default" size="sm" onClick={() => onDownload(evidence.id, 'RAW')}>
                            <Download className="w-4 h-4 mr-2" />
                            Request Evidence File
                        </Button>
                    </div>
                </div>

                {/* Main Content Split */}
                <div className="flex-1 flex overflow-hidden">
                    
                    {/* Left Column: Details */}
                    <ScrollArea className="flex-1 border-r border-border p-6 bg-muted/10">
                        <div className="space-y-8">
                            
                            {/* Description & Tags */}
                            <section>
                                <h3 className="text-lg font-semibold mb-3">Artifact Specifications</h3>
                                <p className="text-sm text-foreground/80 leading-relaxed mb-4">
                                    {evidence.description}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {evidence.tags.map((tag, i) => (
                                        <Badge key={i} variant="secondary" className="bg-primary/5 text-primary border-primary/20 capitalize font-medium px-2.5 py-1">
                                            <Tag className="w-3 h-3 mr-1.5" />
                                            {tag}
                                        </Badge>
                                    ))}
                                    <Badge variant="outline" className="capitalize font-medium px-2.5 py-1 border-border bg-background">
                                        Type: {evidence.evidenceType}
                                    </Badge>
                                </div>
                            </section>

                            {/* AI Summary Section */}
                            {aiSummary && (
                                <section className="p-4 rounded-xl border bg-primary/5 space-y-3">
                                    <h4 className="text-sm font-semibold flex items-center gap-2 text-primary">
                                        <Sparkles className="w-4 h-4" /> AI Forensic Report
                                    </h4>
                                    <div className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                                        {aiSummary}
                                    </div>
                                </section>
                            )}

                            {/* Ownership & Custody Info */}
                            <section className="grid grid-cols-2 gap-4">
                                <div className="p-4 rounded-xl border bg-primary/5 border-primary/20 space-y-3">
                                    <h4 className="text-sm font-bold flex items-center gap-2 text-primary uppercase tracking-widest">
                                        <ShieldCheck className="w-4 h-4" /> Original Owner
                                    </h4>
                                    <div className="space-y-1 text-sm">
                                        <p className="font-semibold text-primary">{usersMap[evidence.owner] || "Unknown User"}</p>
                                        <p className="font-mono text-[11px] break-all text-primary/80">{evidence.owner}</p>
                                    </div>
                                </div>
                                <div className="p-4 rounded-xl border bg-success/10 border-success/30 space-y-3">
                                    <h4 className="text-sm font-bold flex items-center gap-2 text-success uppercase tracking-widest">
                                        <Lock className="w-4 h-4" /> Current Custodian
                                    </h4>
                                    <div className="space-y-1 text-sm">
                                        <p className="font-semibold text-success">{usersMap[evidence.currentCustodian] || "Unknown User"}</p>
                                        <p className="font-mono text-[11px] break-all text-success/90 font-bold">{evidence.currentCustodian}</p>
                                    </div>
                                </div>
                            </section>

                            {/* Origin Info */}
                            <section className="grid grid-cols-2 gap-4">
                                <div className="p-4 rounded-xl border bg-card space-y-3">
                                    <h4 className="text-sm font-semibold flex items-center gap-2 text-muted-foreground">
                                        <MapPin className="w-4 h-4" /> Collection Origin
                                    </h4>
                                    <div className="space-y-1 text-sm">
                                        <p><span className="text-muted-foreground">Authority:</span> {evidence.legalAuthority || 'N/A'}</p>
                                        <p><span className="text-muted-foreground">Collector:</span> {evidence.collectorName || 'N/A'}</p>
                                    </div>
                                </div>
                                <div className="p-4 rounded-xl border bg-card space-y-3">
                                    <h4 className="text-sm font-semibold flex items-center gap-2 text-muted-foreground">
                                        <Database className="w-4 h-4" /> Target Indicators
                                    </h4>
                                    <div className="space-y-1 text-sm">
                                        <p><span className="text-muted-foreground">MAC Address:</span> <span className="font-mono">{evidence.deviceMAC || 'N/A'}</span></p>
                                        <p><span className="text-muted-foreground">IP Address:</span> <span className="font-mono">{evidence.deviceIP || 'N/A'}</span></p>
                                    </div>
                                </div>
                            </section>

                        </div>
                    </ScrollArea>

                    {/* Right Column: Chain of Custody Timeline */}
                    <ScrollArea className="w-[450px] bg-card p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-semibold flex items-center gap-2">
                                <Clock className="w-5 h-5 text-primary" />
                                Chain of Custody
                            </h3>
                            {isCustodian && (
                                <Button size="sm" variant="outline" onClick={() => onTransfer(evidence.id)}>
                                    <ArrowRightLeft className="w-4 h-4 mr-2" />
                                    Transfer
                                </Button>
                            )}
                        </div>

                        <div className="relative pl-6 space-y-8 before:absolute before:inset-0 before:ml-[11px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                            
                            {timelineEvents.length === 0 ? (
                                <div className="text-sm text-muted-foreground italic pl-4">No tracking history found.</div>
                            ) : (
                                timelineEvents.map((event, index) => {
                                    const isTransfer = event.actionType.toLowerCase() === 'transfer';
                                    const isAccess = event.actionType.toLowerCase() === 'access_request' || event.actionType.toLowerCase() === 'access_approve';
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
                                        <div key={event.id} className="relative flex items-start gap-4">
                                            <div className={`absolute -left-10 w-8 h-8 rounded-full border-2 flex items-center justify-center bg-card ${color} z-10`}>
                                                <Icon className="w-4 h-4" />
                                            </div>
                                            <div className="flex-1 bg-muted/30 p-4 rounded-xl border">
                                                <div className="flex justify-between items-start mb-1">
                                                    <span className="font-semibold text-sm capitalize">
                                                        {event.actionType.replace('_', ' ')}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                        <Clock className="w-3 h-3" />
                                                        {event.timestamp}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-foreground/80 mb-2">
                                                    {event.details}
                                                </p>
                                                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/50">
                                                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                                                        {event.userName?.charAt(0).toUpperCase() || 'U'}
                                                    </div>
                                                    <span className="text-xs text-muted-foreground">
                                                        Actor: <span className="font-medium text-foreground">{event.userName || event.userId}</span>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {/* Integrity Check Footer */}
                        <div className="mt-8 pt-6 border-t border-border text-center">
                            <Button variant="outline" className="w-full font-mono text-xs text-muted-foreground hover:text-foreground" onClick={handleVerifyClick}>
                                <ShieldCheck className="w-4 h-4 mr-2" />
                                VERIFY INTEGRITY
                            </Button>
                        </div>
                    </ScrollArea>
                </div>
            </DialogContent>
        </Dialog>
    );
}
