import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getEvidenceActor, getDashboardActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
    FileText,
    Download,
    ShieldCheck,
    BarChart3,
    FileSpreadsheet,
    Clock,
    Database,
    Hash,
} from 'lucide-react';

const formatTimestamp = (ts: any) => {
    if (typeof ts === 'bigint') {
        const ms = Number(ts / 1000000n);
        return new Date(ms).toLocaleString();
    }
    if (typeof ts === 'number') return new Date(ts).toLocaleString();
    return String(ts);
};

const formatStorage = (storage: any) => {
    const bytes = typeof storage === 'bigint' ? Number(storage) : Number(storage);
    if (Number.isNaN(bytes)) return String(storage);
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    const mb = kb / 1024;
    if (mb < 1024) return `${mb.toFixed(1)} MB`;
    return `${(mb / 1024).toFixed(1)} GB`;
};

const Reports = () => {
    const [evidenceList, setEvidenceList] = useState<any[]>([]);
    const [systemStats, setSystemStats] = useState<any | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [exportingId, setExportingId] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            try {
                const [evidenceActor, dashActor] = await Promise.all([
                    getEvidenceActor(),
                    getDashboardActor(),
                ]);
                const [list, stats] = await Promise.all([
                    evidenceActor.listEvidence(),
                    dashActor.getStatistics(),
                ]);
                setEvidenceList((list || []) as any[]);
                setSystemStats(stats);
            } catch (err) {
                console.error('Reports load error:', err);
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, []);

    // Summary stats
    const totalEvidence = evidenceList.length;
    const byType = evidenceList.reduce((acc: Record<string, number>, e: any) => {
        const t = e.evidenceType || 'Unknown';
        acc[t] = (acc[t] || 0) + 1;
        return acc;
    }, {});
    const byDisposition = evidenceList.reduce((acc: Record<string, number>, e: any) => {
        const key = Object.keys(e.dispositionStatus || {})[0] || 'Active';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
    }, {});

    // CSV export of full registry
    const handleExportCSV = () => {
        const header = ['ID', 'Case Number', 'Description', 'Type', 'Disposition', 'Created', 'Storage', 'Tags'];
        const rows = evidenceList.map((e: any) => {
            const disposition = Object.keys(e.dispositionStatus || {})[0] || 'Active';
            const parts: string[] = [];
            const loc = Array.isArray(e.storageLocation) && e.storageLocation.length > 0 ? e.storageLocation[0] : '';
            const pkg = Array.isArray(e.packagingType) && e.packagingType.length > 0 ? e.packagingType[0] : '';
            if (loc) parts.push(loc);
            if (pkg) parts.push(pkg);
            return [
                e.id,
                e.caseNumber,
                `"${(e.description || '').replace(/"/g, '""')}"`,
                e.evidenceType,
                disposition,
                formatTimestamp(e.createdAt),
                parts.join(' | '),
                (Array.isArray(e.tags) ? e.tags : []).join('; '),
            ].join(',');
        });
        const csv = [header.join(','), ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `forensicchain-evidence-registry-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast.success('CSV exported', { description: a.download });
    };

    // JSON export of full registry
    const handleExportJSON = () => {
        const replacer = (_k: string, v: any) => (typeof v === 'bigint' ? v.toString() : v);
        const json = JSON.stringify(evidenceList, replacer, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `forensicchain-evidence-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast.success('JSON exported', { description: a.download });
    };

    // PDF summary report
    const handleExportSummaryPDF = async () => {
        try {
            const pdfDoc = await PDFDocument.create();
            let page = pdfDoc.addPage();
            const { height } = page.getSize();
            const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
            const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

            let y = height - 50;
            const lineH = 15;

            const drawH = (text: string, size = 14) => {
                if (y < 60) { page = pdfDoc.addPage(); y = page.getSize().height - 50; }
                page.drawText(text, { x: 50, y, size, font: boldFont, color: rgb(0, 0, 0) });
                y -= lineH * 1.6;
            };
            const drawL = (text: string, indent = 0) => {
                if (y < 60) { page = pdfDoc.addPage(); y = page.getSize().height - 50; }
                page.drawText(String(text), { x: 50 + indent, y, size: 11, font });
                y -= lineH;
            };

            drawH('ForensicChain — Evidence Summary Report', 16);
            drawL(`Generated: ${new Date().toLocaleString()}`);
            drawL(`Total Evidence Items: ${totalEvidence}`);
            if (systemStats) {
                drawL(`Active Cases: ${systemStats.activeCases}`);
                drawL(`Storage Used: ${formatStorage(systemStats.storageUsed)}`);
            }
            y -= lineH;

            drawH('Evidence by Type');
            Object.entries(byType).forEach(([t, c]) => drawL(`${t}: ${c}`, 20));
            y -= lineH;

            drawH('Evidence by Disposition');
            Object.entries(byDisposition).forEach(([d, c]) => drawL(`${d}: ${c}`, 20));
            y -= lineH;

            drawH('Evidence Index');
            evidenceList.forEach((e: any, i) => {
                const disposition = Object.keys(e.dispositionStatus || {})[0] || 'Active';
                drawL(`${i + 1}. [${e.evidenceType}] ${e.caseNumber} — ${(e.description || '').slice(0, 60)}... (${disposition})`);
            });

            y -= lineH;
            drawH('Authorisation');
            drawL('Prepared by: ___________________________');
            drawL('Approved by: ___________________________');
            drawL('Date: ______________');

            const pdfBytes = await pdfDoc.save();
            const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `forensicchain-summary-report-${new Date().toISOString().slice(0, 10)}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            toast.success('PDF report exported', { description: a.download });
        } catch (err) {
            toast.error('Failed to export PDF', { description: err instanceof Error ? err.message : String(err) });
        }
    };

    // Per-evidence chain-of-custody PDF (calls canister)
    const handleExportEvidencePDF = async (id: string) => {
        setExportingId(id);
        try {
            const actor = await getEvidenceActor();
            const report = await actor.generateEvidenceReport(id) as any;
            const meta = Array.isArray(report.metadata) && report.metadata.length > 0 ? report.metadata[0] : null;
            const custody = (report.custody || []) as any[];
            const base = (meta && (meta.caseNumber || meta.id)) || id;

            const pdfDoc = await PDFDocument.create();
            let page = pdfDoc.addPage();
            const { height } = page.getSize();
            const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
            const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

            let y = height - 50;
            const lineH = 15;
            const drawH = (text: string) => {
                if (y < 60) { page = pdfDoc.addPage(); y = page.getSize().height - 50; }
                page.drawText(text, { x: 50, y, size: 13, font: boldFont, color: rgb(0, 0, 0) });
                y -= lineH * 1.6;
            };
            const drawL = (text: string) => {
                if (y < 60) { page = pdfDoc.addPage(); y = page.getSize().height - 50; }
                page.drawText(String(text), { x: 50, y, size: 11, font });
                y -= lineH;
            };

            drawH('Chain-of-Custody Report');
            drawL(`Evidence ID: ${id}`);
            if (meta) {
                drawL(`Case: ${meta.caseNumber || '-'}`);
                drawL(`Description: ${meta.description || '-'}`);
                drawL(`Type: ${meta.evidenceType || '-'}`);
                drawL(`Created: ${formatTimestamp(meta.createdAt)}`);
                drawL(`Hash: ${meta.hash || '-'}`);
                const disposition = Object.keys(meta.dispositionStatus || {})[0] || 'Active';
                drawL(`Disposition: ${disposition}`);
            }

            y -= lineH;
            drawH('Custody Timeline');
            if (custody.length > 0) {
                custody.forEach((c: any, i: number) => {
                    drawL(`#${i + 1} — ${formatTimestamp(c.timestamp)}`);
                    drawL(`  From: ${c.from?.toText ? c.from.toText() : String(c.from)}`);
                    drawL(`  To: ${c.to?.toText ? c.to.toText() : String(c.to)}`);
                    drawL(`  Reason: ${c.reason}`);
                    y -= lineH / 3;
                });
            } else {
                drawL('No custody transfers recorded.');
            }

            y -= lineH;
            drawH('Authorisation');
            drawL('Prepared by: ___________________________');
            drawL('Approved by: ___________________________');
            drawL('Date: ______________');

            const pdfBytes = await pdfDoc.save();
            const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `coc-${String(base)}-${new Date().toISOString().slice(0, 10)}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            toast.success('Chain-of-custody PDF exported', { description: a.download });
        } catch (err) {
            toast.error('Export failed', { description: err instanceof Error ? err.message : String(err) });
        } finally {
            setExportingId(null);
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-10">
                {/* Professional Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1">
                    <div className="space-y-1.5">
                        <h1 className="text-4xl font-extrabold tracking-tight text-foreground/90">
                            System <span className="text-primary italic">Reports</span>
                        </h1>
                        <p className="text-muted-foreground flex items-center gap-2 font-medium">
                            <FileSpreadsheet className="w-4 h-4 text-primary" />
                            Generate and export authorized forensic data and chain-of-custody protocols.
                        </p>
                    </div>
                </div>

                {/* Stats Overview */}
                {!isLoading && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {[
                            { label: 'Total Evidence', value: totalEvidence, icon: Database },
                            { label: 'Active Cases', value: systemStats?.activeCases ?? '—', icon: BarChart3 },
                            { label: 'Storage Used', value: systemStats ? formatStorage(systemStats.storageUsed) : '—', icon: Hash },
                            { label: 'Evidence Types', value: Object.keys(byType).length, icon: FileSpreadsheet },
                        ].map((s) => (
                            <div key={s.label} className="rounded-xl border border-border bg-card p-5">
                                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                                    <s.icon className="w-4 h-4 text-primary" />
                                </div>
                                <div className="text-2xl font-bold text-foreground tabular-nums">{s.value}</div>
                                <div className="text-xs text-muted-foreground font-medium mt-0.5">{s.label}</div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Export Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                        {
                            title: 'Evidence Registry CSV',
                            desc: 'All evidence items with metadata in spreadsheet format. Ideal for external review.',
                            icon: FileSpreadsheet,
                            action: handleExportCSV,
                            label: 'Export CSV',
                            variant: 'outline' as const,
                        },
                        {
                            title: 'Full Registry JSON',
                            desc: 'Complete evidence data as structured JSON for integration with other systems.',
                            icon: Database,
                            action: handleExportJSON,
                            label: 'Export JSON',
                            variant: 'outline' as const,
                        },
                        {
                            title: 'Summary Report PDF',
                            desc: 'Executive summary with statistics, evidence index, and authorisation blocks.',
                            icon: FileText,
                            action: handleExportSummaryPDF,
                            label: 'Export PDF',
                            variant: 'default' as const,
                        },
                    ].map((card) => (
                        <motion.div
                            key={card.title}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="rounded-xl border border-border bg-card p-5 flex flex-col"
                        >
                            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                                <card.icon className="w-5 h-5 text-primary" />
                            </div>
                            <h3 className="font-semibold text-sm text-foreground mb-1">{card.title}</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed mb-4 flex-1">{card.desc}</p>
                            <Button
                                variant={card.variant}
                                size="sm"
                                onClick={card.action}
                                disabled={isLoading}
                                className="w-full gap-2"
                            >
                                <Download className="w-3.5 h-3.5" />
                                {card.label}
                            </Button>
                        </motion.div>
                    ))}
                </div>

                {/* Breakdown by Type */}
                {!isLoading && Object.keys(byType).length > 0 && (
                    <div className="rounded-xl border border-border bg-card p-5">
                        <h2 className="text-sm font-semibold text-foreground mb-4">Evidence by Type</h2>
                        <div className="space-y-2">
                            {Object.entries(byType).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([type, count]) => {
                                const pct = Math.round(((count as number) / totalEvidence) * 100);
                                return (
                                    <div key={type} className="flex items-center gap-3">
                                        <span className="w-24 text-xs text-muted-foreground shrink-0">{type}</span>
                                        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                                            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                                        </div>
                                        <span className="text-xs text-muted-foreground w-14 text-right">{count as number} ({pct}%)</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Per-evidence CoC PDFs */}
                <div className="rounded-xl border border-border bg-card overflow-hidden">
                    <div className="px-6 py-4 border-b border-border flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-semibold text-foreground">Individual Chain-of-Custody Reports</h2>
                            <p className="text-xs text-muted-foreground mt-0.5">Generate a court-admissible PDF for each evidence item</p>
                        </div>
                        <ShieldCheck className="w-5 h-5 text-muted-foreground" />
                    </div>
                    {isLoading ? (
                        <div className="p-6 text-center text-sm text-muted-foreground">Loading evidence list...</div>
                    ) : evidenceList.length === 0 ? (
                        <div className="p-8 text-center text-sm text-muted-foreground">No evidence items found.</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-border">
                                        <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Evidence</th>
                                        <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Type</th>
                                        <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider hidden md:table-cell">Status</th>
                                        <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Created</th>
                                        <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Export</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {evidenceList.map((e: any) => {
                                        const disposition = Object.keys(e.dispositionStatus || {})[0] || 'Active';
                                        return (
                                            <tr key={e.id} className="hover:bg-muted/30 transition-colors">
                                                <td className="px-5 py-3">
                                                    <p className="font-mono text-xs text-primary">{e.id}</p>
                                                    <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px]">{e.caseNumber} — {e.description}</p>
                                                </td>
                                                <td className="px-5 py-3 hidden sm:table-cell">
                                                    <span className="text-xs bg-primary/5 text-primary px-2 py-0.5 rounded-full border border-primary/20">{e.evidenceType}</span>
                                                </td>
                                                <td className="px-5 py-3 hidden md:table-cell">
                                                    <span className={`text-xs px-2 py-0.5 rounded-full border ${disposition === 'Active' ? 'text-green-700 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-900/20 dark:border-green-800' : 'text-muted-foreground bg-muted border-border'}`}>{disposition}</span>
                                                </td>
                                                <td className="px-5 py-3 text-xs text-muted-foreground hidden lg:table-cell whitespace-nowrap">
                                                    <div className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatTimestamp(e.createdAt)}</div>
                                                </td>
                                                <td className="px-5 py-3 text-right">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={exportingId === e.id}
                                                        onClick={() => handleExportEvidencePDF(e.id)}
                                                        className="text-xs h-7 gap-1.5"
                                                    >
                                                        <Download className="w-3 h-3" />
                                                        {exportingId === e.id ? 'Generating...' : 'CoC PDF'}
                                                    </Button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
};

export default Reports;
