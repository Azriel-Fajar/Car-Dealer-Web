import { Check } from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { OrderStatusValue, TimelineEntry } from '@/types/order';

const FLOW: { value: OrderStatusValue; label: string }[] = [
    { value: 'pending_payment', label: 'Menunggu Pembayaran' },
    { value: 'waiting_verification', label: 'Menunggu Verifikasi' },
    { value: 'booking_paid', label: 'Booking Lunas' },
    { value: 'processing', label: 'Diproses' },
    { value: 'ready', label: 'Unit Siap' },
    { value: 'completed', label: 'Selesai' },
];

/** Vertical timeline: reached steps show their latest note and time; later steps stay greyed out. */
export default function OrderTimeline({
    entries,
    current,
}: {
    entries: TimelineEntry[];
    current: OrderStatusValue;
}) {
    const latest = (status: OrderStatusValue) =>
        [...entries].reverse().find((entry) => entry.status === status);
    const cancelled = current === 'cancelled';
    const currentIndex = FLOW.findIndex((step) => step.value === current);
    const reachedIndex = cancelled
        ? Math.max(
              0,
              ...entries.map((entry) =>
                  FLOW.findIndex((step) => step.value === entry.status),
              ),
          )
        : currentIndex;
    const cancelledEntry = latest('cancelled');

    return (
        <ol aria-label="Riwayat status pesanan" className="grid">
            {FLOW.map((step, index) => {
                const entry = latest(step.value);
                const reached = index <= reachedIndex;
                const isCurrent = !cancelled && index === currentIndex;

                return (
                    <li
                        key={step.value}
                        aria-current={isCurrent ? 'step' : undefined}
                        className="relative flex gap-4 pb-6 last:pb-0"
                    >
                        {index < FLOW.length - 1 && (
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'absolute top-6 bottom-0 left-[0.6875rem] w-px',
                                    index < reachedIndex
                                        ? 'bg-ember'
                                        : 'bg-border',
                                )}
                            />
                        )}
                        <span
                            aria-hidden="true"
                            className={cn(
                                'relative z-10 grid size-6 shrink-0 place-items-center rounded-full border',
                                reached
                                    ? 'border-ember bg-ember text-ember-foreground'
                                    : 'border-border bg-background',
                                isCurrent && 'ring-4 ring-ember/25',
                            )}
                        >
                            {reached && index < reachedIndex && (
                                <Check className="size-3.5" />
                            )}
                        </span>
                        <div
                            className={cn(
                                'min-w-0',
                                !reached && 'text-muted-foreground/60',
                            )}
                        >
                            <p className="text-sm leading-6 font-semibold">
                                {step.label}
                            </p>
                            {entry && (
                                <>
                                    <p className="font-mono text-xs text-muted-foreground">
                                        {formatDateTime(entry.at)}
                                    </p>
                                    {entry.note && (
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {entry.note}
                                        </p>
                                    )}
                                </>
                            )}
                        </div>
                    </li>
                );
            })}
            {cancelled && (
                <li className="relative flex gap-4 pt-6">
                    <span
                        aria-hidden="true"
                        className="relative z-10 size-6 shrink-0 rounded-full border border-red-400 bg-red-400/20"
                    />
                    <div>
                        <p className="text-sm leading-6 font-semibold text-red-300">
                            Dibatalkan
                        </p>
                        {cancelledEntry && (
                            <>
                                <p className="font-mono text-xs text-muted-foreground">
                                    {formatDateTime(cancelledEntry.at)}
                                </p>
                                {cancelledEntry.note && (
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {cancelledEntry.note}
                                    </p>
                                )}
                            </>
                        )}
                    </div>
                </li>
            )}
        </ol>
    );
}
