import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import {
    Search,
    ShieldCheck,
    ShieldAlert,
    Hash,
    Clock,
    User,
    ArrowRight,
    Link as LinkIcon,
    Loader2,
    FileBox,
    Lock,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const formatTimestamp = (ts: any) => {
    if (typeof ts === 'bigint') return new Date(Number(ts / 1000000n)).toLocaleString();
    if (typeof ts === 'number') return new Date(ts).toLocaleString();
    return String(ts);
};

const shortPrincipal = (p: any) => {
    const t = p?.toText ? p.toText() : String(p);
    return t.length > 20 ? `${t.slice(0, 10)}...${t.slice(-6)}` : t;
};

const CoCExplorer = () => {
    const [evidenceId, setEvidenceId] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [report, setReport] = useState<any | null>(null);
    const [integrityOk, setIntegrityOk] = useState<boolean | null>(null);

    const search = async () => {
        const id = evidenceId.trim();
        if (!id) { toast.error('Please enter an evidence ID'); return; }
        setIsLoading(true);
        setReport(null);
        setIntegrityOk(null);
        try {
            const actor = await getEvidenceActor();
            const [reportRes, integrityRes] = await Promise.all([
                actor.generateEvidenceReport(id),
                actor.verifyIntegrity(id),
            ]);
            setReport(reportRes);
            const integ = integrityRes as any;
            setIntegrityOk(integ?.isValid ?? true);
        } catch (err) {
            toast.error('Failed to fetch evidence', { description: err instanceof Error ? err.message : String(err) });
        } finally {
            setIsLoading(false);
        }
    };

    const meta = report?.metadata?.[0] ?? null;
    const custody = (report?.custody || []) as any[];
    const disposition = meta ? (Object.keys(meta.dispositionStatus || {})[0] || 'Active') : null;

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-10">
                {/* Header */}
                <div className="px-1 space-y-1.5">
                    <h1 className="text-4xl font-extrabold tracking-tight text-foreground/90">
                        Blockchain <span className="text-primary italic">CoC Explorer</span>
                    </h1>
                    <p className="text-muted-foreground flex items-center gap-2 font-medium">
                        <LinkIcon className="w-4 h-4 text-primary" />
                        Verify the complete on-chain chain-of-custody for any evidence item. Enter an Evidence ID below.
                    </p>
                </div>

                {/* Search */}
                <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
                    <label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Evidence ID</label>
                    <div className="flex gap-3">
                        <div className="relative flex-1">
                            <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
                            <input
                                type="text"
                                placeholder="Enter exact Evidence ID..."
                                value={evidenceId}
                                onChange={e => setEvidenceId(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && search()}
                                className="w-full h-12 pl-10 pr-4 rounded-xl bg-muted/30 border border-border text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono transition-all"
                            />
                        </div>
                        <Button onClick={search} disabled={isLoading} className="h-12 px-6 rounded-xl font-bold gap-2">
                            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                            Verify
                        </Button>
                    </div>
                </div>

                {/* Loading */}
                {isLoading && (
                    <div className="py-16 flex flex-col items-center gap-4 text-center">
                        <div className="relative w-16 h-16">
                            <div className="absolute inset-0 rounded-full bg-primary/10 animate-ping" />
                            <div className="absolute inset-0 rounded-full bg-primary/5 flex items-center justify-center">
                                <Lock className="w-8 h-8 text-primary animate-pulse" />
                            </div>
                        </div>
                        <p className="text-sm text-muted-foreground font-medium">Querying blockchain ledger...</p>
                    </div>
                )}

                {/* Results */}
                <AnimatePresence>
                    {report && !isLoading && (
                        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

                            {/* Integrity Banner */}
                            <div className={cn(
                                'rounded-2xl border p-5 flex items-center gap-4',
                                integrityOk
                                    ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800'
                                    : 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
                            )}>
                                {integrityOk
                                    ? <ShieldCheck className="w-8 h-8 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                    : <ShieldAlert className="w-8 h-8 text-red-600 dark:text-red-400 shrink-0" />}
                                <div>
                                    <p className={cn('font-bold text-lg', integrityOk ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300')}>
                                        {integrityOk ? 'Integrity Verified ✓' : 'Integrity Compromised ✗'}
                                    </p>
                                    <p className={cn('text-sm mt-0.5', integrityOk ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
                                        {integrityOk
                                            ? 'Cryptographic hashes match. This evidence has not been tampered with.'
                                            : 'Hash mismatch detected. Evidence may have been altered since initial submission.'}
                                    </p>
                                </div>
                            </div>

                            {/* Evidence Metadata */}
                            {meta && (
                                <div className="rounded-2xl border border-border bg-card overflow-hidden">
                                    <div className="px-6 py-4 border-b border-border flex items-center gap-3">
                                        <FileBox className="w-5 h-5 text-primary" />
                                        <h2 className="font-bold text-sm text-foreground">Evidence Metadata</h2>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                        {[
                                            { label: 'Evidence ID', value: meta.id, mono: true },
                                            { label: 'Case Number', value: meta.caseNumber },
                                            { label: 'Evidence Type', value: meta.evidenceType },
                                            { label: 'Disposition', value: disposition },
                                            { label: 'Created', value: formatTimestamp(meta.createdAt) },
                                            { label: 'Updated', value: formatTimestamp(meta.updatedAt) },
                                            { label: 'Owner', value: shortPrincipal(meta.owner), mono: true },
                                            { label: 'Custodian', value: shortPrincipal(meta.currentCustodian), mono: true },
                                            { label: 'File Size', value: `${Number(meta.fileSize)} bytes` },
                                        ].map(f => (
                                            <div key={f.label}>
                                                <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider block mb-1">{f.label}</span>
                                                <span className={cn('text-sm text-foreground font-semibold break-all', f.mono && 'font-mono text-primary')}>{String(f.value || '—')}</span>
                                            </div>
                                        ))}
                                        <div className="sm:col-span-2 lg:col-span-3">
                                            <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider block mb-1">Description</span>
                                            <span className="text-sm text-foreground">{meta.description}</span>
                                        </div>
                                        <div className="sm:col-span-2 lg:col-span-3">
                                            <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider block mb-1">Chain Hash</span>
                                            <code className="text-[11px] font-mono text-primary bg-primary/5 border border-primary/20 rounded-lg px-3 py-1.5 block break-all">{meta.chainHash || meta.hash}</code>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Custody Chain — block explorer style */}
                            <div className="rounded-2xl border border-border bg-card overflow-hidden">
                                <div className="px-6 py-4 border-b border-border flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <LinkIcon className="w-5 h-5 text-primary" />
                                        <div>
                                            <h2 className="font-bold text-sm text-foreground">Custody Chain</h2>
                                            <p className="text-xs text-muted-foreground">{custody.length} custody event{custody.length !== 1 ? 's' : ''} on-chain</p>
                                        </div>
                                    </div>
                                </div>

                                {custody.length === 0 ? (
                                    <div className="p-8 text-center text-sm text-muted-foreground opacity-60">No custody transfers recorded for this evidence.</div>
                                ) : (
                                    <div className="divide-y divide-border">
                                        {custody.map((c: any, i: number) => (
                                            <motion.div
                                                key={c.id}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                transition={{ delay: i * 0.06 }}
                                                className="px-6 py-5"
                                            >
                                                {/* Block number + status row */}
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono text-xs font-bold bg-primary/5 text-primary border border-primary/20 px-2 py-0.5 rounded">
                                                            BLOCK #{i + 1}
                                                        </span>
                                                        <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border',
                                                            c.status && Object.keys(c.status)[0] === 'Accepted'
                                                                ? 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-800'
                                                                : 'text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800'
                                                        )}>
                                                            {Object.keys(c.status || { Pending: null })[0]}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                        <Clock className="w-3 h-3" />
                                                        {formatTimestamp(c.timestamp)}
                                                    </div>
                                                </div>

                                                {/* From → To */}
                                                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-3">
                                                    <div className="flex items-center gap-2 bg-muted/30 rounded-lg px-3 py-2 min-w-0">
                                                        <User className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
                                                        <code className="text-[11px] font-mono text-foreground truncate">{shortPrincipal(c.from)}</code>
                                                    </div>
                                                    <ArrowRight className="w-4 h-4 text-primary shrink-0" />
                                                    <div className="flex items-center gap-2 bg-primary/5 rounded-lg px-3 py-2 min-w-0">
                                                        <User className="w-3.5 h-3.5 text-primary/60 shrink-0" />
                                                        <code className="text-[11px] font-mono text-primary truncate">{shortPrincipal(c.to)}</code>
                                                    </div>
                                                </div>

                                                {/* Reason */}
                                                <p className="text-xs text-muted-foreground mb-3">Reason: <span className="text-foreground font-medium">{c.reason}</span></p>

                                                {/* Hash */}
                                                <div className="space-y-1">
                                                    <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">Block Hash</span>
                                                    <code className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-1.5 block break-all">
                                                        {c.currentHash}
                                                    </code>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </DashboardLayout>
    );
};

export default CoCExplorer;
