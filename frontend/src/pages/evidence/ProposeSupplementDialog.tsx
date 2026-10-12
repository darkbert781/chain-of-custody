import React, { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
    PlusCircle,
    FileText,
    Camera,
    FileUp,
    ShieldCheck,
    Users,
    UploadCloud,
    Loader2,
    CheckCircle2,
    X
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
import { useNotificationStore } from '@/stores/notificationStore';
import { createCaseSupplement, CaseSupplement } from '@/lib/supplementStorage';
import { fileToDataUrl, computeFileHash } from '@/lib/photoStorage';

interface ProposeSupplementDialogProps {
    evidenceId: string;
    caseNumber: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
}

export function ProposeSupplementDialog({
    evidenceId,
    caseNumber,
    open,
    onOpenChange,
    onSuccess
}: ProposeSupplementDialogProps) {
    const { user } = useAuthStore();
    const addNotification = useNotificationStore(state => state.addNotification);

    const [supplementType, setSupplementType] = useState<'File' | 'CrimeScenePhoto' | 'ForensicNote'>('File');
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !description.trim()) {
            toast.error("Please enter a title and description for the supplement.");
            return;
        }

        if ((supplementType === 'File' || supplementType === 'CrimeScenePhoto') && !file) {
            toast.error("Please select a file or image to attach.");
            return;
        }

        setIsLoading(true);
        try {
            let fileHash: string | undefined = undefined;
            let fileSize: number | undefined = undefined;
            let mimeType: string | undefined = undefined;
            let fileDataUrl: string | undefined = undefined;
            let photoDataUrl: string | undefined = undefined;

            if (file) {
                fileHash = await computeFileHash(file);
                fileSize = file.size;
                mimeType = file.type || 'application/octet-stream';
                const dataUrl = await fileToDataUrl(file);

                if (supplementType === 'CrimeScenePhoto') {
                    photoDataUrl = dataUrl;
                } else {
                    fileDataUrl = dataUrl;
                }
            }

            const newSupplement = createCaseSupplement({
                evidenceId,
                caseNumber,
                supplementType,
                title: title.trim(),
                description: description.trim(),
                submittedBy: user?.principal || 'anonymous',
                submittedByName: user?.name || 'Investigator',
                submittedByRole: user?.role || 'Investigator',
                submittedAt: new Date().toISOString(),
                fileHash,
                fileSize,
                mimeType,
                fileDataUrl,
                photoDataUrl
            });

            toast.success("Case supplement proposed! Awaiting 2-member approval verification.");
            addNotification({
                title: "Supplement Proposed",
                message: `Case ${caseNumber}: Proposed amendment "${title}" requires 2 member signatures before commitment.`,
                type: 'info'
            });

            onSuccess();
            onOpenChange(false);
            setTitle('');
            setDescription('');
            setFile(null);
            setSupplementType('File');
        } catch (err: any) {
            console.error("Failed to propose supplement:", err);
            toast.error(err.message || "Failed to submit supplement proposal");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[580px] bg-card border-border shadow-2xl rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
                        <PlusCircle className="w-5 h-5 text-primary" />
                        Propose Case Supplement
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                        Add supplementary evidence, crime scene media, or forensic notes to Case <span className="font-mono font-bold text-primary">{caseNumber}</span>.
                    </DialogDescription>
                </DialogHeader>

                {/* 2-Member Consensus Banner */}
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-start gap-3">
                    <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0">
                        <Users className="w-4 h-4" />
                    </div>
                    <div className="text-xs space-y-0.5">
                        <p className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                            Multi-Party Consensus Enforcement (2 Signatures)
                        </p>
                        <p className="text-amber-700/80 dark:text-amber-400/80 leading-relaxed">
                            To ensure chain of custody integrity, proposed supplements must be approved by **at least 2 independent team members** before being permanently committed on-chain.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 py-2">
                    {/* Supplement Type Selector */}
                    <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Supplement Category
                        </Label>
                        <div className="grid grid-cols-3 gap-2">
                            <button
                                type="button"
                                onClick={() => setSupplementType('File')}
                                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all text-xs font-bold gap-1.5 ${
                                    supplementType === 'File'
                                        ? 'bg-primary/10 border-primary text-primary shadow-sm'
                                        : 'bg-muted/30 border-border text-muted-foreground hover:bg-muted/60'
                                }`}
                            >
                                <FileUp className="w-4 h-4" />
                                <span>New File</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setSupplementType('CrimeScenePhoto')}
                                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all text-xs font-bold gap-1.5 ${
                                    supplementType === 'CrimeScenePhoto'
                                        ? 'bg-amber-500/10 border-amber-500 text-amber-600 dark:text-amber-400 shadow-sm'
                                        : 'bg-muted/30 border-border text-muted-foreground hover:bg-muted/60'
                                }`}
                            >
                                <Camera className="w-4 h-4" />
                                <span>Crime Scene Photo</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setSupplementType('ForensicNote')}
                                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all text-xs font-bold gap-1.5 ${
                                    supplementType === 'ForensicNote'
                                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400 shadow-sm'
                                        : 'bg-muted/30 border-border text-muted-foreground hover:bg-muted/60'
                                }`}
                            >
                                <FileText className="w-4 h-4" />
                                <span>Forensic Note</span>
                            </button>
                        </div>
                    </div>

                    {/* Title & Description */}
                    <div className="space-y-2">
                        <Label htmlFor="supp-title" className="text-xs font-bold text-foreground">
                            Supplement Title *
                        </Label>
                        <Input
                            id="supp-title"
                            placeholder="e.g. Additional Network Dump / Window Impact Photo"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                            className="bg-muted/20"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="supp-desc" className="text-xs font-bold text-foreground">
                            Rationale / Description *
                        </Label>
                        <Textarea
                            id="supp-desc"
                            placeholder="Explain why this supplementary material is being added to the case..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            required
                            className="bg-muted/20 text-xs min-h-[80px]"
                        />
                    </div>

                    {/* File Attachment Input if File or Photo */}
                    {(supplementType === 'File' || supplementType === 'CrimeScenePhoto') && (
                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-foreground">
                                Attach {supplementType === 'CrimeScenePhoto' ? 'Photo' : 'Payload File'} *
                            </Label>
                            <div className="border-2 border-dashed border-border rounded-xl p-4 text-center hover:bg-muted/40 transition-colors bg-muted/10">
                                <Input
                                    id="supp-file-input"
                                    type="file"
                                    accept={supplementType === 'CrimeScenePhoto' ? 'image/*' : '*'}
                                    className="hidden"
                                    onChange={handleFileChange}
                                />
                                <Label htmlFor="supp-file-input" className="cursor-pointer flex flex-col items-center gap-1.5">
                                    {file ? (
                                        <div className="flex items-center gap-2 text-primary font-bold text-xs">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                            <span>{file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                                        </div>
                                    ) : (
                                        <>
                                            <UploadCloud className="w-6 h-6 text-muted-foreground mb-1" />
                                            <span className="text-xs font-semibold text-foreground">Click to select attachment</span>
                                            <span className="text-[11px] text-muted-foreground">
                                                {supplementType === 'CrimeScenePhoto' ? 'JPG, PNG, WEBP images' : 'Any file format (.pdf, .pcap, .log, etc.)'}
                                            </span>
                                        </>
                                    )}
                                </Label>
                            </div>
                        </div>
                    )}

                    <DialogFooter className="pt-2">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading || !title.trim() || !description.trim()}>
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Submitting Proposal...
                                </>
                            ) : (
                                "Submit for 2-Member Approval"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
