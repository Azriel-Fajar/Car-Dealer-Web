import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { formatRupiah } from '@/lib/format';
import type { ConfigurationQuote } from '@/lib/pricing';
import { cn } from '@/lib/utils';

type Props = {
    quote: ConfigurationQuote;
    bookingFee: number;
    processing: boolean;
};

function CheckoutButton({
    processing,
    className,
}: {
    processing: boolean;
    className?: string;
}) {
    return (
        <Button
            type="submit"
            size="lg"
            disabled={processing}
            className={cn('rounded-full px-6 font-semibold', className)}
        >
            {processing && <Spinner />}
            Checkout
            <ArrowRight className="size-4" />
        </Button>
    );
}

/** Desktop: price breakdown pinned to the bottom of the steps panel. */
export function PriceSummaryPanel({ quote, bookingFee, processing }: Props) {
    const rows: [string, number][] = [
        ['Harga dasar', quote.basePrice],
        ['Warna', quote.colorDelta],
        ['Opsi', quote.optionsTotal],
    ];

    return (
        <div className="sticky bottom-0 z-10 hidden border-t border-border bg-background/90 py-6 backdrop-blur-md lg:block">
            <dl className="grid gap-2 text-sm">
                {rows.map(([label, amount]) => (
                    <div key={label} className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="font-mono tabular-nums">
                            {label === 'Harga dasar' ? '' : '+'}
                            {formatRupiah(amount)}
                        </dd>
                    </div>
                ))}
            </dl>
            <div className="mt-4 flex items-end justify-between gap-6 border-t border-border pt-4">
                <div>
                    <p className="label-spec text-muted-foreground">Total</p>
                    <p
                        aria-live="polite"
                        className="mt-1 font-display text-3xl leading-none font-extrabold tabular-nums"
                    >
                        {formatRupiah(quote.total)}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                        Booking fee {formatRupiah(bookingFee)} dibayar saat
                        checkout.
                    </p>
                </div>
                <CheckoutButton processing={processing} />
            </div>
        </div>
    );
}

/** Mobile: fixed bottom bar with the total and Checkout. */
export function PriceSummaryBar({ quote, bookingFee, processing }: Props) {
    return (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
            <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                    <p className="label-spec text-muted-foreground">Total</p>
                    <p className="font-display text-xl leading-tight font-extrabold tabular-nums">
                        {formatRupiah(quote.total)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                        Booking fee {formatRupiah(bookingFee)}
                    </p>
                </div>
                <CheckoutButton processing={processing} className="shrink-0" />
            </div>
        </div>
    );
}
