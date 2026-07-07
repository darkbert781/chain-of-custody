import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import {
    ShieldCheck,
    ShieldX,
    Shield,
    Search,
    Hash,
    Clock,
    User,
    FileText,
    ChevronRight,
    Loader2,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    RefreshCw,
} from 'lucide-react';

import { parseMotokoTimestamp, unwrapMotokoOptional, parsePrincipalToString } from '@/lib/motokoUtils';

const formatTimestamp = (ts: any) => {
    return parseMotokoTimestamp(ts)?.toLocaleString() || String(ts);
};

type VerifyStatus = 'idle' | 'loading' | 'valid' | 'invalid' | 'error';

interface VerifyResult {
    isValid: boolean;
    storedHash: string;
    computedHash: string;
    meta: any;
    custody: any[];
}

const Verification = () => {
    const [evidenceId, setEvidenceId] = useState('');
    const [status, setStatus] = useState<VerifyStatus>('idle');
    const [result, setResult] = useState<VerifyResult | null>(null);
    const [errorMessage, setErrorMessage] = useState('');

    const handleVerify = async () => {
        const id = evidenceId.trim();
        if (!id) {
            toast.error('Please enter an Evidence ID');
            return;
        }

        setStatus('loading');
        setResult(null);
        setErrorMessage('');

        try {
            const actor = await getEvidenceActor();

            const [integrityRaw, reportRaw] = await Promise.all([
                actor.verifyIntegrity(id) as Promise<any>,
                actor.generateEvidenceReport(id) as Promise<any>,
            ]);

            const report = reportRaw as any;
            const integrity = integrityRaw as any;

            const meta = unwrapMotokoOptional(report.metadata);
            const custody = (report.custody || []) as any[];

            setResult({
                isValid: !!integrity?.isValid,
                storedHash: integrity?.storedHash ?? '-',
                computedHash: integrity?.computedHash ?? '-',
                meta,
                custody,
            });

            setStatus(integrity?.isValid ? 'valid' : 'invalid');
        } catch (err) {
            console.error('Verification error:', err);
            const msg = err instanceof Error ? err.message : String(err);
            setErrorMessage(msg.includes('not found') || msg.includes('does not exist')
                ? `Evidence ID "${id}" was not found on the blockchain.`
                : `Verification failed: ${msg}`);
            setStatus('error');
        }
    };

    const handleReset = () => {
        setStatus('idle');
        setResult(null);
        setEvidenceId('');
        setErrorMessage('');
    };

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-10 font-sans">
                {/* Professional Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1">
                    <div className="space-y-1.5">
                        <h1 className="text-4xl font-extrabold tracking-tight text-foreground/90">
                            Evidence <span className="text-primary italic">Verification</span>
                        </h1>
                        <p className="text-muted-foreground flex items-center gap-2 font-medium">
                            <ShieldCheck className="w-4 h-4 text-primary" />
                            Cryptographically verify the integrity of any evidence item on the decentralized ledger.
                        </p>
                    </div>
                </div>

                {/* Search Card */}
                <div className="rounded-xl border border-border bg-card p-6">
                    <div className="flex items-start gap-3 mb-5">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <Shield className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                            <p className="font-medium text-sm text-foreground">Enter Evidence ID</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                The system will compute the SHA-256 hash of the stored file and compare it to the recorded hash on-chain.
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={evidenceId}
                            onChange={(e) => setEvidenceId(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                            placeholder="e.g. EVD-20250001 or evidence UUID"
                            className="flex h-10 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 font-mono"
                            disabled={status === 'loading'}
                        />
                        <Button
                            onClick={handleVerify}
                            disabled={status === 'loading' || !evidenceId.trim()}
                            className="gap-2 shrink-0"
                        >
                            {status === 'loading' ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Search className="w-4 h-4" />
                            )}
                            {status === 'loading' ? 'Verifying...' : 'Verify'}
                        </Button>
                        {status !== 'idle' && (
                            <Button variant="ghost" size="icon" onClick={handleReset} title="Reset">
                                <RefreshCw className="w-4 h-4" />
                            </Button>
                        )}
                    </div>
                </div>

                {/* Results */}
                <AnimatePresence mode="wait">
                    {status === 'loading' && (
                        <motion.div
                            key="loading"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="rounded-xl border border-border bg-card p-8 flex flex-col items-center gap-3"
                        >
                            <Loader2 className="w-8 h-8 text-primary animate-spin" />
                            <p className="text-sm text-muted-foreground">Computing hash and fetching chain-of-custody record…</p>
                        </motion.div>
                    )}

                    {status === 'error' && (
                        <motion.div
                            key="error"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 flex items-start gap-4"
                        >
                            <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                            <div>
                                <p className="font-medium text-sm text-destructive">Verification Failed</p>
                                <p className="text-xs text-destructive/80 mt-1">{errorMessage}</p>
                            </div>
                        </motion.div>
                    )}

                    {(status === 'valid' || status === 'invalid') && result && (
                        <motion.div
                            key="result"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="space-y-4"
                        >
                            {/* Verdict Banner */}
                            <div
                                className={`rounded-xl border p-6 flex items-center gap-5 ${result.isValid
                                    ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20'
                                    : 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20'
                                    }`}
                            >
                                <div
                                    className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${result.isValid ? 'bg-green-100 dark:bg-green-800/40' : 'bg-red-100 dark:bg-red-800/40'
                                        }`}
                                >
                                    {result.isValid ? (
                                        <ShieldCheck className="w-7 h-7 text-green-600 dark:text-green-400" />
                                    ) : (
                                        <ShieldX className="w-7 h-7 text-red-600 dark:text-red-400" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className={`text-lg font-semibold ${result.isValid ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-300'}`}>
                                        {result.isValid ? 'Integrity Verified' : 'Integrity Compromised'}
                                    </p>
                                    <p className={`text-sm mt-0.5 ${result.isValid ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                                        {result.isValid
                                            ? 'The evidence file matches the stored hash. It has not been tampered with.'
                                            : 'The computed hash does not match the stored hash. This evidence may have been tampered with.'}
                                    </p>
                                </div>
                                {result.isValid ? (
                                    <CheckCircle2 className="w-6 h-6 text-green-500 shrink-0" />
                                ) : (
                                    <XCircle className="w-6 h-6 text-red-500 shrink-0" />
                                )}
                            </div>

                            {/* Hash Comparison */}
                            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <Hash className="w-4 h-4 text-muted-foreground" />
                                    <h2 className="text-sm font-semibold text-foreground">Hash Comparison</h2>
                                </div>
                                <div className="space-y-3">
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5">
                                            <CheckCircle2 className="w-3 h-3 text-muted-foreground" />
                                            Stored Hash (on-chain, immutable)
                                        </p>
                                        <code className="block w-full text-xs font-mono bg-muted px-3 py-2 rounded-md break-all text-foreground/80">
                                            {result.storedHash}
                                        </code>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5">
                                            {result.isValid
                                                ? <CheckCircle2 className="w-3 h-3 text-green-500" />
                                                : <XCircle className="w-3 h-3 text-red-500" />
                                            }
                                            Computed Hash (computed now from stored file)
                                        </p>
                                        <code className={`block w-full text-xs font-mono px-3 py-2 rounded-md break-all ${result.isValid
                                            ? 'bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300'
                                            : 'bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300'
                                            }`}>
                                            {result.computedHash}
                                        </code>
                                    </div>
                                    <div className={`text-xs font-medium px-3 py-2 rounded-md text-center ${result.isValid
                                        ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                                        : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                                        }`}>
                                        {result.isValid ? '✓ Hashes match — Evidence is intact' : '✗ Hash mismatch — Evidence integrity cannot be confirmed'}
                                    </div>
                                </div>
                            </div>

                            {/* Evidence Metadata */}
                            {result.meta && (
                                <div className="rounded-xl border border-border bg-card p-5">
                                    <div className="flex items-center gap-2 mb-4">
                                        <FileText className="w-4 h-4 text-muted-foreground" />
                                        <h2 className="text-sm font-semibold text-foreground">Evidence Metadata</h2>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
                                        {[
                                            { label: 'Evidence ID', value: result.meta.id },
                                            { label: 'Case Number', value: result.meta.caseNumber },
                                            { label: 'Evidence Type', value: result.meta.evidenceType },
                                            { label: 'Disposition', value: Object.keys(result.meta.dispositionStatus || {})[0] || 'Active' },
                                            { label: 'Created', value: formatTimestamp(result.meta.createdAt) },
                                        ].map(({ label, value }) => (
                                            <div key={label}>
                                                <p className="text-xs text-muted-foreground">{label}</p>
                                                <p className="text-sm font-medium text-foreground mt-0.5 truncate">{String(value ?? '—')}</p>
                                            </div>
                                        ))}
                                        {result.meta.description && (
                                            <div className="sm:col-span-2">
                                                <p className="text-xs text-muted-foreground">Description</p>
                                                <p className="text-sm text-foreground mt-0.5 leading-relaxed">{result.meta.description}</p>
                                            </div>
                                        )}
                                        <div>
                                            <p className="text-xs text-muted-foreground flex items-center gap-1"><User className="w-3 h-3" /> Owner</p>
                                            <p className="text-xs font-mono text-foreground/70 mt-0.5 truncate">
                                                {result.meta.owner?.toText ? result.meta.owner.toText() : String(result.meta.owner)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted-foreground flex items-center gap-1"><User className="w-3 h-3" /> Current Custodian</p>
                                            <p className="text-xs font-mono text-foreground/70 mt-0.5 truncate">
                                                {result.meta.currentCustodian?.toText ? result.meta.currentCustodian.toText() : String(result.meta.currentCustodian)}
                                            </p>
                                        </div>
                                        {Array.isArray(result.meta.tags) && result.meta.tags.length > 0 && (
                                            <div className="sm:col-span-2">
                                                <p className="text-xs text-muted-foreground mb-1.5">Tags</p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {result.meta.tags.map((tag: string) => (
                                                        <span key={tag} className="px-2 py-0.5 rounded-full bg-muted text-xs text-muted-foreground border border-border">{tag}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Custody Timeline */}
                            {result.custody.length > 0 && (
                                <div className="rounded-xl border border-border bg-card p-5">
                                    <div className="flex items-center gap-2 mb-4">
                                        <Clock className="w-4 h-4 text-muted-foreground" />
                                        <h2 className="text-sm font-semibold text-foreground">Chain-of-Custody Timeline</h2>
                                        <span className="ml-auto text-xs text-muted-foreground">{result.custody.length} transfer{result.custody.length !== 1 ? 's' : ''}</span>
                                    </div>
                                    <div className="relative">
                                        {/* Vertical line */}
                                        <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border" />
                                        <div className="space-y-4 pl-7">
                                            {result.custody.map((c: any, i: number) => {
                                                const statusKey = Object.keys(c.status || {})[0] || 'Pending';
                                                const isApproved = statusKey === 'Approved';
                                                return (
                                                    <div key={i} className="relative">
                                                        {/* Dot */}
                                                        <div className={`absolute -left-7 top-1 w-5 h-5 rounded-full border-2 flex items-center justify-center ${isApproved
                                                            ? 'border-green-500 bg-green-50 dark:bg-green-900/30'
                                                            : 'border-border bg-background'
                                                            }`}>
                                                            {isApproved
                                                                ? <CheckCircle2 className="w-3 h-3 text-green-500" />
                                                                : <ChevronRight className="w-3 h-3 text-muted-foreground" />
                                                            }
                                                        </div>
                                                        <div className="rounded-lg border border-border bg-muted/20 p-3">
                                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                                <span className="text-xs font-medium text-foreground">Transfer #{i + 1}</span>
                                                                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${isApproved
                                                                    ? 'text-green-700 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-900/20 dark:border-green-800'
                                                                    : 'text-muted-foreground bg-muted border-border'
                                                                    }`}>{statusKey}</span>
                                                            </div>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                                                <div>
                                                                    <span className="font-medium text-foreground/60">From: </span>
                                                                    <span className="font-mono">{c.from?.toText ? c.from.toText().slice(0, 20) + '...' : String(c.from).slice(0, 20) + '...'}</span>
                                                                </div>
                                                                <div>
                                                                    <span className="font-medium text-foreground/60">To: </span>
                                                                    <span className="font-mono">{c.to?.toText ? c.to.toText().slice(0, 20) + '...' : String(c.to).slice(0, 20) + '...'}</span>
                                                                </div>
                                                                <div className="sm:col-span-2">
                                                                    <span className="font-medium text-foreground/60">Reason: </span>
                                                                    <span>{c.reason}</span>
                                                                </div>
                                                                <div>
                                                                    <span className="font-medium text-foreground/60">Time: </span>
                                                                    <span>{formatTimestamp(c.timestamp)}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {result.meta && result.custody.length === 0 && (
                                <div className="rounded-xl border border-border bg-card p-4 text-center text-sm text-muted-foreground">
                                    No custody transfers have been recorded for this evidence item.
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Help text when idle */}
                {status === 'idle' && (
                    <div className="rounded-xl border border-dashed border-border p-6 text-center">
                        <ShieldCheck className="w-8 h-8 text-muted-foreground/40 mx-auto mb-3" />
                        <p className="text-sm text-muted-foreground">Enter an evidence ID above to begin cryptographic verification.</p>
                        <p className="text-xs text-muted-foreground/60 mt-1">
                            The blockchain-stored SHA-256 hash will be compared against the stored file to confirm integrity.
                        </p>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default Verification;
