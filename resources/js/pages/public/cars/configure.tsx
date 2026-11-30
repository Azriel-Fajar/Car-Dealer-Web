import { Form, Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import ConfiguratorController from '@/actions/App/Http/Controllers/Public/ConfiguratorController';
import CarPhoto from '@/components/public/car-photo';
import {
    ColorPicker,
    MultiOptionPicker,
    SingleOptionPicker,
    Step,
    StepNav,
} from '@/components/public/configurator-steps';
import type { ConfiguratorStep } from '@/components/public/configurator-steps';
import {
    PriceSummaryBar,
    PriceSummaryPanel,
} from '@/components/public/price-summary';
import SectionLabel from '@/components/public/section-label';
import { quoteConfiguration } from '@/lib/pricing';
import cars from '@/routes/cars';
import type {
    CarColor,
    CarDetail,
    ConfiguratorOption,
    ConfiguratorOptionGroups,
} from '@/types/catalog';

type Props = {
    car: CarDetail;
    options: ConfiguratorOptionGroups;
    booking_fee: number;
};

export default function CarConfigure({ car, options, booking_fee }: Props) {
    const fullName = `${car.brand.name} ${car.name}`;
    const [colorId, setColorId] = useState<number | null>(
        car.colors[0]?.id ?? null,
    );
    const [wheelsId, setWheelsId] = useState<number | null>(null);
    const [interiorId, setInteriorId] = useState<number | null>(null);
    const [packageIds, setPackageIds] = useState<number[]>([]);

    const color = car.colors.find((item) => item.id === colorId) ?? null;
    const optionIds = [
        ...(wheelsId === null ? [] : [wheelsId]),
        ...(interiorId === null ? [] : [interiorId]),
        ...packageIds,
    ];
    const allOptions = [
        ...options.wheels,
        ...options.interior,
        ...options.package,
    ];
    const selectedOptions = allOptions.filter((option) =>
        optionIds.includes(option.id),
    );
    const quote = quoteConfiguration(
        car.base_price,
        color?.price_delta ?? 0,
        selectedOptions.map((option) => option.price),
    );

    // Groups without options are skipped entirely.
    const candidates: (ConfiguratorStep | false)[] = [
        car.colors.length > 0 && { id: 'warna', label: 'Warna' },
        options.wheels.length > 0 && { id: 'velg', label: 'Velg' },
        options.interior.length > 0 && { id: 'interior', label: 'Interior' },
        options.package.length > 0 && { id: 'paket', label: 'Paket' },
        { id: 'ringkasan', label: 'Ringkasan' },
    ];
    const steps = candidates.filter((step) => step !== false);
    const hints: Record<string, string> = {
        warna: `${car.colors.length} pilihan`,
        velg: 'Pilih satu',
        interior: 'Pilih satu',
        paket: 'Boleh lebih dari satu',
    };

    const nameOf = (list: ConfiguratorOption[], id: number | null) =>
        list.find((option) => option.id === id)?.name ?? 'Standar';
    const summary: [string, string][] = [];

    if (color) {
        summary.push(['Warna', color.name]);
    }

    if (options.wheels.length > 0) {
        summary.push(['Velg', nameOf(options.wheels, wheelsId)]);
    }

    if (options.interior.length > 0) {
        summary.push(['Interior', nameOf(options.interior, interiorId)]);
    }

    if (options.package.length > 0) {
        const names = options.package
            .filter((option) => packageIds.includes(option.id))
            .map((option) => option.name);
        summary.push(['Paket', names.join(', ') || 'Tidak ada']);
    }

    return (
        <>
            <Head title={`Konfigurasi ${fullName}`} />

            <Form
                {...ConfiguratorController.store.form(car.slug)}
                transform={() => ({ color_id: colorId, option_ids: optionIds })}
                options={{ preserveScroll: true }}
                className="mx-auto max-w-screen-2xl px-5 pt-28 pb-32 md:px-10 md:pt-36 lg:pb-0"
            >
                {({ processing, errors }) => {
                    const messages = Object.entries(errors)
                        .filter(
                            ([field]) =>
                                field === 'color_id' ||
                                field.startsWith('option_ids'),
                        )
                        .map(([, message]) => message);

                    return (
                        <>
                            <Link
                                href={cars.show.url(car.slug)}
                                className="inline-flex items-center gap-2 label-spec text-muted-foreground transition-colors hover:text-foreground"
                            >
                                <ArrowLeft className="size-3.5" />
                                {fullName}
                            </Link>

                            <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-14">
                                <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
                                    <SectionLabel>Konfigurasi</SectionLabel>
                                    <h1 className="mt-5 font-display text-display-lg font-extrabold break-words uppercase">
                                        {car.name}
                                    </h1>
                                    <div className="mt-8">
                                        <Preview car={car} color={color} />
                                    </div>
                                </div>

                                <div className="min-w-0">
                                    <StepNav steps={steps} />

                                    <div className="mt-8 grid gap-12 pb-12">
                                        {steps.map((step, i) => (
                                            <Step
                                                key={step.id}
                                                step={step}
                                                index={i + 1}
                                                hint={hints[step.id]}
                                            >
                                                {step.id === 'warna' && (
                                                    <ColorPicker
                                                        colors={car.colors}
                                                        value={colorId}
                                                        onChange={setColorId}
                                                    />
                                                )}
                                                {step.id === 'velg' && (
                                                    <SingleOptionPicker
                                                        name="configurator-wheels"
                                                        legend="Pilih velg"
                                                        options={options.wheels}
                                                        value={wheelsId}
                                                        onChange={setWheelsId}
                                                    />
                                                )}
                                                {step.id === 'interior' && (
                                                    <SingleOptionPicker
                                                        name="configurator-interior"
                                                        legend="Pilih interior"
                                                        options={
                                                            options.interior
                                                        }
                                                        value={interiorId}
                                                        onChange={setInteriorId}
                                                    />
                                                )}
                                                {step.id === 'paket' && (
                                                    <MultiOptionPicker
                                                        legend="Pilih paket"
                                                        options={
                                                            options.package
                                                        }
                                                        value={packageIds}
                                                        onChange={setPackageIds}
                                                    />
                                                )}
                                                {step.id === 'ringkasan' && (
                                                    <Summary
                                                        rows={summary}
                                                        showroom={car.showroom}
                                                        messages={messages}
                                                    />
                                                )}
                                            </Step>
                                        ))}
                                    </div>

                                    <PriceSummaryPanel
                                        quote={quote}
                                        bookingFee={booking_fee}
                                        processing={processing}
                                    />
                                </div>
                            </div>

                            <PriceSummaryBar
                                quote={quote}
                                bookingFee={booking_fee}
                                processing={processing}
                            />
                        </>
                    );
                }}
            </Form>
        </>
    );
}

function Summary({
    rows,
    showroom,
    messages,
}: {
    rows: [string, string][];
    showroom: CarDetail['showroom'];
    messages: string[];
}) {
    return (
        <>
            <dl className="grid border-t border-border">
                {[
                    ...rows,
                    [
                        'Showroom',
                        showroom ? `${showroom.name}, ${showroom.city}` : '—',
                    ],
                ].map(([label, value]) => (
                    <div
                        key={label}
                        className="flex items-baseline justify-between gap-6 border-b border-border py-3"
                    >
                        <dt className="label-spec text-muted-foreground">
                            {label}
                        </dt>
                        <dd className="text-right text-sm">{value}</dd>
                    </div>
                ))}
            </dl>
            {messages.length > 0 && (
                <ul
                    role="alert"
                    className="mt-4 grid gap-1 text-sm text-destructive"
                >
                    {messages.map((message) => (
                        <li key={message}>{message}</li>
                    ))}
                </ul>
            )}
        </>
    );
}

/** Large photo that crossfades between colors. */
function Preview({ car, color }: { car: CarDetail; color: CarColor | null }) {
    const reduceMotion = useReducedMotion();
    const alt = `${car.brand.name} ${car.name}${color ? ` warna ${color.name}` : ''}`;

    return (
        <figure>
            <div className="relative aspect-4/3 overflow-hidden rounded-lg bg-secondary md:aspect-16/10">
                <AnimatePresence initial={false}>
                    <motion.div
                        key={color?.id ?? 'cover'}
                        className="absolute inset-0"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{
                            duration: reduceMotion ? 0 : 0.6,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                    >
                        <CarPhoto
                            src={color ? color.image_url : car.cover_url}
                            alt={alt}
                            brand={car.brand.name}
                            priority
                            className="aspect-auto size-full"
                        />
                        {color && !color.image_url && (
                            // No photo for this color: tint the placeholder with its swatch.
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 opacity-50"
                                style={{
                                    background: `radial-gradient(ellipse at 60% 70%, ${color.hex}, transparent 70%)`,
                                }}
                            />
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
            {color && (
                <figcaption className="mt-4 flex items-center gap-3 text-sm text-muted-foreground">
                    <span
                        aria-hidden="true"
                        className="size-3 rounded-full border border-foreground/20"
                        style={{ backgroundColor: color.hex }}
                    />
                    {color.name}
                </figcaption>
            )}
        </figure>
    );
}
