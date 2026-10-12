import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FileBox,
    MoreVertical,
    ShieldCheck,
    Download,
    Share2,
    Trash2,
    ExternalLink,
    History,
    Tag,
    MapPin,
    Clock,
    Briefcase,
    FileSearch,
    CheckCircle2,
    AlertCircle,
    Archive,
    ArrowRightLeft,
    Package,
    Database,
    Shield,
    ChevronDown,
    ChevronUp,
    Camera,
    Image as ImageIcon
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import { useAuthStore } from "@/stores/authStore";
import { EvidenceRecord } from "./Evidence";
import { getCrimeScenePhotos, fetchAndSyncCrimeScenePhotos } from "@/lib/photoStorage";
import { getSupplementsForEvidence } from "@/lib/supplementStorage";
import { PlusCircle, Users } from "lucide-react";

interface EvidenceCardProps {
    evidence: EvidenceRecord;
    onVerify: (id: string) => void;
    onTransfer: (id: string) => void;
    onSetDisposition: (id: string) => void;
    onDownload: (id: string, format: "JSON" | "PDF" | "ZIP" | "RAW") => void;
    onShowQR: (id: string) => void;
    onViewDetail: (id: string) => void;
    onRequestDeletion: (id: string) => void;
    onConfirmDeletion: (id: string) => void;
    onRejectDeletion: (id: string) => void;
    onRequestCustody: (id: string) => void;
    onViewCustodyRequests: (id: string) => void;
    onProposeSupplement?: (evidence: EvidenceRecord) => void;
}

const formatRelativeTime = (ts: string | Date | null | undefined) => {
    if (!ts) return "Unknown";
    let ms: number;
    try {
        ms = new Date(ts).getTime();
    } catch {
        return String(ts);
    }

    const now = Date.now();
    const diff = now - ms;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
};

