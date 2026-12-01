import { Check } from 'lucide-react';
import { formatRupiah } from '@/lib/format';
import { prefersReducedMotion } from '@/lib/motion/core';
import { getLenis } from '@/lib/motion/lenis';
import { cn } from '@/lib/utils';
import type { CarColor, ConfiguratorOption } from '@/types/catalog';

export type ConfiguratorStep = { id: string; label: string };

function scrollToStep(id: string): void {
    const target = document.getElementById(id);

    if (!target) {
        return;
    }

    const lenis = getLenis();

    // Both paths honour the steps' scroll-mt-28 (fixed header).
    if (lenis) {
        lenis.scrollTo(target);
    } else {
        target.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
    }
}

function priceLabel(price: number): string {
    return price > 0 ? `+${formatRupiah(price)}` : 'Termasuk';
}

/** Jump links to each step; plain buttons, so Tab/Enter reach them. */
export function StepNav({ steps }: { steps: ConfiguratorStep[] }) {
    return (
        <nav aria-label="Langkah konfigurasi">
            <ol className="flex flex-wrap gap-2">
                {steps.map((step, i) => (
                    <li key={step.id}>
                        <button
                            type="button"
                            onClick={() => scrollToStep(step.id)}
                            className="flex h-9 items-center gap-2 rounded-full border border-border px-3 text-sm text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                            <span className="font-mono text-[0.625rem] text-ember">
                                {String(i + 1).padStart(2, '0')}
                            </span>
                            {step.label}
                        </button>
                    </li>
                ))}
            </ol>
        </nav>
    );
}

export function Step({
    step,
    index,
    hint,
    children,
}: {
    step: ConfiguratorStep;
    index: number;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <section
            id={step.id}
            aria-labelledby={`${step.id}-title`}
            className="scroll-mt-28 border-t border-border pt-8"
        >
            <div className="flex items-baseline justify-between gap-4">
                <h2
                    id={`${step.id}-title`}
                    className="flex items-baseline gap-3 font-display text-2xl leading-none font-extrabold uppercase"
                >
                    <span className="font-mono text-xs font-normal text-ember">
                        {String(index).padStart(2, '0')}
                    </span>
                    {step.label}
                </h2>
                {hint && (
                    <p className="label-spec text-muted-foreground">{hint}</p>
                )}
            </div>
            <div className="mt-6">{children}</div>
        </section>
    );
}

const cardClass =
    'relative flex cursor-pointer items-start gap-4 rounded-lg border p-4 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50';

function cardState(checked: boolean): string {
    return checked
        ? 'border-ember bg-ember/5'
        : 'border-border hover:border-foreground/30';
}

function Indicator({ checked, round }: { checked: boolean; round: boolean }) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'mt-0.5 grid size-5 shrink-0 place-items-center border transition-colors',
                round ? 'rounded-full' : 'rounded',
                checked
                    ? 'border-ember bg-ember text-ember-foreground'
                    : 'border-foreground/30',
            )}
        >
            {checked && <Check className="size-3" />}
        </span>
    );
}

/** Native radios (arrow keys move within the group) styled as swatch cards. */
export function ColorPicker({
    colors,
    value,
    onChange,
}: {
    colors: CarColor[];
    value: number | null;
    onChange: (id: number) => void;
}) {
    return (
        <fieldset>
            <legend className="sr-only">Pilih warna</legend>
            <div className="grid gap-3 sm:grid-cols-2">
                {colors.map((color) => {
                    const checked = color.id === value;

                    return (
                        <label
                            key={color.id}
                            className={cn(cardClass, cardState(checked))}
                        >
                            <input
                                type="radio"
                                name="configurator-color"
                                value={color.id}
                                checked={checked}
                                onChange={() => onChange(color.id)}
                                className="sr-only"
                            />
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'size-10 shrink-0 rounded-full border border-foreground/20 ring-2 ring-offset-2 ring-offset-background transition-shadow',
                                    checked ? 'ring-ember' : 'ring-transparent',
                                )}
                                style={{ backgroundColor: color.hex }}
                            />
                            <span className="min-w-0">
                                <span className="block font-medium">
                                    {color.name}
                                </span>
                                <span className="mt-1 block font-mono text-xs text-muted-foreground">
                                    {priceLabel(color.price_delta)}
                                </span>
                            </span>
                        </label>
                    );
                })}
            </div>
        </fieldset>
    );
}

function OptionCard({
    option,
    type,
    name,
    checked,
    onChange,
}: {
    option: Pick<ConfiguratorOption, 'name' | 'description' | 'price'> & {
        image_url?: string | null;
    };
    type: 'radio' | 'checkbox';
    name: string;
    checked: boolean;
    onChange: () => void;
}) {
    return (
        <label className={cn(cardClass, cardState(checked))}>
            <input
                type={type}
                name={name}
                checked={checked}
                onChange={onChange}
                className="sr-only"
            />
            <Indicator checked={checked} round={type === 'radio'} />
            <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">{option.name}</span>
                    <span className="shrink-0 font-mono text-xs text-ember">
                        {priceLabel(option.price)}
                    </span>
                </span>
                {option.description && (
                    <span className="mt-1 block text-sm text-muted-foreground">
                        {option.description}
                    </span>
                )}
            </span>
            {option.image_url && (
                <img
                    src={option.image_url}
                    alt=""
                    width={64}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    className="size-16 shrink-0 rounded-md object-cover"
                />
            )}
        </label>
    );
}

/** Single choice with a "Standar" card meaning none (velg, interior). */
export function SingleOptionPicker({
    name,
    legend,
    options,
    value,
    onChange,
}: {
    name: string;
    legend: string;
    options: ConfiguratorOption[];
    value: number | null;
    onChange: (id: number | null) => void;
}) {
    return (
        <fieldset>
            <legend className="sr-only">{legend}</legend>
            <div className="grid gap-3">
                <OptionCard
                    option={{
                        name: 'Standar',
                        description: 'Bawaan pabrik, tanpa biaya tambahan.',
                        price: 0,
                    }}
                    type="radio"
                    name={name}
                    checked={value === null}
                    onChange={() => onChange(null)}
                />
                {options.map((option) => (
                    <OptionCard
                        key={option.id}
                        option={option}
                        type="radio"
                        name={name}
                        checked={value === option.id}
                        onChange={() => onChange(option.id)}
                    />
                ))}
            </div>
        </fieldset>
    );
}

/** Any number of packages. */
export function MultiOptionPicker({
    legend,
    options,
    value,
    onChange,
}: {
    legend: string;
    options: ConfiguratorOption[];
    value: number[];
    onChange: (ids: number[]) => void;
}) {
    return (
        <fieldset>
            <legend className="sr-only">{legend}</legend>
            <div className="grid gap-3">
                {options.map((option) => {
                    const checked = value.includes(option.id);

                    return (
                        <OptionCard
                            key={option.id}
                            option={option}
                            type="checkbox"
                            name="configurator-package"
                            checked={checked}
                            onChange={() =>
                                onChange(
                                    checked
                                        ? value.filter((id) => id !== option.id)
                                        : [...value, option.id],
                                )
                            }
                        />
                    );
                })}
            </div>
        </fieldset>
    );
}
