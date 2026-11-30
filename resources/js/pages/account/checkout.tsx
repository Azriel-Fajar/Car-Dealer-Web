import { Form, Head, Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import CheckoutController from '@/actions/App/Http/Controllers/Account/CheckoutController';
import InputError from '@/components/input-error';
import CarPhoto from '@/components/public/car-photo';
import { ChipGroup } from '@/components/public/credit-simulator';
import type { CreditConfig } from '@/components/public/credit-simulator';
import SectionLabel from '@/components/public/section-label';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { formatRupiah } from '@/lib/format';
import { simulateCredit } from '@/lib/pricing';
import { cn } from '@/lib/utils';
import cars from '@/routes/cars';
import type { CarCard } from '@/types/catalog';

type Scheme = 'cash' | 'credit';
type Delivery = 'pickup' | 'delivery';

type Props = {
    configuration: {
        id: number;
        car: CarCard;
        color: { name: string; hex: string } | null;
        options: { group: string; name: string; price: number }[];
        total_price: number;
    };
    user: { name: string; email: string; phone: string | null };
    showrooms: { id: number; name: string; city: string }[];
    credit: CreditConfig;
    booking_fee: number;
    default_showroom_id: number | null;
};

const STEPS = [
    'Data Kontak',
    'Skema Pembayaran',
    'Pengiriman',
    'Review',
] as const;

/** Server validation errors jump back to the step that owns the field. */
const FIELD_STEP: Record<string, number> = {
    phone: 0,
    payment_scheme: 1,
    dp_percent: 1,
    tenor_months: 1,
    delivery_method: 2,
    showroom_id: 2,
    delivery_address: 2,
};

const textareaClass =
    'w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm';

export default function Checkout({
    configuration,
    user,
    showrooms,
    credit,
    booking_fee,
    default_showroom_id,
}: Props) {
    const { car } = configuration;
    const fullName = `${car.brand.name} ${car.name} ${car.year}`;
    const [step, setStep] = useState(0);
    const [phone, setPhone] = useState(user.phone ?? '');
    const [scheme, setScheme] = useState<Scheme>('cash');
    const [dp, setDp] = useState(credit.down_payment_percents[0] ?? 20);
    const [tenor, setTenor] = useState(credit.tenor_months.at(-1) ?? 60);
    const [delivery, setDelivery] = useState<Delivery>('pickup');
    const [showroomId, setShowroomId] = useState<number | null>(
        default_showroom_id ?? showrooms[0]?.id ?? null,
    );
    const [address, setAddress] = useState('');
    const [notes, setNotes] = useState('');

    const simulation = simulateCredit(
        configuration.total_price,
        dp,
        tenor,
        credit.rate,
    );
    const showroom = showrooms.find((item) => item.id === showroomId);
    const isLast = step === STEPS.length - 1;

    const payload = () => ({
        configuration_id: configuration.id,
        phone,
        payment_scheme: scheme,
        ...(scheme === 'credit' ? { dp_percent: dp, tenor_months: tenor } : {}),
        delivery_method: delivery,
        ...(delivery === 'pickup'
            ? { showroom_id: showroomId }
            : { delivery_address: address }),
        notes: notes || null,
    });

    return (
        <>
            <Head title="Checkout" />

            <Form
                {...CheckoutController.store.form()}
                transform={payload}
                options={{ preserveScroll: true }}
                onError={(errors) => {
                    const owners = Object.keys(errors).map(
                        (field) => FIELD_STEP[field] ?? STEPS.length - 1,
                    );
                    setStep(Math.min(...owners));
                }}
                className="mx-auto max-w-screen-2xl px-5 pt-28 pb-24 md:px-10 md:pt-36"
            >
                {({ processing, errors }) => (
                    <>
                        <Link
                            href={cars.configure.url(car.slug)}
                            className="inline-flex items-center gap-2 label-spec text-muted-foreground transition-colors hover:text-foreground"
                        >
                            <ArrowLeft className="size-3.5" />
                            Ubah konfigurasi
                        </Link>

                        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-14">
                            <div className="min-w-0">
                                <SectionLabel>Checkout</SectionLabel>
                                <h1 className="mt-5 font-display text-display-lg font-extrabold break-words uppercase">
                                    {car.name}
                                </h1>

                                <nav
                                    aria-label="Langkah checkout"
                                    className="mt-10"
                                >
                                    <ol className="flex flex-wrap gap-2">
                                        {STEPS.map((label, i) => (
                                            <li key={label}>
                                                <button
                                                    type="button"
                                                    aria-current={
                                                        i === step
                                                            ? 'step'
                                                            : undefined
                                                    }
                                                    onClick={() => setStep(i)}
                                                    className={cn(
                                                        'flex h-9 items-center gap-2 rounded-full border px-3 text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                                                        i === step
                                                            ? 'border-ember text-foreground'
                                                            : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                                                    )}
                                                >
                                                    <span className="font-mono text-[0.625rem] text-ember">
                                                        {i < step ? (
                                                            <Check className="size-3" />
                                                        ) : (
                                                            String(
                                                                i + 1,
                                                            ).padStart(2, '0')
                                                        )}
                                                    </span>
                                                    {label}
                                                </button>
                                            </li>
                                        ))}
                                    </ol>
                                </nav>

                                <section
                                    aria-labelledby="checkout-step-title"
                                    className="mt-8 border-t border-border pt-8"
                                >
                                    <h2
                                        id="checkout-step-title"
                                        className="flex items-baseline gap-3 font-display text-2xl leading-none font-extrabold uppercase"
                                    >
                                        <span className="font-mono text-xs font-normal text-ember">
                                            {String(step + 1).padStart(2, '0')}
                                        </span>
                                        {STEPS[step]}
                                    </h2>

                                    <div className="mt-6 grid gap-6">
                                        {step === 0 && (
                                            <>
                                                <ReadOnly
                                                    label="Nama"
                                                    value={user.name}
                                                />
                                                <ReadOnly
                                                    label="Email"
                                                    value={user.email}
                                                />
                                                <div className="grid gap-2">
                                                    <Label htmlFor="phone">
                                                        Nomor telepon
                                                    </Label>
                                                    <Input
                                                        id="phone"
                                                        type="tel"
                                                        autoComplete="tel"
                                                        placeholder="0812 3456 7890"
                                                        value={phone}
                                                        aria-invalid={
                                                            !!errors.phone
                                                        }
                                                        onChange={(event) =>
                                                            setPhone(
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        onKeyDown={(event) => {
                                                            // Enter moves on instead of submitting the order.
                                                            if (
                                                                event.key ===
                                                                'Enter'
                                                            ) {
                                                                event.preventDefault();
                                                                setStep(1);
                                                            }
                                                        }}
                                                    />
                                                    <InputError
                                                        message={errors.phone}
                                                    />
                                                </div>
                                            </>
                                        )}

                                        {step === 1 && (
                                            <>
                                                <ChoiceGroup
                                                    legend="Skema pembayaran"
                                                    name="payment_scheme"
                                                    value={scheme}
                                                    onChange={setScheme}
                                                    choices={[
                                                        {
                                                            value: 'cash',
                                                            label: 'Tunai',
                                                            hint: 'Bayar penuh saat serah terima',
                                                        },
                                                        {
                                                            value: 'credit',
                                                            label: 'Kredit',
                                                            hint: `Bunga flat ${String(credit.rate * 100).replace('.', ',')}% / tahun`,
                                                        },
                                                    ]}
                                                />
                                                <InputError
                                                    message={
                                                        errors.payment_scheme
                                                    }
                                                />
                                                {scheme === 'credit' && (
                                                    <div className="grid gap-6 rounded-lg border border-border bg-card p-5">
                                                        <ChipGroup
                                                            label="Uang muka"
                                                            options={
                                                                credit.down_payment_percents
                                                            }
                                                            value={dp}
                                                            onChange={setDp}
                                                            format={(value) =>
                                                                `${value}%`
                                                            }
                                                        />
                                                        <InputError
                                                            message={
                                                                errors.dp_percent
                                                            }
                                                        />
                                                        <ChipGroup
                                                            label="Tenor"
                                                            options={
                                                                credit.tenor_months
                                                            }
                                                            value={tenor}
                                                            onChange={setTenor}
                                                            format={(value) =>
                                                                `${value} bln`
                                                            }
                                                        />
                                                        <InputError
                                                            message={
                                                                errors.tenor_months
                                                            }
                                                        />
                                                        <div aria-live="polite">
                                                            <p className="label-spec text-muted-foreground">
                                                                Cicilan per
                                                                bulan
                                                            </p>
                                                            <p className="mt-2 font-display text-4xl leading-none font-extrabold text-ember tabular-nums">
                                                                {formatRupiah(
                                                                    simulation.monthlyInstallment,
                                                                )}
                                                            </p>
                                                            <p className="mt-2 font-mono text-sm text-muted-foreground">
                                                                Uang muka{' '}
                                                                {formatRupiah(
                                                                    simulation.downPayment,
                                                                )}{' '}
                                                                · {tenor} bulan
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        )}

                                        {step === 2 && (
                                            <>
                                                <ChoiceGroup
                                                    legend="Metode pengiriman"
                                                    name="delivery_method"
                                                    value={delivery}
                                                    onChange={setDelivery}
                                                    choices={[
                                                        {
                                                            value: 'pickup',
                                                            label: 'Ambil di Showroom',
                                                            hint: 'Serah terima di showroom pilihan',
                                                        },
                                                        {
                                                            value: 'delivery',
                                                            label: 'Diantar',
                                                            hint: 'Unit dikirim ke alamat Anda',
                                                        },
                                                    ]}
                                                />
                                                <InputError
                                                    message={
                                                        errors.delivery_method
                                                    }
                                                />
                                                {delivery === 'pickup' ? (
                                                    <fieldset className="grid gap-2">
                                                        <legend className="mb-3 label-spec text-muted-foreground">
                                                            Showroom
                                                        </legend>
                                                        {showrooms.map(
                                                            (item) => (
                                                                <RadioCard
                                                                    key={
                                                                        item.id
                                                                    }
                                                                    name="showroom_id"
                                                                    checked={
                                                                        item.id ===
                                                                        showroomId
                                                                    }
                                                                    onChange={() =>
                                                                        setShowroomId(
                                                                            item.id,
                                                                        )
                                                                    }
                                                                    label={
                                                                        item.name
                                                                    }
                                                                    hint={
                                                                        item.city
                                                                    }
                                                                />
                                                            ),
                                                        )}
                                                        <InputError
                                                            message={
                                                                errors.showroom_id
                                                            }
                                                        />
                                                    </fieldset>
                                                ) : (
                                                    <div className="grid gap-2">
                                                        <Label htmlFor="delivery_address">
                                                            Alamat pengiriman
                                                        </Label>
                                                        <textarea
                                                            id="delivery_address"
                                                            rows={4}
                                                            maxLength={500}
                                                            value={address}
                                                            aria-invalid={
                                                                !!errors.delivery_address
                                                            }
                                                            onChange={(event) =>
                                                                setAddress(
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="Jalan, nomor, kecamatan, kota"
                                                            className={
                                                                textareaClass
                                                            }
                                                        />
                                                        <InputError
                                                            message={
                                                                errors.delivery_address
                                                            }
                                                        />
                                                    </div>
                                                )}
                                            </>
                                        )}

                                        {step === 3 && (
                                            <>
                                                <dl className="grid border-t border-border">
                                                    {[
                                                        ['Mobil', fullName],
                                                        [
                                                            'Warna',
                                                            configuration.color
                                                                ?.name ?? '—',
                                                        ],
                                                        ...configuration.options.map(
                                                            (option) => [
                                                                option.group,
                                                                option.name,
                                                            ],
                                                        ),
                                                        [
                                                            'Kontak',
                                                            `${user.name} · ${phone || '—'}`,
                                                        ],
                                                        [
                                                            'Pembayaran',
                                                            scheme === 'cash'
                                                                ? 'Tunai'
                                                                : `Kredit · DP ${dp}% · ${tenor} bln · ${formatRupiah(simulation.monthlyInstallment)}/bln`,
                                                        ],
                                                        [
                                                            'Pengiriman',
                                                            delivery ===
                                                            'pickup'
                                                                ? `Ambil di ${showroom ? `${showroom.name}, ${showroom.city}` : '—'}`
                                                                : `Diantar ke ${address || '—'}`,
                                                        ],
                                                    ].map(
                                                        ([label, value], i) => (
                                                            <div
                                                                key={`${label}-${i}`}
                                                                className="flex items-baseline justify-between gap-6 border-b border-border py-3"
                                                            >
                                                                <dt className="label-spec text-muted-foreground">
                                                                    {label}
                                                                </dt>
                                                                <dd className="text-right text-sm break-words">
                                                                    {value}
                                                                </dd>
                                                            </div>
                                                        ),
                                                    )}
                                                </dl>
                                                <div className="grid gap-2">
                                                    <Label htmlFor="notes">
                                                        Catatan (opsional)
                                                    </Label>
                                                    <textarea
                                                        id="notes"
                                                        rows={3}
                                                        maxLength={1000}
                                                        value={notes}
                                                        onChange={(event) =>
                                                            setNotes(
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        className={
                                                            textareaClass
                                                        }
                                                    />
                                                    <InputError
                                                        message={
                                                            errors.notes ??
                                                            errors.configuration_id
                                                        }
                                                    />
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    <div className="mt-10 flex items-center justify-between gap-4">
                                        {step > 0 ? (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                className="rounded-full"
                                                onClick={() =>
                                                    setStep(step - 1)
                                                }
                                            >
                                                <ArrowLeft className="size-4" />
                                                Kembali
                                            </Button>
                                        ) : (
                                            <span />
                                        )}
                                        {/* Distinct keys: React must not turn the clicked "Lanjut" into a submit button mid-click. */}
                                        {isLast ? (
                                            <Button
                                                key="submit"
                                                type="submit"
                                                size="lg"
                                                disabled={processing}
                                                data-magnetic
                                                className="rounded-full px-6 font-semibold"
                                            >
                                                {processing && <Spinner />}
                                                Buat Pesanan
                                                <ArrowRight className="size-4" />
                                            </Button>
                                        ) : (
                                            <Button
                                                key="next"
                                                type="button"
                                                size="lg"
                                                className="rounded-full px-6 font-semibold"
                                                onClick={() =>
                                                    setStep(step + 1)
                                                }
                                            >
                                                Lanjut
                                                <ArrowRight className="size-4" />
                                            </Button>
                                        )}
                                    </div>
                                </section>
                            </div>

                            <aside
                                aria-label="Ringkasan pesanan"
                                className="min-w-0 lg:sticky lg:top-28 lg:self-start"
                            >
                                <div className="overflow-hidden rounded-lg border border-border bg-card">
                                    <CarPhoto
                                        src={car.cover_url}
                                        alt={fullName}
                                        brand={car.brand.name}
                                    />
                                    <div className="p-5 md:p-6">
                                        <p className="label-spec text-muted-foreground">
                                            {car.brand.name}
                                        </p>
                                        <p className="mt-1 font-display text-2xl font-extrabold uppercase">
                                            {car.name} {car.year}
                                        </p>
                                        {configuration.color && (
                                            <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                                                <span
                                                    aria-hidden="true"
                                                    className="size-3 rounded-full border border-foreground/20"
                                                    style={{
                                                        backgroundColor:
                                                            configuration.color
                                                                .hex,
                                                    }}
                                                />
                                                {configuration.color.name}
                                            </p>
                                        )}
                                        {configuration.options.length > 0 && (
                                            <ul className="mt-4 grid gap-2 text-sm">
                                                {configuration.options.map(
                                                    (option) => (
                                                        <li
                                                            key={`${option.group}-${option.name}`}
                                                            className="flex justify-between gap-4"
                                                        >
                                                            <span className="text-muted-foreground">
                                                                {option.group}:{' '}
                                                                {option.name}
                                                            </span>
                                                            <span className="font-mono tabular-nums">
                                                                {option.price >
                                                                0
                                                                    ? `+${formatRupiah(option.price)}`
                                                                    : 'Termasuk'}
                                                            </span>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        )}
                                        <dl className="mt-6 grid gap-2 border-t border-border pt-4 text-sm">
                                            <div className="flex justify-between gap-4">
                                                <dt className="text-muted-foreground">
                                                    Subtotal
                                                </dt>
                                                <dd className="font-mono tabular-nums">
                                                    {formatRupiah(
                                                        configuration.total_price,
                                                    )}
                                                </dd>
                                            </div>
                                            <div className="flex items-end justify-between gap-4 border-t border-border pt-4">
                                                <dt className="label-spec text-muted-foreground">
                                                    Bayar sekarang (booking fee)
                                                </dt>
                                                <dd className="font-display text-2xl font-extrabold text-ember tabular-nums">
                                                    {formatRupiah(booking_fee)}
                                                </dd>
                                            </div>
                                        </dl>
                                    </div>
                                </div>
                            </aside>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
    return (
        <div className="grid gap-1">
            <p className="label-spec text-muted-foreground">{label}</p>
            <p className="text-base">{value}</p>
        </div>
    );
}

function RadioCard({
    name,
    checked,
    onChange,
    label,
    hint,
}: {
    name: string;
    checked: boolean;
    onChange: () => void;
    label: string;
    hint?: string;
}) {
    return (
        <label
            className={cn(
                'flex cursor-pointer items-start gap-4 rounded-lg border p-4 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
                checked
                    ? 'border-ember bg-ember/5'
                    : 'border-border hover:border-foreground/30',
            )}
        >
            <input
                type="radio"
                name={name}
                checked={checked}
                onChange={onChange}
                className="sr-only"
            />
            <span
                aria-hidden="true"
                className={cn(
                    'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition-colors',
                    checked
                        ? 'border-ember bg-ember text-ember-foreground'
                        : 'border-foreground/30',
                )}
            >
                {checked && <Check className="size-3" />}
            </span>
            <span className="grid gap-1">
                <span className="font-medium">{label}</span>
                {hint && (
                    <span className="text-sm text-muted-foreground">
                        {hint}
                    </span>
                )}
            </span>
        </label>
    );
}

function ChoiceGroup<T extends string>({
    legend,
    name,
    value,
    onChange,
    choices,
}: {
    legend: string;
    name: string;
    value: T;
    onChange: (value: T) => void;
    choices: { value: T; label: string; hint: string }[];
}) {
    return (
        <fieldset>
            <legend className="sr-only">{legend}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
                {choices.map((choice) => (
                    <RadioCard
                        key={choice.value}
                        name={name}
                        checked={choice.value === value}
                        onChange={() => onChange(choice.value)}
                        label={choice.label}
                        hint={choice.hint}
                    />
                ))}
            </div>
        </fieldset>
    );
}
