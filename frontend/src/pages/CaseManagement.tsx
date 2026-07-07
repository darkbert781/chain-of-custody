import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
    FolderOpen,
    Folder,
    ChevronDown,
    ChevronRight,
    FileBox,
    Shield,
    Clock,
    Download,
    RefreshCw,
    BarChart3,
    AlertCircle,
    CheckCircle2,
    Archive,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const formatTimestamp = (ts: any) => {
    if (typeof ts === 'bigint') return new Date(Number(ts / 1000000n)).toLocaleString();
    if (typeof ts === 'number') return new Date(ts).toLocaleString();
    return String(ts);
};

const getDispositionKey = (e: any) => Object.keys(e.dispositionStatus || {})[0] || 'Active';

const DISP_STYLES: Record<string, string> = {
    Active: 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-800',
    Archived: 'text-slate-500 bg-slate-50 border-slate-200 dark:text-slate-400 dark:bg-slate-800/40 dark:border-slate-700',
    Returned: 'text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800',
    Destroyed: 'text-red-600 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800',
    TransferredOut: 'text-violet-600 bg-violet-50 border-violet-200 dark:text-violet-400 dark:bg-violet-900/20 dark:border-violet-800',
};

const CaseCard = ({ caseNumber, items }: { caseNumber: string; items: any[] }) => {
    const [open, setOpen] = useState(false);
    const [exportingCase, setExportingCase] = useState(false);

    const dispositionCounts = useMemo(() => items.reduce((acc: any, e: any) => {
        const d = getDispositionKey(e);
        acc[d] = (acc[d] || 0) + 1;
        return acc;
    }, {}), [items]);

    const hasActive = (dispositionCounts['Active'] || 0) > 0;

    const handleExportPDF = async () => {
        setExportingCase(true);
        try {
            const pdfDoc = await PDFDocument.create();
            let page = pdfDoc.addPage();
            const { height } = page.getSize();
            const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
            const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
            let y = height - 50;
            const lH = 15;
            const drawH = (t: string) => {
                if (y < 60) { page = pdfDoc.addPage(); y = page.getSize().height - 50; }
                page.drawText(t, { x: 50, y, size: 13, font: bold, color: rgb(0, 0, 0) });
                y -= lH * 1.6;
            };
            const drawL = (t: string, indent = 0) => {
                if (y < 60) { page = pdfDoc.addPage(); y = page.getSize().height - 50; }
                page.drawText(String(t), { x: 50 + indent, y, size: 11, font });
                y -= lH;
            };

            drawH(`CASE FILE: ${caseNumber}`);
            drawL(`Generated: ${new Date().toLocaleString()}`);
            drawL(`Total Evidence Items: ${items.length}`);
            y -= lH;
            drawH('Evidence Items');
            items.forEach((e, i) => {
                drawL(`${i + 1}. [${e.evidenceType}] ${e.id}`);
                drawL(`    ${e.description}`, 20);
                drawL(`    Disposition: ${getDispositionKey(e)} | Created: ${formatTimestamp(e.createdAt)}`, 20);
                drawL(`    Hash: ${(e.hash || '').slice(0, 40)}...`, 20);
                y -= lH / 2;
            });
            y -= lH;
            drawH('Authorisation');
            drawL('Lead Investigator: _______________________');
            drawL('Date: ______________');

            const bytes = await pdfDoc.save();
            const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = `case-${caseNumber}-${new Date().toISOString().slice(0, 10)}.pdf`;
            document.body.appendChild(a); a.click(); a.remove();
            URL.revokeObjectURL(url);
            toast.success(`Case PDF exported`);
        } catch (err) {
            toast.error('Export failed');
        } finally {
            setExportingCase(false);
        }
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border bg-card overflow-hidden"
        >
            {/* Case Header */}
            <button
                className="w-full flex items-center justify-between px-6 py-4 hover:bg-muted/30 transition-colors"
                onClick={() => setOpen(o => !o)}
            >
                <div className="flex items-center gap-4">
                    <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', hasActive ? 'bg-primary/10' : 'bg-muted')}>
                        {open ? <FolderOpen className={cn('w-5 h-5', hasActive ? 'text-primary' : 'text-muted-foreground')} />
                            : <Folder className={cn('w-5 h-5', hasActive ? 'text-primary' : 'text-muted-foreground')} />}
                    </div>
                    <div className="text-left">
                        <p className="font-bold text-foreground font-mono tracking-wide">{caseNumber}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{items.length} evidence item{items.length !== 1 ? 's' : ''}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {/* Disposition summary pills */}
                    <div className="hidden sm:flex items-center gap-1.5">
                        {Object.entries(dispositionCounts).map(([d, c]) => (
                            <span key={d} className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border', DISP_STYLES[d] || DISP_STYLES['Active'])}>
                                {c as number} {d}
                            </span>
                        ))}
                    </div>
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5 hidden md:flex"
                        disabled={exportingCase}
                        onClick={e => { e.stopPropagation(); handleExportPDF(); }}>
                        <Download className="w-3 h-3" />{exportingCase ? 'Generating...' : 'PDF'}
                    </Button>
                    {open ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                </div>
            </button>

            {/* Evidence Items */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                    >
                        <div className="border-t border-border divide-y divide-border">
                            {items.map((e: any) => {
                                const disposition = getDispositionKey(e);
                                return (
                                    <div key={e.id} className="px-6 py-3 flex items-center gap-4 hover:bg-muted/20 transition-colors">
                                        <FileBox className="w-4 h-4 text-primary/60 shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <p className="font-mono text-xs text-primary font-semibold truncate">{e.id}</p>
                                            <p className="text-xs text-muted-foreground truncate mt-0.5">{e.description}</p>
                                        </div>
                                        <span className="text-[10px] font-semibold bg-primary/5 text-primary px-2 py-0.5 rounded-full border border-primary/20 shrink-0 hidden sm:block">
                                            {e.evidenceType}
                                        </span>
                                        <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0', DISP_STYLES[disposition] || DISP_STYLES['Active'])}>
                                            {disposition}
                                        </span>
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0 hidden lg:flex">
                                            <Clock className="w-3 h-3" />
                                            {formatTimestamp(e.createdAt)}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

const CaseManagement = () => {
    const [evidenceList, setEvidenceList] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');

    const load = async () => {
        setIsLoading(true);
        try {
            const actor = await getEvidenceActor();
            const list = await actor.listEvidence();
            setEvidenceList((list || []) as any[]);
        } catch (err) {
            toast.error('Failed to load evidence', { description: String(err) });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const cases = useMemo(() => {
        const grouped: Record<string, any[]> = {};
        evidenceList.forEach((e: any) => {
            const cn = e.caseNumber || 'UNASSIGNED';
            if (!grouped[cn]) grouped[cn] = [];
            grouped[cn].push(e);
        });
        return Object.entries(grouped)
            .filter(([k]) => !search || k.toLowerCase().includes(search.toLowerCase()))
            .sort((a, b) => b[1].length - a[1].length);
    }, [evidenceList, search]);

    const totalCases = cases.length;
    const totalEvidence = evidenceList.length;
    const activeCases = cases.filter(([, items]) => items.some(e => getDispositionKey(e) === 'Active')).length;

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-10">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1">
                    <div className="space-y-1.5">
                        <h1 className="text-4xl font-extrabold tracking-tight text-foreground/90">
                            Case <span className="text-primary italic">Management</span>
                        </h1>
                        <p className="text-muted-foreground flex items-center gap-2 font-medium">
                            <FolderOpen className="w-4 h-4 text-primary" />
                            Evidence grouped by case number with per-case exports and disposition summaries.
                        </p>
                    </div>
                    <Button onClick={load} disabled={isLoading} className="gap-2 rounded-2xl h-11 px-6 font-bold text-xs uppercase tracking-widest">
                        <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
                        Refresh
                    </Button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                        { label: 'Total Cases', value: totalCases, icon: Folder },
                        { label: 'Active Cases', value: activeCases, icon: CheckCircle2 },
                        { label: 'Total Evidence', value: totalEvidence, icon: FileBox },
                        { label: 'Avg. per Case', value: totalCases ? (totalEvidence / totalCases).toFixed(1) : '—', icon: BarChart3 },
                    ].map(s => (
                        <div key={s.label} className="rounded-xl border border-border bg-card p-5">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                                <s.icon className="w-4 h-4 text-primary" />
                            </div>
                            <div className="text-2xl font-bold text-foreground tabular-nums">{s.value}</div>
                            <div className="text-xs text-muted-foreground font-medium mt-0.5">{s.label}</div>
                        </div>
                    ))}
                </div>

                {/* Search */}
                <div className="relative">
                    <FileBox className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
                    <input
                        type="text"
                        placeholder="Search by case number..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full h-11 pl-10 pr-4 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                    />
                </div>

                {/* Cases */}
                {isLoading ? (
                    <div className="text-center text-sm text-muted-foreground py-20">Loading case files...</div>
                ) : cases.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center opacity-50 space-y-3">
                        <Archive className="w-12 h-12" />
                        <p className="text-sm font-medium">No cases found</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {cases.map(([caseNumber, items]) => (
                            <CaseCard key={caseNumber} caseNumber={caseNumber} items={items} />
                        ))}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default CaseManagement;
