import SectionLabel from '@/components/public/section-label';
import { useReveal } from '@/lib/motion/hooks';

const quotes = [
    {
        name: 'Rani',
        context: 'Pembeli · Kredit',
        quote: 'Simulasi cicilannya sama persis dengan yang saya bayar tiap bulan. Tidak ada biaya yang tiba-tiba muncul di akhir.',
    },
    {
        name: 'Dimas',
        context: 'Trade-in',
        quote: 'Mobil lama saya dinilai jujur dan cepat. Sore itu juga saya sudah pulang membawa unit baru.',
    },
    {
        name: 'Yusuf',
        context: 'Test Drive',
        quote: 'Jadwal test drive diatur sesuai waktu saya, dan tidak ada yang memaksa untuk langsung membeli.',
    },
];

export default function Testimonials() {
    const ref = useReveal<HTMLElement>();

    return (
        <section
            ref={ref}
            aria-labelledby="testimoni-judul"
            className="mx-auto max-w-screen-2xl px-5 py-24 md:px-10 md:py-32"
        >
            <div data-reveal>
                <SectionLabel>06 — Kata Mereka</SectionLabel>
                <h2
                    id="testimoni-judul"
                    className="mt-6 max-w-[14ch] font-display text-display-lg font-extrabold uppercase"
                >
                    Cerita Pelanggan
                </h2>
            </div>

            <ul className="mt-12 grid gap-4 md:mt-16 md:gap-6 lg:grid-cols-3">
                {quotes.map((item, i) => (
                    <li
                        key={item.name}
                        data-reveal
                        className="rounded-lg border border-border bg-card p-6 md:p-8"
                    >
                        <figure className="flex h-full flex-col justify-between gap-10">
                            <blockquote className="text-lg leading-relaxed text-pretty md:text-xl">
                                <span
                                    aria-hidden="true"
                                    className="mb-4 block font-display text-6xl leading-none font-extrabold text-ember"
                                >
                                    “
                                </span>
                                {item.quote}
                            </blockquote>
                            <figcaption className="flex items-baseline justify-between gap-4 border-t border-border pt-5">
                                <span className="font-display text-2xl leading-none font-extrabold uppercase">
                                    {item.name}
                                </span>
                                <span className="label-spec text-muted-foreground">
                                    {String(i + 1).padStart(2, '0')} ·{' '}
                                    {item.context}
                                </span>
                            </figcaption>
                        </figure>
                    </li>
                ))}
            </ul>
        </section>
    );
}
