import {
    CircleCheck,
    CircleMinus,
    CircleX,
    Clock,
    Loader,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const toneClasses: Record<StatusTone, string> = {
    success:
        'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300',
    warning:
        'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300',
    danger: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300',
    neutral: 'bg-muted text-muted-foreground ring-border',
    info: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300',
};

const toneIcons: Record<StatusTone, LucideIcon> = {
    success: CircleCheck,
    warning: Clock,
    danger: CircleX,
    neutral: CircleMinus,
    info: Loader,
};

export function StatusPill({
    tone,
    icon,
    children,
}: {
    tone: StatusTone;
    icon?: LucideIcon;
    children: ReactNode;
}) {
    const Icon = icon ?? toneIcons[tone];

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
                toneClasses[tone],
            )}
        >
            <Icon aria-hidden="true" className="size-3.5 shrink-0" />
            {children}
        </span>
    );
}
