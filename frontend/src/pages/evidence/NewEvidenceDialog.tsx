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
import { UploadCloud, File, AlertCircle, Loader2, Camera, X, Image as ImageIcon } from 'lucide-react';
import { getEvidenceActor } from '@/lib/ic/actors';
import { useNotificationStore } from '@/stores/notificationStore';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
import { saveCrimeScenePhotos, fileToDataUrl, computeFileHash } from '@/lib/photoStorage';

interface NewEvidenceDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
}

interface SelectedPhoto {
    id: string;
    file: File;
    previewUrl: string;
    caption: string;
}

export function NewEvidenceDialog({ open, onOpenChange, onSuccess }: NewEvidenceDialogProps) {
    const { user } = useAuthStore();
    const [isLoading, setIsLoading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadPhase, setUploadPhase] = useState<string>('');
    const [file, setFile] = useState<File | null>(null);
    const [photoFiles, setPhotoFiles] = useState<SelectedPhoto[]>([]);
    const [formData, setFormData] = useState({
        caseNumber: '',
        description: '',
        tags: '',
        legalAuthority: '',
        evidenceType: ''
    });

    const addNotification = useNotificationStore(state => state.addNotification);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);
        }
    };

    const handlePhotoAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const newPhotos: SelectedPhoto[] = [];
            Array.from(e.target.files).forEach((f, idx) => {
                if (f.type.startsWith('image/')) {
                    newPhotos.push({
                        id: `photo_${Date.now()}_${idx}`,
                        file: f,
                        previewUrl: URL.createObjectURL(f),
                        caption: ''
                    });
                }
            });
            setPhotoFiles(prev => [...prev, ...newPhotos]);
            toast.info(`Added ${newPhotos.length} crime scene photo(s)`);
        }
    };

    const handleRemovePhoto = (id: string) => {
        setPhotoFiles(prev => {
            const target = prev.find(p => p.id === id);
            if (target) URL.revokeObjectURL(target.previewUrl);
            return prev.filter(p => p.id !== id);
        });
    };

    const handlePhotoCaptionChange = (id: string, caption: string) => {
        setPhotoFiles(prev => prev.map(p => p.id === id ? { ...p, caption } : p));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file || !formData.caseNumber || !formData.description) {
            toast.error("Please fill in all required fields and attach a file.");
            return;
        }

        setIsLoading(true);
        setUploadPhase('Reading file into memory...');
        try {
            const actor = await getEvidenceActor();
            
            // Read file
            const arrayBuffer = await file.arrayBuffer();
            const byteArray = new Uint8Array(arrayBuffer);

            setUploadPhase('Calculating SHA-256 hash...');
            // Compute SHA-256 hash
            const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

            const tagsArray = formData.tags.split(',').map(t => t.trim()).filter(t => t.length > 0);

            const evidenceTypeToUse = formData.evidenceType.trim() !== '' 
                ? formData.evidenceType 
                : (file.type.startsWith('image/') ? 'Image' : 'Document');

            const CHUNK_SIZE = 1.8 * 1024 * 1024; // 1.8MB to stay safely under 2MB message limit
            const totalChunks = Math.ceil(arrayBuffer.byteLength / CHUNK_SIZE);
            setUploadProgress(10); // Hashing complete, creating metadata
            
            setUploadPhase('Writing metadata to ICP...');
            const fileExt = file.name.includes('.') ? '.' + file.name.split('.').pop() : '';

            const result = await actor.createEvidenceAdvanced(
                formData.caseNumber,
                formData.description,
                evidenceTypeToUse,
                tagsArray,
                BigInt(totalChunks),
                BigInt(arrayBuffer.byteLength),
                hashHex,
                file.type || 'application/octet-stream',
                fileExt,
                user?.name ? [user.name] : [], // collectorName
                user?.role ? [user.role] : [], // collectorRole
                [BigInt(Date.now() * 1_000_000)], // collectionDateTime
                formData.legalAuthority ? [formData.legalAuthority] : [],
                [], // deviceSerial
                [], // deviceIMEI
                [], // deviceMAC
                [], // deviceIP
                [], // deviceAccountId
                [] // retentionExpiry
            );
            
            if (result && (result as any).id) {
                const evidenceId = (result as any).id;
                
                for (let i = 0; i < totalChunks; i++) {
                    setUploadPhase(`Uploading chunk ${i + 1} of ${totalChunks}...`);
                    const start = i * CHUNK_SIZE;
                    const end = Math.min(start + CHUNK_SIZE, arrayBuffer.byteLength);
                    const chunk = new Uint8Array(arrayBuffer.slice(start, end));
                    
                    // Upload chunk
                    await actor.uploadEvidenceChunk(evidenceId, BigInt(i), Array.from(chunk));
                    
                    // Update progress
                    setUploadProgress(10 + Math.round(((i + 1) / totalChunks) * 80));
                }

                // Process and save optional crime scene photos if attached
                if (photoFiles.length > 0) {
                    setUploadPhase(`Saving ${photoFiles.length} Crime Scene Photos...`);
                    const processedPhotos = [];
                    for (const photoItem of photoFiles) {
                        const dataUrl = await fileToDataUrl(photoItem.file);
                        const photoHash = await computeFileHash(photoItem.file);
                        processedPhotos.push({
                            name: photoItem.file.name,
                            dataUrl,
                            size: photoItem.file.size,
                            mimeType: photoItem.file.type || 'image/jpeg',
                            hash: photoHash,
                            caption: photoItem.caption,
                            collectorName: user?.name || 'Investigator'
                        });
                    }
                    saveCrimeScenePhotos(evidenceId, formData.caseNumber, processedPhotos);
                }

                setUploadPhase('Finalizing on blockchain...');
                toast.success(`Evidence uploaded to blockchain with ${photoFiles.length} crime scene photo(s)!`);
                addNotification({
                    title: 'New Evidence',
                    message: `Evidence ${formData.caseNumber} (${evidenceTypeToUse}) with ${photoFiles.length} photos was securely recorded on-chain.`,
                    type: 'info'
                });
                onSuccess();
                onOpenChange(false);
                setFile(null);
                setPhotoFiles([]);
                setFormData({
                    caseNumber: '', description: '', tags: '', deviceMAC: '', deviceIP: '', legalAuthority: '', evidenceType: ''
                });
                setUploadProgress(0);
                setUploadPhase('');
            } else {
                throw new Error("Creation failed, check console");
            }

        } catch (error: any) {
            console.error("Upload failed:", error);
            toast.error(error.message || "Failed to upload evidence");
        } finally {
            setIsLoading(false);
            setUploadProgress(0);
            setUploadPhase('');
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>New Evidence</DialogTitle>
                    <DialogDescription>
                        Upload a digital payload. An immutable chain of custody record will be created instantly.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-6 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="caseNumber">Case Number *</Label>
                            <Input
                                id="caseNumber"
                                placeholder="e.g. CASE-2026-001"
                                value={formData.caseNumber}
                                onChange={(e) => setFormData({...formData, caseNumber: e.target.value})}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="legalAuthority">Legal Authority (Warrant)</Label>
                            <Input
                                id="legalAuthority"
                                placeholder="e.g. Search Warrant #884"
                                value={formData.legalAuthority}
                                onChange={(e) => setFormData({...formData, legalAuthority: e.target.value})}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="evidenceType">Evidence Type *</Label>
                        <Input
                            id="evidenceType"
                            list="evidence-types"
                            placeholder="e.g. Smartphone, Laptop, Hard Drive"
                            value={formData.evidenceType}
                            onChange={(e) => setFormData({...formData, evidenceType: e.target.value})}
                            required
                        />
                        <datalist id="evidence-types">
                            <option value="Smartphone" />
                            <option value="Laptop/Computer" />
                            <option value="Hard Drive / SSD" />
                            <option value="USB Flash Drive" />
                            <option value="Server / Cloud Data" />
                            <option value="Network Logs" />
                            <option value="Cryptocurrency Wallet" />
                            <option value="Digital Document (PDF/Word)" />
                            <option value="Memory Dump (RAM)" />
                            <option value="Malware Sample" />
                        </datalist>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Description *</Label>
                        <Textarea
                            id="description"
                            placeholder="Detailed description of the evidence payload..."
                            value={formData.description}
                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                            required
                        />
                    </div>


                    
                    <div className="space-y-2">
                        <Label htmlFor="tags">Tags (comma separated)</Label>
                        <Input
                            id="tags"
                            placeholder="pcap, malware, network"
                            value={formData.tags}
                            onChange={(e) => setFormData({...formData, tags: e.target.value})}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Payload (File) *</Label>
                        <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:bg-muted/50 transition-colors">
                            <Input
                                id="file-upload"
                                type="file"
                                className="hidden"
                                onChange={handleFileChange}
                            />
                            <Label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-2">
                                {file ? (
                                    <>
                                        <File className="w-8 h-8 text-primary" />
                                        <span className="font-medium text-primary">{file.name}</span>
                                        <span className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                                    </>
                                ) : (
                                    <>
                                        <UploadCloud className="w-8 h-8 text-muted-foreground" />
                                        <span className="font-medium">Click to upload or drag and drop</span>
                                        <span className="text-sm text-muted-foreground">Supports .pcap, .e01, .pdf, images, etc.</span>
                                    </>
                                )}
                            </Label>
                        </div>
                    </div>

                    {/* Crime Scene Photos (Optional) Upload Section */}
                    <div className="space-y-3 p-4 bg-amber-500/5 rounded-xl border border-amber-500/20">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="crime-scene-photos" className="text-amber-800 dark:text-amber-300 font-bold flex items-center gap-2 text-sm">
                                <Camera className="w-4 h-4 text-amber-500" />
                                Crime Scene Photos (Optional)
                            </Label>
                            <span className="text-xs text-amber-600/80 font-medium">
                                {photoFiles.length} photo(s) attached
                            </span>
                        </div>

                        <div className="border border-dashed border-amber-500/30 rounded-lg p-4 bg-background text-center hover:bg-amber-500/10 transition-colors">
                            <Input
                                id="crime-scene-photos"
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={handlePhotoAdd}
                            />
                            <Label htmlFor="crime-scene-photos" className="cursor-pointer flex flex-col items-center gap-1">
                                <ImageIcon className="w-6 h-6 text-amber-500/80 mb-1" />
                                <span className="text-xs font-semibold text-foreground">Attach Crime Scene Photos</span>
                                <span className="text-[11px] text-muted-foreground">JPG, PNG, WEBP (Supports multiple selection)</span>
                            </Label>
                        </div>

                        {/* Selected Photos Previews with Caption inputs */}
                        {photoFiles.length > 0 && (
                            <div className="space-y-2 pt-2">
                                {photoFiles.map((photo) => (
                                    <div key={photo.id} className="flex items-center gap-3 p-2 bg-background rounded-lg border border-border">
                                        <img
                                            src={photo.previewUrl}
                                            alt={photo.file.name}
                                            className="w-12 h-12 rounded object-cover border border-border flex-shrink-0"
                                        />
                                        <div className="flex-1 min-w-0 space-y-1">
                                            <p className="text-xs font-medium truncate">{photo.file.name}</p>
                                            <Input
                                                placeholder="Add caption (e.g. Impact mark on entry window)..."
                                                value={photo.caption}
                                                onChange={(e) => handlePhotoCaptionChange(photo.id, e.target.value)}
                                                className="h-7 text-xs bg-muted/30"
                                            />
                                        </div>
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="ghost"
                                            className="h-8 w-8 text-destructive hover:bg-destructive/10 flex-shrink-0"
                                            onClick={() => handleRemovePhoto(photo.id)}
                                        >
                                            <X className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={!file || !formData.caseNumber || isLoading}>
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {uploadPhase} {uploadProgress > 10 ? `(${uploadProgress}%)` : ''}
                                </>
                            ) : (
                                "Upload Evidence"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
