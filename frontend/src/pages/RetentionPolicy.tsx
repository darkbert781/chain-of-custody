import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import {
    Timer,
    Plus,
    Trash2,
    AlertTriangle,
    CheckCircle2,
    Archive,
    RefreshCw,
    Settings,
    FileBox,
    Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const RULES_KEY = 'forensicchain_retention_rules';

interface RetentionRule {
    id: string;
    name: string;
    dispositionFilter: string;   // 'any' | 'Active' | 'Archived' | ...
    daysThreshold: number;
    action: 'Archive' | 'FlagDestruction' | 'Review';
    createdAt: number;
}

const ACTIONS = [
    { value: 'Archive', label: 'Archive evidence', color: 'text-slate-500' },
    { value: 'FlagDestruction', label: 'Flag for destruction', color: 'text-red-500' },
    { value: 'Review', label: 'Flag for review', color: 'text-amber-500' },
];

const DISPOSITIONS = ['any', 'Active', 'Archived', 'Returned', 'Destroyed', 'TransferredOut'];

const loadRules = (): RetentionRule[] => {
    try { return JSON.parse(localStorage.getItem(RULES_KEY) || '[]'); }
    catch { return []; }
};
const saveRules = (r: RetentionRule[]) => localStorage.setItem(RULES_KEY, JSON.stringify(r));

const formatTimestamp = (ts: any) => {
    if (typeof ts === 'bigint') return new Date(Number(ts / 1000000n));
    if (typeof ts === 'number') return new Date(ts);
    return new Date();
};

const getDispositionKey = (e: any) => Object.keys(e.dispositionStatus || {})[0] || 'Active';

const RetentionPolicy = () => {
    const [rules, setRules] = useState<RetentionRule[]>(loadRules);
    const [evidenceList, setEvidenceList] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [newRule, setNewRule] = useState<Omit<RetentionRule, 'id' | 'createdAt'>>({
        name: '',
        dispositionFilter: 'Active',
        daysThreshold: 365,
        action: 'Archive',
    });

    useEffect(() => {
        const load = async () => {
            try {
                const actor = await getEvidenceActor();
                const list = await actor.listEvidence();
                setEvidenceList((list || []) as any[]);
            } catch { toast.error('Failed to load evidence'); }
            finally { setIsLoading(false); }
        };
        load();
    }, []);

    const flaggedByRule = useMemo(() => {
        const now = Date.now();
        return rules.map(rule => {
            const flagged = evidenceList.filter(e => {
                const disposition = getDispositionKey(e);
                if (rule.dispositionFilter !== 'any' && disposition !== rule.dispositionFilter) return false;
                const createdMs = formatTimestamp(e.createdAt).getTime();
                const ageDays = (now - createdMs) / 86_400_000;
                return ageDays >= rule.daysThreshold;
            });
            return { rule, flagged };
        });
    }, [rules, evidenceList]);

    const totalFlagged = useMemo(() =>
        new Set(flaggedByRule.flatMap(x => x.flagged.map((e: any) => e.id))).size,
        [flaggedByRule]);

    const addRule = () => {
        if (!newRule.name.trim()) { toast.error('Rule name is required'); return; }
        if (newRule.daysThreshold < 0) { toast.error('Days must be >= 0'); return; }
        const r: RetentionRule = { ...newRule, id: `rule-${Date.now()}`, createdAt: Date.now() };
        const updated = [...rules, r];
        setRules(updated); saveRules(updated);
        setShowForm(false);
        setNewRule({ name: '', dispositionFilter: 'Active', daysThreshold: 365, action: 'Archive' });
        toast.success('Retention rule created');
    };

    const deleteRule = (id: string) => {
        const updated = rules.filter(r => r.id !== id);
        setRules(updated); saveRules(updated);
        toast.success('Rule deleted');
    };

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1">
                    <div className="space-y-1.5">
                        <h1 className="text-4xl font-extrabold tracking-tight text-foreground/90">
                            Retention <span className="text-primary italic">Policy</span>
                        </h1>
                        <p className="text-muted-foreground flex items-center gap-2 font-medium">
                            <Timer className="w-4 h-4 text-primary" />
                            Configure automated evidence retention rules and track items approaching action deadlines.
                        </p>
                    </div>
                    <Button onClick={() => setShowForm(s => !s)} className="gap-2 rounded-2xl h-11 px-6 font-bold text-xs uppercase tracking-widest">
                        <Plus className="w-4 h-4" />New Rule
                    </Button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4">
                    {[
                        { label: 'Active Rules', value: rules.length, icon: Settings },
                        { label: 'Evidence Monitored', value: evidenceList.length, icon: FileBox },
                        { label: 'Items Flagged', value: totalFlagged, icon: AlertTriangle },
                    ].map(s => (
                        <div key={s.label} className="rounded-xl border border-border bg-card p-5">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                                <s.icon className={cn('w-4 h-4', s.label === 'Items Flagged' && totalFlagged > 0 ? 'text-amber-500' : 'text-primary')} />
                            </div>
                            <div className={cn('text-2xl font-bold tabular-nums', s.label === 'Items Flagged' && totalFlagged > 0 ? 'text-amber-500' : 'text-foreground')}>{s.value}</div>
                            <div className="text-xs text-muted-foreground font-medium mt-0.5">{s.label}</div>
                        </div>
                    ))}
                </div>

                {/* New Rule Form */}
                <AnimatePresence>
                    {showForm && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="rounded-2xl border border-primary/20 bg-primary/5 p-6 space-y-4"
                        >
                            <h2 className="font-bold text-sm text-foreground">Create Retention Rule</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] uppercase text-muted-foreground font-bold">Rule Name</label>
                                    <input type="text" value={newRule.name} onChange={e => setNewRule(p => ({ ...p, name: e.target.value }))}
                                        placeholder="e.g. Archive old active cases"
                                        className="w-full h-10 px-3 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] uppercase text-muted-foreground font-bold">Disposition</label>
                                    <select value={newRule.dispositionFilter} onChange={e => setNewRule(p => ({ ...p, dispositionFilter: e.target.value }))}
                                        className="w-full h-10 px-3 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                                        {DISPOSITIONS.map(d => <option key={d} value={d}>{d === 'any' ? 'Any disposition' : d}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] uppercase text-muted-foreground font-bold">Age (days)</label>
                                    <input type="number" min={0} value={newRule.daysThreshold} onChange={e => setNewRule(p => ({ ...p, daysThreshold: Number(e.target.value) }))}
                                        className="w-full h-10 px-3 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] uppercase text-muted-foreground font-bold">Action</label>
                                    <select value={newRule.action} onChange={e => setNewRule(p => ({ ...p, action: e.target.value as any }))}
                                        className="w-full h-10 px-3 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                                        {ACTIONS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="flex gap-3 justify-end">
                                <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                                <Button onClick={addRule}><Plus className="w-3.5 h-3.5 mr-1.5" />Save Rule</Button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Rules and Flagged Items */}
                {rules.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground opacity-60">
                        <Timer className="w-10 h-10 mx-auto mb-3" />
                        No retention rules configured. Create a rule to automatically monitor evidence age.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {flaggedByRule.map(({ rule, flagged }) => (
                            <div key={rule.id} className="rounded-2xl border border-border bg-card overflow-hidden">
                                <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center',
                                            flagged.length > 0 ? 'bg-amber-500/10' : 'bg-primary/10')}>
                                            {flagged.length > 0 ? <AlertTriangle className="w-4 h-4 text-amber-500" /> : <CheckCircle2 className="w-4 h-4 text-primary" />}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-sm text-foreground">{rule.name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {rule.dispositionFilter === 'any' ? 'Any' : rule.dispositionFilter} evidence older than {rule.daysThreshold} days → {rule.action}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {flagged.length > 0 && (
                                            <span className="text-xs font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
                                                {flagged.length} flagged
                                            </span>
                                        )}
                                        <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteRule(rule.id)}>
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    </div>
                                </div>
                                {flagged.length > 0 && (
                                    <div className="divide-y divide-border">
                                        {flagged.map((e: any) => (
                                            <div key={e.id} className="px-6 py-3 flex items-center gap-4">
                                                <FileBox className="w-4 h-4 text-amber-500/70 shrink-0" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-mono text-xs text-primary font-semibold truncate">{e.id}</p>
                                                    <p className="text-xs text-muted-foreground truncate">{e.caseNumber} — {e.description}</p>
                                                </div>
                                                <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                                                    <Clock className="w-3 h-3" />
                                                    {formatTimestamp(e.createdAt).toLocaleDateString()}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default RetentionPolicy;