export function EvidenceCard({
    evidence,
    onVerify,
    onTransfer,
    onSetDisposition,
    onDownload,
    onShowQR,
    onViewDetail,
    onRequestDeletion,
    onConfirmDeletion,
    onRejectDeletion,
    onRequestCustody,
    onViewCustodyRequests,
    onProposeSupplement,
}: EvidenceCardProps) {
    const { user } = useAuthStore();
    const isCurrentUserCustodian = user?.principal === evidence.currentCustodian;
    const isCurrentUserCreator = user?.principal === evidence.owner;
    
    // Check attached Crime Scene Photos & Supplements
    const [attachedPhotos, setAttachedPhotos] = React.useState(() => getCrimeScenePhotos(evidence.id));
    React.useEffect(() => {
        const local = getCrimeScenePhotos(evidence.id);
        setAttachedPhotos(local);
        if (local.length === 0) {
            fetchAndSyncCrimeScenePhotos(evidence.id).then(synced => {
                if (synced && synced.length > 0) {
                    setAttachedPhotos(synced);
                }
            });
        }
    }, [evidence.id]);
    const photoCount = attachedPhotos.length;

    const committedSupplements = React.useMemo(() => getSupplementsForEvidence(evidence.id).filter(s => s.status === 'Approved'), [evidence.id]);
    const supplementCount = committedSupplements.length;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="group relative rounded-[2rem] bg-card border border-border/40 hover:border-primary/50 hover:shadow-[0_15px_40px_rgba(0,0,0,0.15)] transition-all duration-500 overflow-hidden flex flex-col cursor-pointer"
            onClick={() => onViewDetail(evidence.id)}
        >
            {/* Glossy Overlay Effect & Vibrant Hover Accent */}
            <div className="absolute inset-0 bg-gradient-to-r from-white/5 via-transparent to-transparent pointer-events-none" />
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/20 rounded-full blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-purple-500/10 rounded-full blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

            <div className="flex flex-col lg:flex-row min-h-[100px]">
                {/* Left Side: Identity & Protocol */}
                <div className="w-full lg:w-[220px] px-4 py-4 border-b lg:border-b-0 lg:border-r border-border/30 bg-muted/10 backdrop-blur-md flex flex-col justify-between">
                    <div className="flex items-center lg:items-start gap-4 lg:flex-col lg:gap-2">
                        <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center border border-primary/10 shadow-inner group-hover:bg-primary/10 transition-all duration-500">
                            {photoCount > 0 ? (
                                <Camera className="w-6 h-6 text-amber-500" />
                            ) : (
                                <FileBox className="w-6 h-6 text-primary" />
                            )}
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-[11px] font-mono font-bold text-primary/80 tracking-widest uppercase">{evidence.id}</span>
                                <Badge variant="outline" className={cn(
                                    "text-[9px] py-0 h-4.5 font-bold uppercase tracking-tighter border-0 rounded-full px-2 backdrop-blur-md",
                                    evidence.dispositionStatus === "Active" ? "bg-success/20 text-success shadow-[0_0_10px_rgba(16,185,129,0.2)]" : "bg-muted/50 text-muted-foreground"
                                )}>
                                    {evidence.dispositionStatus}
                                </Badge>
                            </div>
                            <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">
                                {evidence.evidenceType} Protocol
                            </p>
                        </div>
                    </div>

                    <div className="hidden lg:block pt-4">
                        <p className="text-[11px] font-bold text-muted-foreground/60 tracking-widest uppercase flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5" />
                            {formatRelativeTime(evidence.createdAt)}
                        </p>
                    </div>
                </div>

                {/* Main Content Area: Landscape */}
                <div className="flex-1 p-4 flex flex-col justify-between">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-bold text-foreground leading-tight tracking-tight mb-2 group-hover:text-primary transition-colors duration-300 flex flex-wrap items-center gap-3">
                                Case File: {evidence.caseNumber}
                                {photoCount > 0 && (
                                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] font-bold flex items-center gap-1 py-0.5">
                                        <Camera className="w-3 h-3 text-amber-500" />
                                        {photoCount} Crime Scene {photoCount === 1 ? 'Photo' : 'Photos'}
                                    </Badge>
                                )}
                                {supplementCount > 0 && (
                                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-bold flex items-center gap-1 py-0.5">
                                        <Users className="w-3 h-3 text-emerald-500" />
                                        {supplementCount} Approved {supplementCount === 1 ? 'Amendment' : 'Amendments'}
                                    </Badge>
                                )}
                                {evidence.deletionRequestedBy && (
                                    <Badge variant="destructive" className="animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.4)]">
                                        Pending Deletion
                                    </Badge>
                                )}
                            </h3>
                            {/* Clamped Description */}
                            <p className="text-[13px] text-muted-foreground leading-relaxed line-clamp-2 mb-4 font-medium opacity-80">
                                {evidence.description}
                            </p>
                            <div className="flex items-center gap-4 text-[11px] font-bold text-muted-foreground/50 uppercase tracking-widest">
                                <span className="flex items-center gap-1.5"><Database className="w-3.5 h-3.5" /> Immutable Storage</span>
                                <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> Verified Integrity</span>
                            </div>
                        </div>

                        {/* Top Right Actions */}
                        <div className="flex items-center gap-2 shrink-0">
                            {onProposeSupplement && (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 text-xs font-bold border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 gap-1 rounded-xl"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onProposeSupplement(evidence);
                                    }}
                                >
                                    <PlusCircle className="w-3.5 h-3.5 text-amber-500" />
                                    Add Case Supplement
                                </Button>
                            )}

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-muted/50 transition-colors" onClick={(e) => e.stopPropagation()}>
                                        <MoreVertical className="w-5 h-5" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-60 rounded-2xl border-border/40 shadow-2xl backdrop-blur-xl">
                                    <DropdownMenuLabel className="text-xs text-muted-foreground font-bold uppercase tracking-widest px-4 py-3">Operations</DropdownMenuLabel>
                                    <DropdownMenuSeparator className="bg-border/30" />

                                    {onProposeSupplement && (
                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onProposeSupplement(evidence); }} className="rounded-xl mx-1 py-2.5 focus:bg-amber-500/5 transition-colors cursor-pointer text-amber-600 dark:text-amber-400 font-bold">
                                            <PlusCircle className="mr-3 h-4 w-4 text-amber-500" />
                                            <span>Propose Case Supplement</span>
                                        </DropdownMenuItem>
                                    )}
                                    
                                    {isCurrentUserCustodian && evidence.deletionRequestedBy && (
                                        <>
                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onConfirmDeletion(evidence.id); }} className="rounded-xl mx-1 py-2.5 focus:bg-destructive/10 transition-colors cursor-pointer text-destructive">
                                                <CheckCircle2 className="mr-3 h-4 w-4" />
                                                <span className="text-sm font-bold">Confirm Deletion</span>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onRejectDeletion(evidence.id); }} className="rounded-xl mx-1 py-2.5 focus:bg-muted transition-colors cursor-pointer text-muted-foreground">
                                                <AlertCircle className="mr-3 h-4 w-4" />
                                                <span className="text-sm font-semibold">Reject Deletion</span>
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator className="bg-border/30" />
                                        </>
                                    )}

                                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onVerify(evidence.id); }} className="rounded-xl mx-1 py-2.5 focus:bg-primary/5 transition-colors cursor-pointer">
                                        <ShieldCheck className="mr-3 h-4 w-4 text-primary" />
                                        <span className="text-sm font-semibold">Verify Integrity</span>
                                    </DropdownMenuItem>

                                    {isCurrentUserCustodian ? (
                                        <>
                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onTransfer(evidence.id); }} className="rounded-xl mx-1 py-2.5 focus:bg-blue-500/5 transition-colors cursor-pointer">
                                                <ArrowRightLeft className="mr-3 h-4 w-4 text-blue-500" />
                                                <span className="text-sm font-semibold">Transfer Custody</span>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onViewCustodyRequests(evidence.id); }} className="rounded-xl mx-1 py-2.5 focus:bg-blue-500/5 transition-colors cursor-pointer">
                                                <MoreVertical className="mr-3 h-4 w-4 text-blue-500" />
                                                <span className="text-sm font-semibold">View Custody Requests</span>
                                            </DropdownMenuItem>
                                        </>
                                    ) : (
                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onRequestCustody(evidence.id); }} className="rounded-xl mx-1 py-2.5 focus:bg-blue-500/5 transition-colors cursor-pointer">
                                            <ArrowRightLeft className="mr-3 h-4 w-4 text-blue-500" />
                                            <span className="text-sm font-semibold">Request Custody</span>
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onSetDisposition(evidence.id); }} className="rounded-xl mx-1 py-2.5 focus:bg-destructive/5 transition-colors cursor-pointer">
                                        <Archive className="mr-3 h-4 w-4 text-destructive" />
                                        <span className="text-sm font-semibold">Set Disposition</span>
                                    </DropdownMenuItem>

                                    {/* Request Deletion for Creator */}
                                    {isCurrentUserCreator && !evidence.deletionRequestedBy && (
                                        <>
                                            <DropdownMenuSeparator className="bg-border/30" />
                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onRequestDeletion(evidence.id); }} className="rounded-xl mx-1 py-2.5 focus:bg-red-500/10 transition-colors cursor-pointer text-red-500">
                                                <Trash2 className="mr-3 h-4 w-4" />
                                                <span className="text-sm font-semibold">Request Deletion</span>
                                            </DropdownMenuItem>
                                        </>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-4 border-t border-border/10">
                        {/* Technical Specs: Row style */}
                        <div className="flex flex-wrap items-center gap-6">

                            <div className="flex items-center gap-2">
                                <History className="w-4 h-4 text-primary/40" />
                                <div className="flex flex-col">
                                    <span className="text-[9px] text-muted-foreground uppercase font-black tracking-widest">Custodian</span>
                                    <span className="text-[11px] font-mono font-medium text-foreground/70">{evidence.currentCustodian?.slice(0, 10) || 'Unknown'}...</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Tag className="w-4 h-4 text-primary/40" />
                                <div className="flex items-center gap-1.5 overflow-hidden max-w-[200px]">
                                    {evidence.tags && evidence.tags.length > 0 ? (
                                        evidence.tags.slice(0, 2).map((tag: string) => (
                                            <span key={tag} className="px-2 py-1 rounded-md bg-muted/40 text-[9px] font-black uppercase tracking-tighter text-muted-foreground border border-border/20">{tag}</span>
                                        ))
                                    ) : (
                                        <span className="text-[10px] text-muted-foreground/30 font-medium">UNTREATED</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Consulting Buttons */}
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-9 px-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary hover:bg-primary/5 gap-2 rounded-xl"
                                onClick={(e) => { e.stopPropagation(); onDownload(evidence.id, "RAW"); }}
                            >
                                <Download className="w-3.5 h-3.5" />
                                Retrieve
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Visual Edge Accent */}
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary/0 group-hover:bg-primary/80 transition-all duration-500 shadow-[2px_0_20px_rgba(var(--primary),0.5)]" />

        </motion.div>
    );
}
