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
    Sparkles,
    MessageSquare,
    Send,
    User,
    Database,
    Shield,
    ChevronDown,
    ChevronUp,
    Bot,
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
import { chatWithEvidence } from "@/lib/gemini";
import { toast } from "sonner";

import { useAuthStore } from "@/stores/authStore";
import { EvidenceRecord } from "./Evidence";

interface EvidenceCardProps {
    evidence: EvidenceRecord;
    onVerify: (id: string) => void;
    onTransfer: (id: string) => void;
    onUpdateStorage: (id: string) => void;
    onSetDisposition: (id: string) => void;
    onDownload: (id: string, format: "JSON" | "PDF" | "ZIP" | "RAW") => void;
    onShowQR: (id: string) => void;
    onAISummary: (id: string) => void;
    onViewDetail: (id: string) => void;
    onRequestDeletion: (id: string) => void;
    onConfirmDeletion: (id: string) => void;
    onRejectDeletion: (id: string) => void;
    onRequestCustody: (id: string) => void;
    onViewCustodyRequests: (id: string) => void;
    aiSummary?: string;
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
    onUpdateStorage,
    onSetDisposition,
    onDownload,
    onShowQR,
    onAISummary,
    onViewDetail,
    onRequestDeletion,
    onConfirmDeletion,
    onRejectDeletion,
    onRequestCustody,
    onViewCustodyRequests,
    aiSummary,
}: EvidenceCardProps) {
    const { user } = useAuthStore();
    const isCurrentUserCustodian = user?.principal === evidence.currentCustodian;
    const isCurrentUserCreator = user?.principal === evidence.owner;
    
    const [isChatOpen, setIsChatOpen] = React.useState(false);
    const [chatInput, setChatInput] = React.useState("");
    const [messages, setMessages] = React.useState<{ role: 'user' | 'model', text: string }[]>([]);
    const [isTyping, setIsTyping] = React.useState(false);
    const scrollRef = React.useRef<HTMLDivElement>(null);

    const isDispositionActive = status === "Active";

    const handleSendMessage = async () => {
        if (!chatInput.trim() || isTyping) return;

        const userMsg = chatInput.trim();
        setChatInput("");
        setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
        setIsTyping(true);

        try {
            const history = messages.map(m => ({
                role: m.role,
                parts: [{ text: m.text }]
            }));

            const response = await chatWithEvidence(userMsg, history, evidence);
            setMessages(prev => [...prev, { role: 'model', text: response }]);
        } catch (err) {
            console.error('[Forensic AI] Consultation Error:', err);
            const errMsg = err instanceof Error ? err.message : String(err);

            let displayError = "SYSTEM ERROR: The AI Forensic Consultant is currently offline.";

            if (errMsg.includes('API key is missing')) {
                toast.error("AI Configuration Error", {
                    description: "Gemini API key is missing. Please add VITE_GEMINI_API_KEY to your .env.local and restart the server.",
                    duration: 6000
                });
                displayError = "SYSTEM ERROR: Gemini API key is missing in environment configuration.";
            } else if (errMsg.includes('AI Chat Failed')) {
                // Extracts the status and message from the error thrown in gemini.ts
                const detail = errMsg.split('AI Chat Failed: ')[1] || errMsg;
                toast.error("AI Forensic Analysis Failed", {
                    description: detail,
                    duration: 5000
                });
                displayError = `FORENSIC API ERROR: ${detail}`;
            } else {
                toast.error("AI Consultant unreachable", {
                    description: "Check your network connection or API quota.",
                });
                displayError = `NETWORK ERROR: ${errMsg}`;
            }

            setMessages(prev => [...prev, {
                role: 'model',
                text: displayError
            }]);
        } finally {
            setIsTyping(false);
        }
    };

    React.useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    return (
        <motion.div
            layout
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="group relative rounded-[2rem] bg-card border border-border/40 hover:border-primary/50 hover:shadow-[0_15px_40px_rgba(0,0,0,0.15)] transition-all duration-500 overflow-hidden flex flex-col"
        >
            {/* Glossy Overlay Effect & Vibrant Hover Accent */}
            <div className="absolute inset-0 bg-gradient-to-r from-white/5 via-transparent to-transparent pointer-events-none" />
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/20 rounded-full blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-purple-500/10 rounded-full blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

            <div className="flex flex-col lg:flex-row min-h-[160px]">
                {/* Left Side: Identity & Protocol */}
                <div className="w-full lg:w-[240px] px-6 py-6 border-b lg:border-b-0 lg:border-r border-border/30 bg-muted/10 backdrop-blur-md flex flex-col justify-between">
                    <div className="flex items-center lg:items-start gap-4 lg:flex-col lg:gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center border border-primary/10 shadow-inner group-hover:bg-primary/10 transition-all duration-500">
                            <FileBox className="w-6 h-6 text-primary" />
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
                <div className="flex-1 p-6 flex flex-col justify-between">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                        <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-bold text-foreground leading-tight tracking-tight mb-2 group-hover:text-primary transition-colors duration-300 flex items-center gap-3">
                                Case File: {evidence.caseNumber}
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
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-9 px-4 text-[10px] font-black uppercase tracking-widest rounded-xl border-border/40 hover:bg-primary/5 hover:text-primary transition-all shadow-sm"
                                onClick={() => onAISummary(evidence.id)}
                            >
                                <Sparkles className="w-3.5 h-3.5 mr-2" />
                                Report
                            </Button>

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-muted/50 transition-colors">
                                        <MoreVertical className="w-5 h-5" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-60 rounded-2xl border-border/40 shadow-2xl backdrop-blur-xl">
                                    <DropdownMenuLabel className="text-xs text-muted-foreground font-bold uppercase tracking-widest px-4 py-3">Operations</DropdownMenuLabel>
                                    <DropdownMenuSeparator className="bg-border/30" />
                                    
                                    {isCurrentUserCustodian && evidence.deletionRequestedBy && (
                                        <>
                                            <DropdownMenuItem onClick={() => onConfirmDeletion(evidence.id)} className="rounded-xl mx-1 py-2.5 focus:bg-destructive/10 transition-colors cursor-pointer text-destructive">
                                                <CheckCircle2 className="mr-3 h-4 w-4" />
                                                <span className="text-sm font-bold">Confirm Deletion</span>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => onRejectDeletion(evidence.id)} className="rounded-xl mx-1 py-2.5 focus:bg-muted transition-colors cursor-pointer text-muted-foreground">
                                                <AlertCircle className="mr-3 h-4 w-4" />
                                                <span className="text-sm font-semibold">Reject Deletion</span>
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator className="bg-border/30" />
                                        </>
                                    )}

                                    <DropdownMenuItem onClick={() => onVerify(evidence.id)} className="rounded-xl mx-1 py-2.5 focus:bg-primary/5 transition-colors cursor-pointer">
                                        <ShieldCheck className="mr-3 h-4 w-4 text-primary" />
                                        <span className="text-sm font-semibold">Verify Integrity</span>
                                    </DropdownMenuItem>

                                    {isCurrentUserCustodian ? (
                                        <>
                                            <DropdownMenuItem onClick={() => onTransfer(evidence.id)} className="rounded-xl mx-1 py-2.5 focus:bg-blue-500/5 transition-colors cursor-pointer">
                                                <ArrowRightLeft className="mr-3 h-4 w-4 text-blue-500" />
                                                <span className="text-sm font-semibold">Transfer Custody</span>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => onViewCustodyRequests(evidence.id)} className="rounded-xl mx-1 py-2.5 focus:bg-blue-500/5 transition-colors cursor-pointer">
                                                <MoreVertical className="mr-3 h-4 w-4 text-blue-500" />
                                                <span className="text-sm font-semibold">View Custody Requests</span>
                                            </DropdownMenuItem>
                                        </>
                                    ) : (
                                        <DropdownMenuItem onClick={() => onRequestCustody(evidence.id)} className="rounded-xl mx-1 py-2.5 focus:bg-blue-500/5 transition-colors cursor-pointer">
                                            <ArrowRightLeft className="mr-3 h-4 w-4 text-blue-500" />
                                            <span className="text-sm font-semibold">Request Custody</span>
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem onClick={() => onUpdateStorage(evidence.id)} className="rounded-xl mx-1 py-2.5 focus:bg-orange-500/5 transition-colors cursor-pointer">
                                        <Package className="mr-3 h-4 w-4 text-orange-500" />
                                        <span className="text-sm font-semibold">Update Storage</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => onSetDisposition(evidence.id)} className="rounded-xl mx-1 py-2.5 focus:bg-destructive/5 transition-colors cursor-pointer">
                                        <Archive className="mr-3 h-4 w-4 text-destructive" />
                                        <span className="text-sm font-semibold">Set Disposition</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator className="bg-border/30" />
                                    <DropdownMenuItem onClick={() => onShowQR(evidence.id)} className="rounded-xl mx-1 py-2.5 cursor-pointer">
                                        <Share2 className="mr-3 h-4 w-4 text-muted-foreground" />
                                        <span className="text-sm font-semibold">Label & Sharing</span>
                                    </DropdownMenuItem>
                                    
                                    {/* Request Deletion for Creator */}
                                    {isCurrentUserCreator && !evidence.deletionRequestedBy && (
                                        <>
                                            <DropdownMenuSeparator className="bg-border/30" />
                                            <DropdownMenuItem onClick={() => onRequestDeletion(evidence.id)} className="rounded-xl mx-1 py-2.5 focus:bg-red-500/10 transition-colors cursor-pointer text-red-500">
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
                                <MapPin className="w-4 h-4 text-primary/40" />
                                <div className="flex flex-col">
                                    <span className="text-[9px] text-muted-foreground uppercase font-black tracking-widest">Location</span>
                                    <span className="text-[11px] font-bold text-foreground">{evidence.storageLocation || "N/A"}</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <History className="w-4 h-4 text-primary/40" />
                                <div className="flex flex-col">
                                    <span className="text-[9px] text-muted-foreground uppercase font-black tracking-widest">Custodian</span>
                                    <span className="text-[11px] font-mono font-medium text-foreground/70">{evidence.currentCustodian.slice(0, 10)}...</span>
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
                                variant="default"
                                size="sm"
                                className="h-8 text-[10px] uppercase font-bold tracking-widest rounded-lg shadow-sm"
                                onClick={() => onViewDetail(evidence.id)}
                            >
                                View Tracking
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-9 px-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary hover:bg-primary/5 gap-2 rounded-xl"
                                onClick={() => onDownload(evidence.id, "RAW")}
                            >
                                <Download className="w-3.5 h-3.5" />
                                Retrieve
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className={cn(
                                    "h-9 px-4 text-[10px] font-black uppercase tracking-widest gap-2 rounded-xl transition-all",
                                    isChatOpen ? "text-primary bg-primary/5" : "text-muted-foreground hover:text-primary hover:bg-primary/5"
                                )}
                                onClick={() => setIsChatOpen(!isChatOpen)}
                            >
                                <MessageSquare className="w-3.5 h-3.5" />
                                Consult
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* AI Interaction Layer */}
            <AnimatePresence>
                {(aiSummary || isChatOpen) && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="border-t border-border/10 bg-muted/5"
                    >
                        <div className="p-4 lg:px-8 lg:py-6">
                            <div className="rounded-2xl bg-primary/[0.03] border border-primary/10 backdrop-blur-sm relative overflow-hidden">
                                <button
                                    onClick={() => setIsChatOpen(!isChatOpen)}
                                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-primary/5 transition-colors"
                                >
                                    <div className="flex items-center gap-2">
                                        <Sparkles className="w-4 h-4 text-primary" />
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                                            AI Forensic Interactive Consulting
                                        </span>
                                    </div>
                                    {isChatOpen ? <ChevronUp className="w-4 h-4 text-primary/50" /> : <ChevronDown className="w-4 h-4 text-primary/50" />}
                                </button>

                                <AnimatePresence>
                                    {isChatOpen ? (
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="p-4 pt-0 space-y-4"
                                        >
                                            <div
                                                ref={scrollRef}
                                                className="max-h-[250px] overflow-y-auto pr-2 space-y-3 scrollbar-thin scrollbar-thumb-primary/10"
                                            >
                                                {messages.length === 0 && (
                                                    <div className="py-10 text-center space-y-2">
                                                        <div className="w-10 h-10 rounded-full bg-primary/5 flex items-center justify-center mx-auto mb-4 border border-primary/10">
                                                            <Bot className="w-5 h-5 text-primary" />
                                                        </div>
                                                        <p className="text-xs font-bold text-foreground/80">Authorized Forensic Analysis Active</p>
                                                        <p className="text-[11px] text-muted-foreground max-w-[200px] mx-auto italic font-medium leading-tight">Ask specific questions about this evidence, origin, or custodial history.</p>
                                                    </div>
                                                )}
                                                {messages.map((m, i) => (
                                                    <div
                                                        key={i}
                                                        className={cn(
                                                            "flex gap-3 max-w-[90%]",
                                                            m.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                                                        )}
                                                    >
                                                        <div className={cn(
                                                            "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border shadow-sm",
                                                            m.role === 'user' ? "bg-background border-border" : "bg-primary/20 border-primary/30"
                                                        )}>
                                                            {m.role === 'user' ? <User className="w-4 h-4 text-muted-foreground" /> : <Bot className="w-4 h-4 text-primary" />}
                                                        </div>
                                                        <div className={cn(
                                                            "px-4 py-3 rounded-2xl text-[12px] font-medium leading-relaxed shadow-sm",
                                                            m.role === 'user' ? "bg-muted text-foreground rounded-tr-none" : "bg-background text-foreground border border-primary/10 rounded-tl-none"
                                                        )}>
                                                            {m.text}
                                                        </div>
                                                    </div>
                                                ))}
                                                {isTyping && (
                                                    <div className="flex gap-3 mr-auto items-center">
                                                        <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center animate-bounce">
                                                            <Bot className="w-4 h-4 text-primary" />
                                                        </div>
                                                        <div className="px-3 py-1.5 rounded-full bg-primary/5 text-primary text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                                                            Thinking... <span className="flex gap-1"><span className="w-1 h-1 bg-primary rounded-full animate-ping" /><span className="w-1 h-1 bg-primary rounded-full animate-ping delay-75" /><span className="w-1 h-1 bg-primary rounded-full animate-ping delay-150" /></span>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="relative group/input">
                                                <input
                                                    type="text"
                                                    value={chatInput}
                                                    onChange={(e) => setChatInput(e.target.value)}
                                                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                                    placeholder="Inquire with Forensic AI..."
                                                    className="w-full bg-background border border-border/50 rounded-2xl px-5 py-3 text-[12px] pr-12 outline-none focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all shadow-inner"
                                                />
                                                <button
                                                    onClick={handleSendMessage}
                                                    disabled={!chatInput.trim() || isTyping}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-primary/40 hover:text-primary disabled:opacity-30 transition-all"
                                                >
                                                    <Send className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </motion.div>
                                    ) : (
                                        <div className="px-6 py-4">
                                            <p className="text-[12px] text-foreground/80 leading-relaxed font-semibold italic flex items-center gap-3">
                                                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                                                {aiSummary || "Analysis ready. Click to expand full forensic report and interactive mode."}
                                            </p>
                                        </div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Visual Edge Accent */}
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary/0 group-hover:bg-primary/80 transition-all duration-500 shadow-[2px_0_20px_rgba(var(--primary),0.5)]" />

        </motion.div>
    );
}
