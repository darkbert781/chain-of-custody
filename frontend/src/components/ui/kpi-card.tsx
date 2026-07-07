import React from 'react';
import { cn } from '@/lib/utils';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export interface KpiCardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  subtitle?: string;
  trend?: { value: number; label: string };
}

export function KpiCard({ title, value, icon: Icon, color, bg, subtitle, trend }: KpiCardProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-card p-6 hover:shadow-lg hover:shadow-black/5 transition-all duration-300 hover:-translate-y-0.5 group">
      <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-20 transition-opacity group-hover:opacity-30"
        style={{ background: color, transform: 'translate(30%, -30%)' }} />
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: bg }}>
            <Icon className="w-5 h-5" style={{ color }} />
          </div>
          {trend && (
            <div className={cn(
              'flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full',
              trend.value >= 0
                ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400'
                : 'text-red-600 bg-red-50 dark:bg-red-950/40 dark:text-red-400'
            )}>
              {trend.value >= 0
                ? <ArrowUpRight className="w-3.5 h-3.5" />
                : <ArrowDownRight className="w-3.5 h-3.5" />}
              {Math.abs(trend.value)}%
            </div>
          )}
        </div>
        <p className="text-3xl font-black text-foreground tracking-tight">{value}</p>
        <p className="text-sm font-semibold text-foreground/80 mt-0.5">{title}</p>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}
