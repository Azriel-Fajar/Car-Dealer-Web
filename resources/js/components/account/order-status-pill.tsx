import { cn } from '@/lib/utils';
import type { StatusTone } from '@/types/order';

const tones: Record<StatusTone, string> = {
    warning: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
    info: 'border-sky-400/40 bg-sky-400/10 text-sky-300',
    success: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300',
    neutral: 'border-border bg-secondary text-muted-foreground',
    danger: 'border-red-400/40 bg-red-400/10 text-red-300',
};

export default function OrderStatusPill({
    label,
    tone,
    className,
}: {
    label: string;
    tone: StatusTone;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full border px-3 py-1 label-spec whitespace-nowrap',
                tones[tone],
                className,
            )}
        >
            {label}
        </span>
    );
}
