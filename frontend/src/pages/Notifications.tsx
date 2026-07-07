import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import {
    Bell,
    BellOff,
    CheckCheck,
    RefreshCw,
    ArrowRightLeft,
    ShieldAlert,
    Trash2,
    Clock,
    Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const STORAGE_KEY = 'forensicchain_dismissed_notifications';

type NotifType = 'transfer_pending' | 'integrity_warning' | 'info';

interface Notification {
    id: string;
    type: NotifType;
    title: string;
    body: string;
    timestamp: number;
    evidenceId?: string;
}

const formatRelativeTime = (ts: number) => {
    const diff = Date.now() - ts;
    if (diff < 60_000) return 'Just now';
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
    return `${Math.floor(diff / 86_400_000)}d ago`;
};

const TYPE_CONFIG: Record<NotifType, { icon: any; color: string; bg: string }> = {
    transfer_pending: { icon: ArrowRightLeft, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    integrity_warning: { icon: ShieldAlert, color: 'text-red-500', bg: 'bg-red-500/10' },
    info: { icon: Info, color: 'text-muted-foreground', bg: 'bg-muted' },
};

const getDismissed = (): string[] => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
    catch { return []; }
};
const addDismissed = (id: string) => {
    const prev = getDismissed();
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...prev, id]));
};

const Notifications = () => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [dismissed, setDismissed] = useState<string[]>(getDismissed);
    const [isLoading, setIsLoading] = useState(true);

    const fetchNotifications = useCallback(async () => {
        setIsLoading(true);
        const newNotifs: Notification[] = [];
        try {
            const actor = await getEvidenceActor();
            const transfers = await actor.getMyIncomingTransfers() as any[];
            (transfers || []).forEach((t: any) => {
                const id = `transfer-${t.id}`;
                newNotifs.push({
                    id,
                    type: 'transfer_pending',
                    title: 'Pending Custody Transfer',
                    body: `Evidence ${t.evidenceId} has been transferred to you. Reason: "${t.reason}"`,
                    timestamp: typeof t.timestamp === 'bigint' ? Number(t.timestamp / 1_000_000n) : Date.now(),
                    evidenceId: t.evidenceId,
                });
            });
        } catch (err) {
            console.warn('Could not load transfers for notifications:', err);
        }

        // Static info notification to ensure something always shows
        newNotifs.push({
            id: 'system-notice-001',
            type: 'info',
            title: 'ForensicChain System',
            body: 'Real-time notifications active. Pending custody transfers appear here automatically.',
            timestamp: Date.now() - 120_000,
        });

        setNotifications(newNotifs);
        setIsLoading(false);
    }, []);

    useEffect(() => {
        fetchNotifications();
        // Poll every 30 seconds
        const interval = setInterval(fetchNotifications, 30_000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    const visible = notifications.filter(n => !dismissed.includes(n.id));
    const pendingCount = visible.filter(n => n.type === 'transfer_pending').length;

    const dismiss = (id: string) => {
        addDismissed(id);
        setDismissed(prev => [...prev, id]);
    };

    const dismissAll = () => {
        notifications.forEach(n => addDismissed(n.id));
        setDismissed(notifications.map(n => n.id));
        toast.success('All notifications dismissed');
    };

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1">
                    <div className="space-y-1.5">
                        <h1 className="text-4xl font-extrabold tracking-tight text-foreground/90">
                            Notification <span className="text-primary italic">Centre</span>
                        </h1>
                        <p className="text-muted-foreground flex items-center gap-2 font-medium">
                            <Bell className="w-4 h-4 text-primary" />
                            Real-time alerts for pending transfers and system events.
                            {pendingCount > 0 && (
                                <span className="ml-1 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                                    {pendingCount} pending
                                </span>
                            )}
                        </p>
                    </div>
                    <div className="flex gap-3">
                        {visible.length > 0 && (
                            <Button variant="outline" onClick={dismissAll} className="gap-2 rounded-2xl h-11 px-5 text-xs font-bold uppercase tracking-widest">
                                <CheckCheck className="w-4 h-4" />Clear All
                            </Button>
                        )}
                        <Button onClick={fetchNotifications} disabled={isLoading} className="gap-2 rounded-2xl h-11 px-6 font-bold text-xs uppercase tracking-widest">
                            <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
                            Refresh
                        </Button>
                    </div>
                </div>

                {/* Notification List */}
                {isLoading ? (
                    <div className="py-20 text-center text-sm text-muted-foreground">Checking for new notifications...</div>
                ) : visible.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 text-center opacity-40 space-y-4">
                        <BellOff className="w-14 h-14" />
                        <p className="text-sm font-semibold">You're all caught up</p>
                        <p className="text-xs text-muted-foreground max-w-xs">No pending alerts. ForensicChain will notify you when custody transfers arrive or system events require attention.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <AnimatePresence mode="popLayout">
                            {visible.map(n => {
                                const config = TYPE_CONFIG[n.type];
                                const Icon = config.icon;
                                return (
                                    <motion.div
                                        key={n.id}
                                        layout
                                        initial={{ opacity: 0, x: -16 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 16, height: 0 }}
                                        transition={{ duration: 0.25 }}
                                        className="rounded-xl border border-border bg-card p-5 flex items-start gap-4"
                                    >
                                        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', config.bg)}>
                                            <Icon className={cn('w-5 h-5', config.color)} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="font-semibold text-sm text-foreground">{n.title}</p>
                                                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground shrink-0">
                                                    <Clock className="w-3 h-3" />
                                                    {formatRelativeTime(n.timestamp)}
                                                </div>
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{n.body}</p>
                                            {n.evidenceId && (
                                                <div className="mt-2">
                                                    <span className="font-mono text-[10px] bg-primary/5 text-primary px-2 py-0.5 rounded border border-primary/20">
                                                        {n.evidenceId}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                        <Button size="icon" variant="ghost" className="shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive"
                                            onClick={() => dismiss(n.id)} title="Dismiss">
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                )}

                {/* Dismissed section */}
                {dismissed.length > 0 && (
                    <div className="text-center text-xs text-muted-foreground">
                        {dismissed.length} notification{dismissed.length !== 1 ? 's' : ''} dismissed.{' '}
                        <button className="text-primary underline underline-offset-2" onClick={() => { localStorage.removeItem(STORAGE_KEY); setDismissed([]); }}>
                            Restore all
                        </button>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default Notifications;
