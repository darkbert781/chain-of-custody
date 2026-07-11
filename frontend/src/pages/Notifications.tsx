import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, ShieldAlert, FileText, CheckCircle2, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNotificationStore } from '@/stores/notificationStore';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';

const getIcon = (type: string) => {
    switch (type) {
        case 'success':
            return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
        case 'warning':
            return <ShieldAlert className="w-5 h-5 text-amber-500" />;
        case 'error':
            return <ShieldAlert className="w-5 h-5 text-destructive" />;
        case 'info':
        default:
            return <FileText className="w-5 h-5 text-blue-500" />;
    }
};

const getBgColor = (type: string) => {
    switch (type) {
        case 'success':
            return 'bg-emerald-500/10 border-emerald-500/20';
        case 'warning':
            return 'bg-amber-500/10 border-amber-500/20';
        case 'error':
            return 'bg-destructive/10 border-destructive/20';
        case 'info':
        default:
            return 'bg-blue-500/10 border-blue-500/20';
    }
};

const Notifications = () => {
    const { notifications, markAllAsRead, markAsRead, clearAll } = useNotificationStore();

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-10 max-w-5xl mx-auto w-full px-2 sm:px-4 lg:px-8 pt-4">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-white p-6 rounded-3xl border border-border/50 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="p-4 bg-primary/10 rounded-2xl">
                            <Bell className="w-8 h-8 text-primary" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                                Notification <span className="text-primary italic">Centre</span>
                            </h1>
                            <p className="text-muted-foreground font-medium text-sm mt-1">
                                Real-time audit alerts, custody requests, and system events.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {notifications.some(n => !n.read) && (
                            <Button variant="outline" onClick={markAllAsRead} className="gap-2 rounded-2xl h-11 px-6 font-bold text-xs uppercase tracking-widest border-primary/20 text-primary hover:bg-primary/5">
                                Mark All Read
                            </Button>
                        )}
                        {notifications.length > 0 && (
                            <Button variant="ghost" onClick={clearAll} className="gap-2 rounded-2xl h-11 px-6 font-bold text-xs uppercase tracking-widest text-destructive hover:bg-destructive/10 hover:text-destructive">
                                <Trash2 className="w-4 h-4" /> Clear All
                            </Button>
                        )}
                    </div>
                </div>

                {/* Notification List */}
                <div className="space-y-4">
                    <AnimatePresence>
                        {notifications.length === 0 ? (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-3xl border border-border/50 border-dashed"
                            >
                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                    <Bell className="w-8 h-8 text-slate-300" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-1">All Caught Up!</h3>
                                <p className="text-slate-500 text-sm max-w-[250px]">
                                    You have no new notifications. Pending transfers and alerts will appear here.
                                </p>
                            </motion.div>
                        ) : (
                            notifications.map((notif) => (
                                <motion.div
                                    key={notif.id}
                                    layout
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    onClick={() => !notif.read && markAsRead(notif.id)}
                                    className="cursor-pointer"
                                >
                                    <Card className={cn(
                                        "overflow-hidden transition-all duration-200 border group",
                                        notif.read 
                                            ? "bg-white border-border/50 shadow-sm opacity-70" 
                                            : "bg-white border-primary/20 shadow-md ring-1 ring-primary/10"
                                    )}>
                                        <CardContent className="p-0">
                                            <div className="flex flex-col sm:flex-row p-5 sm:p-6 gap-4 sm:gap-6">
                                                {/* Icon */}
                                                <div className="flex-shrink-0">
                                                    <div className={cn(
                                                        "w-12 h-12 rounded-2xl flex items-center justify-center border",
                                                        getBgColor(notif.type)
                                                    )}>
                                                        {getIcon(notif.type)}
                                                    </div>
                                                </div>

                                                {/* Content */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-4 mb-1">
                                                        <div className="flex items-center gap-3">
                                                            <h3 className={cn(
                                                                "font-bold truncate text-base",
                                                                notif.read ? "text-slate-700" : "text-slate-900"
                                                            )}>
                                                                {notif.title}
                                                            </h3>
                                                            {!notif.read && (
                                                                <Badge variant="default" className="bg-primary/10 text-primary hover:bg-primary/20 text-[10px] uppercase tracking-wider h-5 rounded-full px-2">
                                                                    New
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <span className="text-xs font-medium text-slate-400 whitespace-nowrap hidden sm:block">
                                                            {formatDistanceToNow(new Date(notif.timestamp), { addSuffix: true })}
                                                        </span>
                                                    </div>

                                                    <p className={cn(
                                                        "text-sm leading-relaxed mb-3",
                                                        notif.read ? "text-slate-500" : "text-slate-700 font-medium"
                                                    )}>
                                                        {notif.message}
                                                    </p>

                                                    <div className="flex items-center justify-between mt-4">
                                                        <span className="text-[11px] font-medium text-slate-400 sm:hidden">
                                                            {formatDistanceToNow(new Date(notif.timestamp), { addSuffix: true })}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            ))
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default Notifications;
