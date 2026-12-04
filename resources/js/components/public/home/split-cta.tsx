import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { useReveal } from '@/lib/motion/hooks';
import { cn } from '@/lib/utils';
import { contact } from '@/routes';

const panels = [
    {
        label: '07 - Test Drive',
        title: 'Rasakan Sendiri di Jalan',
        body: 'Pilih unit dan waktu, kami siapkan sisanya.',
        href: contact.url({ query: { service: 'test_drive' } }),
        accent: true,
    },
    {
        label: 'Kontak',
        title: 'Ngobrol Dulu dengan Kami',
        body: 'Tanya stok, kredit, atau tukar tambah. Kami balas cepat.',
        href: contact.url(),
        accent: false,
    },
];

export default function SplitCta() {
    const ref = useReveal<HTMLElement>();

    return (
        <section
            ref={ref}
            aria-label="Hubungi kami"
            className="mx-auto max-w-screen-2xl px-5 pt-8 pb-24 md:px-10 md:pb-32"
        >
            <div className="grid gap-4 md:grid-cols-2 md:gap-6">
                {panels.map((panel) => (
                    <Link
                        key={panel.label}
                        href={panel.href}
                        data-reveal="clip"
                        className={cn(
                            'group relative isolate flex min-h-80 flex-col justify-between gap-12 overflow-hidden rounded-lg border p-6 transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-[28rem] md:p-10',
                            panel.accent
                                ? 'border-ember bg-ember text-ember-foreground'
                                : 'border-border bg-card hover:border-foreground/30',
                        )}
                    >
                        {panel.accent && (
                            <span
                                aria-hidden="true"
                                className="absolute -right-1/4 -bottom-1/2 -z-10 size-[90%] rounded-full bg-white/20 blur-[90px]"
                            />
                        )}
                        <span
                            className={cn(
                                'label-spec',
                                panel.accent
                                    ? 'text-ember-foreground/70'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {panel.label}
                        </span>
                        <span className="flex items-end justify-between gap-6">
                            <span>
                                <span className="block max-w-[12ch] font-display text-5xl leading-[0.9] font-extrabold uppercase md:text-6xl xl:text-7xl">
                                    {panel.title}
                                </span>
                                <span
                                    className={cn(
                                        'mt-4 block max-w-sm text-base leading-relaxed',
                                        panel.accent
                                            ? 'text-ember-foreground/80'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    {panel.body}
                                </span>
                            </span>
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'grid size-14 shrink-0 place-items-center rounded-full border transition-transform duration-300 group-hover:rotate-45',
                                    panel.accent
                                        ? 'border-ember-foreground/30'
                                        : 'border-border group-hover:border-ember group-hover:bg-ember group-hover:text-ember-foreground',
                                )}
                            >
                                <ArrowUpRight className="size-6" />
                            </span>
                        </span>
                    </Link>
                ))}
            </div>
        </section>
    );
}
