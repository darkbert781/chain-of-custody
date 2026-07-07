import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getAuditActor } from '@/lib/ic/actors';
import { toast } from 'sonner';

import {
    BrainCircuit,
    ShieldAlert,
    CheckCircle2,
    AlertTriangle,
    Loader2,
    RefreshCw,
    Eye,
    Clock,
    User,
    Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Severity = 'critical' | 'warning' | 'normal';

interface AnomalyFinding {
    id: string;
    severity: Severity;
    title: string;
    description: string;
    affectedPrincipal?: string;
    actionRequired: string;
}

const SEV_CONFIG: Record<Severity, { color: string; bg: string; icon: any; border: string }> = {
    critical: { color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-900/20', icon: ShieldAlert, border: 'border-red-200 dark:border-red-800' },
    warning: { color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20', icon: AlertTriangle, border: 'border-amber-200 dark:border-amber-800' },
    normal: { color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20', icon: CheckCircle2, border: 'border-emerald-200 dark:border-emerald-800' },
};

const parseFindings = (text: string): AnomalyFinding[] => {
    // Try JSON block
    const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/);
    if (jsonMatch) {
        try { return JSON.parse(jsonMatch[1]); } catch { /* fallthrough */ }
    }
    // Try raw JSON array
    const arrMatch = text.match(/\[[\s\S]*\]/);
    if (arrMatch) {
        try { return JSON.parse(arrMatch[0]); } catch { /* fallthrough */ }
    }
    // Return a single info finding
    return [{
        id: 'analysis-result',
        severity: 'normal',
        title: 'Analysis Complete',
        description: text.slice(0, 800),
        actionRequired: 'Review the full output above for details.'
    }];
};

const AnomalyDetection = () => {
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [findings, setFindings] = useState<AnomalyFinding[] | null>(null);
    const [rawSummary, setRawSummary] = useState('');
    const [logCount, setLogCount] = useState(0);

    const runAnalysis = async () => {
        setIsAnalyzing(true);
        setFindings(null);
        setRawSummary('');
        try {
            const auditActor = await getAuditActor();
            const logs = await auditActor.getAuditLogs([], [], [100]) as any[];
            setLogCount(logs.length);

            if (logs.length === 0) {
                toast.info('No audit logs found. Submit some evidence and try again.');
                return;
            }

            const apiKey = (import.meta as any).env.VITE_GEMINI_API_KEY;
            if (!apiKey) { toast.error('Gemini API key not configured'); return; }

            // Summarise logs
            const logSummary = logs.map((l: any) => {
                const uid = l.userId?.toText ? l.userId.toText() : String(l.userId);
                const ts = typeof l.timestamp === 'bigint' ? new Date(Number(l.timestamp / 1_000_000n)).toISOString() : String(l.timestamp);
                const evId = l.evidenceId?.[0] || 'N/A';
                return `[${ts}] ${l.eventType} | user=${uid} | evidence=${evId} | ${l.details}`;
            }).join('\n');

            const prompt = `You are a forensic cybersecurity AI analyst reviewing blockchain audit logs for a chain-of-custody evidence management system.

Analyze the following ${logs.length} audit log entries and identify potential anomalies, security concerns, or suspicious activity patterns.

Look for:
- Off-hours activity (before 6am or after 10pm)
- The same user accessing many different evidence items in a short timeframe
- Evidence being transferred multiple times in quick succession
- Access to evidence outside a user's normal pattern
- Any suspicious delete, override, or disposition changes

AUDIT LOGS:
${logSummary}

Respond ONLY with a JSON array of findings in this exact format (no extra text):
[
  {
    "id": "finding-1",
    "severity": "critical" | "warning" | "normal",
    "title": "Short finding title",
    "description": "Detailed description of what was found",
    "affectedPrincipal": "optional principal or user identifier",
    "actionRequired": "What should be done about this"
  }
]

If everything looks normal, return a single "normal" finding confirming the audit is clean. Limit to 6 findings maximum.`;

            const geminiRes = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
                }
            );
            const geminiJson = await geminiRes.json();
            const responseText: string = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
            setRawSummary(responseText);
            const parsed = parseFindings(responseText);
            setFindings(parsed);
            toast.success(`Analysis complete — ${parsed.length} finding${parsed.length !== 1 ? 's' : ''} identified`);
        } catch (err) {

            toast.error('Analysis failed', { description: err instanceof Error ? err.message : String(err) });
        } finally {
            setIsAnalyzing(false);
        }
    };

    const criticalCount = findings?.filter(f => f.severity === 'critical').length ?? 0;
    const warningCount = findings?.filter(f => f.severity === 'warning').length ?? 0;

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1">
                    <div className="space-y-1.5">
                        <h1 className="text-4xl font-extrabold tracking-tight text-foreground/90">
                            AI <span className="text-primary italic">Anomaly Detection</span>
                        </h1>
                        <p className="text-muted-foreground flex items-center gap-2 font-medium">
                            <BrainCircuit className="w-4 h-4 text-primary" />
                            Gemini AI reviews your audit trail and flags suspicious patterns in custody activity.
                        </p>
                    </div>
                    <Button onClick={runAnalysis} disabled={isAnalyzing} className="gap-2 rounded-2xl h-11 px-6 font-bold text-xs uppercase tracking-widest">
                        {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                        {isAnalyzing ? 'Analysing...' : 'Run Analysis'}
                    </Button>
                </div>

                {/* Stats after analysis */}
                {findings && (
                    <div className="grid grid-cols-3 gap-4">
                        {[
                            { label: 'Logs Analysed', value: logCount, icon: Eye, color: 'text-primary' },
                            { label: 'Critical Issues', value: criticalCount, icon: ShieldAlert, color: criticalCount > 0 ? 'text-red-500' : 'text-primary' },
                            { label: 'Warnings', value: warningCount, icon: AlertTriangle, color: warningCount > 0 ? 'text-amber-500' : 'text-primary' },
                        ].map(s => (
                            <div key={s.label} className="rounded-xl border border-border bg-card p-5">
                                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                                    <s.icon className={cn('w-4 h-4', s.color)} />
                                </div>
                                <div className={cn('text-2xl font-bold tabular-nums', s.color)}>{s.value}</div>
                                <div className="text-xs text-muted-foreground font-medium mt-0.5">{s.label}</div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Empty / Loading State */}
                {!isAnalyzing && !findings && (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-16 flex flex-col items-center text-center gap-5 opacity-70">
                        <div className="w-20 h-20 rounded-full bg-primary/5 flex items-center justify-center">
                            <BrainCircuit className="w-10 h-10 text-primary/40" />
                        </div>
                        <div>
                            <p className="font-bold text-foreground">AI Analysis Ready</p>
                            <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                                Click "Run Analysis" to have Gemini AI scan up to 100 recent audit events for suspicious patterns, off-hours access, and rapid transfer chains.
                            </p>
                        </div>
                    </div>
                )}

                {isAnalyzing && (
                    <div className="rounded-2xl border border-border bg-card p-16 flex flex-col items-center gap-5">
                        <div className="relative w-20 h-20">
                            <div className="absolute inset-0 rounded-full bg-primary/10 animate-ping" />
                            <div className="relative w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                                <BrainCircuit className="w-10 h-10 text-primary animate-pulse" />
                            </div>
                        </div>
                        <div className="text-center">
                            <p className="font-bold text-foreground">Analysing Audit Logs...</p>
                            <p className="text-sm text-muted-foreground mt-1">Gemini is reviewing custody activity patterns. This may take a moment.</p>
                        </div>
                    </div>
                )}

                {/* Findings */}
                {findings && (
                    <div className="space-y-4">
                        <h2 className="text-sm font-bold text-foreground px-1">Analysis Findings</h2>
                        <AnimatePresence>
                            {findings.map((f, i) => {
                                const config = SEV_CONFIG[f.severity];
                                const Icon = config.icon;
                                return (
                                    <motion.div
                                        key={f.id}
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.08 }}
                                        className={cn('rounded-xl border p-5', config.bg, config.border)}
                                    >
                                        <div className="flex items-start gap-4">
                                            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', config.bg)}>
                                                <Icon className={cn('w-5 h-5', config.color)} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-3 mb-1">
                                                    <span className={cn('text-[10px] font-black uppercase tracking-widest', config.color)}>{f.severity}</span>
                                                    <h3 className="font-bold text-sm text-foreground">{f.title}</h3>
                                                </div>
                                                <p className="text-sm text-muted-foreground leading-relaxed mb-3">{f.description}</p>
                                                {f.affectedPrincipal && (
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <User className="w-3 h-3 text-muted-foreground/50" />
                                                        <code className="text-[10px] font-mono text-muted-foreground bg-muted/50 px-2 py-0.5 rounded">{f.affectedPrincipal}</code>
                                                    </div>
                                                )}
                                                <div className={cn('text-xs font-semibold px-3 py-2 rounded-lg border', config.bg, config.border, config.color)}>
                                                    Action: {f.actionRequired}
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default AnomalyDetection;
