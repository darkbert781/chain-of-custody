import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import {
    Clock,
    ArrowRightLeft,
    ChevronRight,
    FileBox,
    BarChart3,
    RefreshCw,
    Milestone,
    ZoomIn,
    ZoomOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const formatTimestamp = (ts: any) => {
    if (typeof ts === 'bigint') return new Date(Number(ts / 1000000n));
    if (typeof ts === 'number') return new Date(ts);
    return new Date();
};

const getDispositionKey = (e: any) => Object.keys(e.dispositionStatus || {})[0] || 'Active';

const DISP_COLOR: Record<string, string> = {
    Active: '#22c55e',
    Archived: '#94a3b8',
    Returned: '#f59e0b',
    Destroyed: '#ef4444',
    TransferredOut: '#8b5cf6',
};

const EvidenceTimeline = () => {
    const [evidenceList, setEvidenceList] = useState<any[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [zoom, setZoom] = useState(1);

    const load = async () => {
        setIsLoading(true);
        try {
            const actor = await getEvidenceActor();
            const list = await actor.listEvidence();
            setEvidenceList((list || []) as any[]);
        } catch {
            toast.error('Failed to load evidence');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const timeRange = useMemo(() => {
        if (evidenceList.length === 0) return { min: Date.now() - 86_400_000, max: Date.now() };
        const dates = evidenceList.map(e => formatTimestamp(e.createdAt).getTime());
        const min = Math.min(...dates);
        const max = Math.max(...dates, Date.now());
        return { min, max };
    }, [evidenceList]);

    const totalMs = timeRange.max - timeRange.min || 1;

    const getPct = (ts: any) => {
        const t = formatTimestamp(ts).getTime();
        return Math.max(0, Math.min(100, ((t - timeRange.min) / totalMs) * 100));
    };

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-10">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1">
                    <div className="space-y-1.5">
                        <h1 className="text-4xl font-extrabold tracking-tight text-foreground/90">
                            Evidence <span className="text-primary italic">Timeline</span>
                        </h1>
                        <p className="text-muted-foreground flex items-center gap-2 font-medium">
                            <Milestone className="w-4 h-4 text-primary" />
                            Chronological view of all evidence submission events across the forensic chain.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="icon" className="rounded-xl h-10 w-10" onClick={() => setZoom(z => Math.max(0.5, z - 0.25))}><ZoomOut className="w-4 h-4" /></Button>
                        <span className="text-xs text-muted-foreground font-mono w-12 text-center">{(zoom * 100).toFixed(0)}%</span>
                        <Button variant="outline" size="icon" className="rounded-xl h-10 w-10" onClick={() => setZoom(z => Math.min(3, z + 0.25))}><ZoomIn className="w-4 h-4" /></Button>
                        <Button onClick={load} disabled={isLoading} className="gap-2 rounded-2xl h-10 px-5 font-bold text-xs uppercase tracking-widest">
                            <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />Refresh
                        </Button>
                    </div>
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    {Object.entries(DISP_COLOR).map(([d, c]) => (
                        <div key={d} className="flex items-center gap-1.5">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c }} />
                            {d}
                        </div>
                    ))}
                </div>

                {/* Timeline */}
                {isLoading ? (
                    <div className="py-20 text-center text-sm text-muted-foreground">Loading timeline data...</div>
                ) : evidenceList.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 opacity-50 space-y-3">
                        <BarChart3 className="w-12 h-12" />
                        <p className="text-sm font-medium">No evidence to display</p>
                    </div>
                ) : (
                    <div className="rounded-2xl border border-border bg-card overflow-hidden">
                        {/* Timeline axis dates */}
                        <div className="px-6 pt-4 pb-2 border-b border-border flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                            <span>{new Date(timeRange.min).toLocaleDateString()}</span>
                            <span className="text-primary font-bold">TIMELINE AXIS</span>
                            <span>{new Date(timeRange.max).toLocaleDateString()}</span>
                        </div>

                        {/* Scrollable rows */}
                        <div className="overflow-x-auto">
                            <div style={{ minWidth: `${600 * zoom}px` }} className="p-4 space-y-2">
                                {evidenceList.map((e: any) => {
                                    const disposition = getDispositionKey(e);
                                    const color = DISP_COLOR[disposition] || '#6b7280';
                                    const pct = getPct(e.createdAt);
                                    const isSelected = selectedId === e.id;

                                    return (
                                        <motion.div
                                            key={e.id}
                                            layout
                                            onClick={() => setSelectedId(isSelected ? null : e.id)}
                                            className={cn(
                                                'relative flex items-center h-10 rounded-xl cursor-pointer transition-all',
                                                isSelected ? 'bg-primary/5 ring-1 ring-primary/30' : 'hover:bg-muted/30'
                                            )}
                                        >
                                            {/* Label */}
                                            <div className="w-44 shrink-0 px-3 flex items-center gap-2">
                                                <FileBox className="w-3.5 h-3.5 text-primary/60 shrink-0" />
                                                <span className="font-mono text-[10px] text-foreground truncate">{e.id.slice(0, 12)}...</span>
                                            </div>

                                            {/* Track */}
                                            <div className="flex-1 relative h-2 bg-muted/50 rounded-full mx-2">
                                                {/* Evidence dot */}
                                                <motion.div
                                                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full ring-2 ring-background cursor-pointer z-10"
                                                    style={{ left: `${pct}%`, backgroundColor: color }}
                                                    whileHover={{ scale: 1.4 }}
                                                    title={`${e.caseNumber} — ${new Date(formatTimestamp(e.createdAt)).toLocaleString()}`}
                                                />
                                                {/* Track line up to dot */}
                                                <div className="absolute left-0 top-1/2 -translate-y-1/2 h-full rounded-full opacity-30" style={{ width: `${pct}%`, backgroundColor: color }} />
                                            </div>

                                            {/* Disposition label */}
                                            <div className="w-28 shrink-0 px-2">
                                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style={{ backgroundColor: `${color}20`, color }}>
                                                    {disposition}
                                                </span>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Detail panel */}
                        <AnimatePresence>
                            {selectedId && (() => {
                                const e = evidenceList.find(x => x.id === selectedId);
                                if (!e) return null;
                                return (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="border-t border-border bg-muted/20 px-6 py-4"
                                    >
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                            <div><span className="text-xs text-muted-foreground block">Evidence ID</span><code className="text-primary font-mono text-xs">{e.id}</code></div>
                                            <div><span className="text-xs text-muted-foreground block">Case Number</span><span className="font-semibold">{e.caseNumber}</span></div>
                                            <div><span className="text-xs text-muted-foreground block">Type</span><span className="font-semibold">{e.evidenceType}</span></div>
                                            <div><span className="text-xs text-muted-foreground block">Submitted</span><span className="font-semibold">{formatTimestamp(e.createdAt).toLocaleString()}</span></div>
                                            <div className="col-span-2 md:col-span-4"><span className="text-xs text-muted-foreground block">Description</span><span className="text-sm">{e.description}</span></div>
                                        </div>
                                    </motion.div>
                                );
                            })()}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default EvidenceTimeline;
