import { useState } from 'react';
import { formatRupiah, formatRupiahShort } from '@/lib/format';
import { simulateCredit } from '@/lib/pricing';
import { cn } from '@/lib/utils';

export type CreditConfig = {
    rate: number;
    down_payment_percents: number[];
    tenor_months: number[];
};

/**
 * Flat-rate credit calculator. Defaults to the card's "mulai" pick (first DP,
 * longest tenor) so the hero installment and this result agree on load.
 */
export default function CreditSimulator({
    price,
    credit,
}: {
    price: number;
    credit: CreditConfig;
}) {
    const [dp, setDp] = useState(credit.down_payment_percents[0] ?? 20);
    const [tenor, setTenor] = useState(credit.tenor_months.at(-1) ?? 60);
    const result = simulateCredit(price, dp, tenor, credit.rate);
    const ratePercent = `${String(credit.rate * 100).replace('.', ',')}%`;

    return (
        <div className="grid overflow-hidden rounded-lg border border-border bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="grid content-start gap-8 p-5 md:p-8">
                <ChipGroup
                    label="Uang muka"
                    options={credit.down_payment_percents}
                    value={dp}
                    onChange={setDp}
                    format={(value) => `${value}%`}
                />
                <ChipGroup
                    label="Tenor"
                    options={credit.tenor_months}
                    value={tenor}
                    onChange={setTenor}
                    format={(value) => `${value} bln`}
                />
                <p className="label-spec text-muted-foreground">
                    Bunga flat {ratePercent} / tahun
                </p>
            </div>

            <div className="relative isolate overflow-hidden border-t border-border bg-secondary/40 p-5 md:p-8 lg:border-t-0 lg:border-l">
                <div
                    aria-hidden="true"
                    className="absolute -top-1/3 -right-1/4 -z-10 size-80 rounded-full bg-ember/15 blur-[100px]"
                />
                <div aria-live="polite">
                    <p className="label-spec text-muted-foreground">
                        Cicilan per bulan
                    </p>
                    <p className="mt-3 font-display text-5xl leading-none font-extrabold text-ember tabular-nums md:text-6xl">
                        {formatRupiahShort(result.monthlyInstallment)}
                        <span className="ml-2 font-mono text-base font-normal text-muted-foreground">
                            / bln
                        </span>
                    </p>
                    <p className="mt-2 font-mono text-sm text-muted-foreground">
                        {formatRupiah(result.monthlyInstallment)} × {tenor}{' '}
                        bulan
                    </p>

                    <dl className="mt-8 divide-y divide-border border-y border-border">
                        {[
                            ['Uang muka', result.downPayment],
                            ['Pokok pinjaman', result.principal],
                            ['Total bunga', result.interest],
                            ['Total pembayaran', result.totalPayment],
                        ].map(([label, amount]) => (
                            <div
                                key={label}
                                className="flex items-baseline justify-between gap-4 py-3"
                            >
                                <dt className="label-spec text-muted-foreground">
                                    {label}
                                </dt>
                                <dd className="font-mono text-sm tabular-nums">
                                    {formatRupiah(Number(amount))}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
                <p className="mt-5 text-sm text-muted-foreground">
                    Simulasi, bukan penawaran final
                </p>
            </div>
        </div>
    );
}

export function ChipGroup({
    label,
    options,
    value,
    onChange,
    format,
}: {
    label: string;
    options: number[];
    value: number;
    onChange: (value: number) => void;
    format: (value: number) => string;
}) {
    return (
        <fieldset>
            <legend className="label-spec text-muted-foreground">
                {label}
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
                {options.map((option) => (
                    <button
                        key={option}
                        type="button"
                        aria-pressed={option === value}
                        onClick={() => onChange(option)}
                        className={cn(
                            'h-10 min-w-16 rounded-full border px-4 font-mono text-sm tabular-nums transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                            option === value
                                ? 'border-ember bg-ember text-ember-foreground'
                                : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                        )}
                    >
                        {format(option)}
                    </button>
                ))}
            </div>
        </fieldset>
    );
}
