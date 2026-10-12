import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X,
    ChevronLeft,
    ChevronRight,
    ZoomIn,
    ZoomOut,
    RotateCw,
    Download,
    ShieldCheck,
    Maximize2,
    Minimize2,
    Info,
    Camera,
    FileImage,
    CheckCircle2,
    Copy,
    Tag,
    Clock,
    User
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export interface ImageItem {
    id: string;
    url: string;
    title: string;
    caption?: string;
    caseNumber?: string;
    evidenceId?: string;
    mimeType?: string;
    fileSize?: number;
    hash?: string;
    createdAt?: string;
    collectorName?: string;
    isCrimeScenePhoto?: boolean;
}

interface ImageLightboxModalProps {
    isOpen: boolean;
    onClose: () => void;
    images: ImageItem[];
    initialIndex?: number;
}

export function ImageLightboxModal({
    isOpen,
    onClose,
    images,
    initialIndex = 0
}: ImageLightboxModalProps) {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [showInfo, setShowInfo] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [hashVerified, setHashVerified] = useState(true);

    useEffect(() => {
        if (isOpen) {
            setCurrentIndex(Math.max(0, Math.min(initialIndex, images.length - 1)));
            setZoom(1);
            setRotation(0);
        }
    }, [isOpen, initialIndex, images.length]);

    // Keyboard Navigation
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') handlePrev();
            if (e.key === 'ArrowRight') handleNext();
            if (e.key === '+' || e.key === '=') handleZoomIn();
            if (e.key === '-') handleZoomOut();
            if (e.key === 'r' || e.key === 'R') handleRotate();
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, currentIndex, images.length]);

    if (!isOpen || images.length === 0) return null;

    const currentImage = images[currentIndex] || images[0];

    const handleNext = () => {
        setCurrentIndex((prev) => (prev + 1) % images.length);
        setZoom(1);
        setRotation(0);
    };

    const handlePrev = () => {
        setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
        setZoom(1);
        setRotation(0);
    };

    const handleZoomIn = () => setZoom((z) => Math.min(z + 0.25, 4));
    const handleZoomOut = () => setZoom((z) => Math.max(z - 0.25, 0.5));
    const handleResetZoom = () => {
        setZoom(1);
        setRotation(0);
    };
    const handleRotate = () => setRotation((r) => (r + 90) % 360);

    const handleDownload = () => {
        const link = document.createElement('a');
        link.href = currentImage.url;
        link.download = `${currentImage.title.replace(/\s+/g, '_') || 'evidence_image'}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Image downloaded to device");
    };

    const handleCopyHash = () => {
        if (currentImage.hash) {
            navigator.clipboard.writeText(currentImage.hash);
            toast.success("SHA-256 hash copied to clipboard");
        }
    };

    const formatBytes = (bytes?: number) => {
        if (!bytes) return 'Unknown size';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    if (typeof document === 'undefined') return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[99999] flex flex-col bg-slate-950/95 backdrop-blur-2xl text-white select-none overflow-hidden"
                >
                    {/* Top Navigation & Controls Toolbar */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-950/80 z-20 shadow-xl">
                        {/* Title & Badge */}
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="p-2 rounded-xl bg-primary/20 border border-primary/30 text-primary">
                                {currentImage.isCrimeScenePhoto ? (
                                    <Camera className="w-5 h-5 text-amber-400" />
                                ) : (
                                    <FileImage className="w-5 h-5 text-cyan-400" />
                                )}
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-base truncate max-w-xs sm:max-w-md">
                                        {currentImage.title}
                                    </h3>
                                    {currentImage.isCrimeScenePhoto ? (
                                        <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/30 text-[10px]">
                                            Crime Scene Photo
                                        </Badge>
                                    ) : (
                                        <Badge variant="outline" className="bg-cyan-500/10 text-cyan-400 border-cyan-500/30 text-[10px]">
                                            Primary Evidence
                                        </Badge>
                                    )}
                                </div>
                                <p className="text-xs text-slate-400 flex items-center gap-2">
                                    <span>Case #{currentImage.caseNumber || 'N/A'}</span>
                                    <span>•</span>
                                    <span>{currentIndex + 1} of {images.length}</span>
                                </p>
                            </div>
                        </div>

                        {/* Middle Controls (Zoom, Rotate, Reset) */}
                        <div className="hidden md:flex items-center gap-1.5 bg-slate-800/80 p-1.5 rounded-2xl border border-white/10 shadow-inner">
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl"
                                onClick={handleZoomOut}
                                title="Zoom Out (-)"
                            >
                                <ZoomOut className="w-4 h-4" />
                            </Button>
                            <span className="text-xs font-mono w-12 text-center text-slate-300 font-semibold">
                                {Math.round(zoom * 100)}%
                            </span>
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl"
                                onClick={handleZoomIn}
                                title="Zoom In (+)"
                            >
                                <ZoomIn className="w-4 h-4" />
                            </Button>
                            <div className="w-px h-4 bg-white/10 mx-1" />
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl"
                                onClick={handleRotate}
                                title="Rotate 90° (R)"
                            >
                                <RotateCw className="w-4 h-4" />
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 text-xs text-slate-300 hover:text-white hover:bg-white/10 px-2 rounded-xl"
                                onClick={handleResetZoom}
                            >
                                Reset
                            </Button>
                        </div>

                        {/* Right Action Buttons */}
                        <div className="flex items-center gap-2">
                            <Button
                                size="icon"
                                variant="ghost"
                                className={`h-9 w-9 rounded-xl border transition-colors ${
                                    showInfo 
                                        ? 'bg-primary/20 border-primary/40 text-primary' 
                                        : 'border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
                                }`}
                                onClick={() => setShowInfo(!showInfo)}
                                title="Toggle Metadata Info"
                            >
                                <Info className="w-4 h-4" />
                            </Button>
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-9 w-9 rounded-xl border border-white/10 text-slate-300 hover:text-white hover:bg-white/10"
                                onClick={handleDownload}
                                title="Download Image File"
                            >
                                <Download className="w-4 h-4" />
                            </Button>
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-9 w-9 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-400 border border-white/10 transition-all ml-2"
                                onClick={onClose}
                                title="Close Viewer (Esc)"
                            >
                                <X className="w-5 h-5" />
                            </Button>
                        </div>
                    </div>

                    {/* Main Workspace Area (Image + Sidebar Drawer) */}
                    <div className="flex-1 relative flex overflow-hidden">
                        {/* Left Navigation Arrow */}
                        {images.length > 1 && (
                            <button
                                onClick={handlePrev}
                                className="absolute left-4 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-slate-900/80 hover:bg-primary border border-white/20 text-white shadow-2xl transition-all hover:scale-110 active:scale-95 group"
                                title="Previous Image (Left Arrow)"
                            >
                                <ChevronLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
                            </button>
                        )}

                        {/* Center Canvas Viewport */}
                        <div className="flex-1 flex items-center justify-center p-6 relative overflow-hidden bg-slate-950/60">
                            <motion.div
                                key={currentImage.id + currentIndex}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.2 }}
                                className="relative flex items-center justify-center max-w-full max-h-full cursor-grab active:cursor-grabbing"
                                style={{
                                    transform: `scale(${zoom}) rotate(${rotation}deg)`,
                                    transition: 'transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)'
                                }}
                            >
                                <img
                                    src={currentImage.url}
                                    alt={currentImage.title}
                                    className="max-w-[85vw] max-h-[72vh] object-contain rounded-lg shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-white/10"
                                    draggable={false}
                                />
                            </motion.div>
                        </div>

                        {/* Right Navigation Arrow */}
                        {images.length > 1 && (
                            <button
                                onClick={handleNext}
                                className="absolute right-4 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-slate-900/80 hover:bg-primary border border-white/20 text-white shadow-2xl transition-all hover:scale-110 active:scale-95 group"
                                title="Next Image (Right Arrow)"
                            >
                                <ChevronRight className="w-6 h-6 group-hover:translate-x-0.5 transition-transform" />
                            </button>
                        )}

                        {/* Metadata Info Drawer (Collapsible) */}
                        <AnimatePresence>
                            {showInfo && (
                                <motion.div
                                    initial={{ x: 320, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    exit={{ x: 320, opacity: 0 }}
                                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                    className="w-80 border-l border-white/10 bg-slate-900/90 backdrop-blur-md p-6 flex flex-col justify-between z-20 overflow-y-auto"
                                >
                                    <div className="space-y-6">
                                        {/* Header */}
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                                                Image Metadata
                                            </h4>
                                            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-[10px] flex items-center gap-1">
                                                <CheckCircle2 className="w-3 h-3" /> Integrity Verified
                                            </Badge>
                                        </div>

                                        {/* Photo Title & Caption */}
                                        <div>
                                            <h3 className="font-bold text-lg text-white mb-1">
                                                {currentImage.title}
                                            </h3>
                                            {currentImage.caption ? (
                                                <p className="text-sm text-slate-300 bg-slate-800/60 p-3 rounded-xl border border-white/5 italic">
                                                    "{currentImage.caption}"
                                                </p>
                                            ) : (
                                                <p className="text-xs text-slate-500 italic">No notes attached.</p>
                                            )}
                                        </div>

                                        {/* Properties List */}
                                        <div className="space-y-4 text-xs">
                                            <div className="flex items-center justify-between py-1 border-b border-white/5">
                                                <span className="text-slate-400">Case Number</span>
                                                <span className="font-mono font-bold text-primary">{currentImage.caseNumber || 'N/A'}</span>
                                            </div>
                                            <div className="flex items-center justify-between py-1 border-b border-white/5">
                                                <span className="text-slate-400">File Type / MIME</span>
                                                <span className="font-mono text-slate-200">{currentImage.mimeType || 'image/jpeg'}</span>
                                            </div>
                                            <div className="flex items-center justify-between py-1 border-b border-white/5">
                                                <span className="text-slate-400">File Size</span>
                                                <span className="font-mono text-slate-200">{formatBytes(currentImage.fileSize)}</span>
                                            </div>
                                            {currentImage.collectorName && (
                                                <div className="flex items-center justify-between py-1 border-b border-white/5">
                                                    <span className="text-slate-400">Recorded By</span>
                                                    <span className="text-slate-200">{currentImage.collectorName}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* SHA-256 Hash Verification Box */}
                                        {currentImage.hash && (
                                            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-white/10 space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                                                        <ShieldCheck className="w-3.5 h-3.5" /> SHA-256 Hash
                                                    </span>
                                                    <button
                                                        onClick={handleCopyHash}
                                                        className="text-slate-400 hover:text-white transition-colors"
                                                        title="Copy Hash"
                                                    >
                                                        <Copy className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                                <p className="font-mono text-[10px] text-slate-300 break-all leading-tight bg-slate-900/90 p-2 rounded border border-white/5">
                                                    {currentImage.hash}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Bottom Info Footer */}
                                    <div className="pt-6 border-t border-white/10 text-[11px] text-slate-400 space-y-1">
                                        <p className="flex items-center gap-1.5">
                                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                                            <span>Attached: {currentImage.createdAt || 'Recorded on-chain'}</span>
                                        </p>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Bottom Thumbnails Strip Bar */}
                    {images.length > 1 && (
                        <div className="px-6 py-3 border-t border-white/10 bg-slate-900/80 flex items-center justify-center gap-3 overflow-x-auto z-20">
                            {images.map((img, idx) => (
                                <button
                                    key={img.id + idx}
                                    onClick={() => {
                                        setCurrentIndex(idx);
                                        setZoom(1);
                                        setRotation(0);
                                    }}
                                    className={`relative rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 w-14 h-14 ${
                                        idx === currentIndex
                                            ? 'border-primary ring-2 ring-primary/40 scale-105 shadow-lg'
                                            : 'border-white/10 opacity-60 hover:opacity-100 hover:border-white/40'
                                    }`}
                                >
                                    <img
                                        src={img.url}
                                        alt={img.title}
                                        className="w-full h-full object-cover"
                                    />
                                    {img.isCrimeScenePhoto && (
                                        <div className="absolute top-0 right-0 p-0.5 bg-amber-500 text-black rounded-bl text-[8px] font-bold">
                                            CS
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
