import SectionLabel from '@/components/public/section-label';
import { useReveal } from '@/lib/motion/hooks';

const services = [
    {
        index: '01',
        title: 'Jual Beli',
        body: 'Mobil baru dan bekas terkurasi, lengkap dengan riwayat servis dan inspeksi menyeluruh sebelum sampai di tangan Anda.',
    },
    {
        index: '02',
        title: 'Kredit',
        body: 'Simulasi cicilan transparan bersama mitra leasing tepercaya. Tanpa biaya tersembunyi, tanpa kejutan di akhir.',
    },
    {
        index: '03',
        title: 'Servis & Trade-in',
        body: 'Tukar tambah mobil lama Anda dengan penilaian yang jujur, lalu rawat unit berikutnya di bengkel kami.',
    },
];

export default function Services() {
    const ref = useReveal<HTMLElement>();

    return (
        <section
            ref={ref}
            aria-labelledby="layanan-judul"
            className="mx-auto max-w-screen-2xl px-5 py-24 md:px-10 md:py-40"
        >
            <div data-reveal>
                <SectionLabel>03 — Layanan</SectionLabel>
                <h2
                    id="layanan-judul"
                    className="mt-6 max-w-[14ch] font-display text-display-lg font-extrabold uppercase"
                >
                    Satu Tempat, Semua Urusan
                </h2>
            </div>

            <ol className="mt-14 border-t border-border md:mt-20">
                {services.map((service) => (
                    <li
                        key={service.index}
                        data-reveal
                        className="grid gap-3 border-b border-border py-9 md:grid-cols-[6rem_minmax(0,1fr)_minmax(0,26rem)] md:items-baseline md:gap-8 md:py-14"
                    >
                        <span className="font-mono text-sm text-ember">
                            {service.index}
                        </span>
                        <h3 className="font-display text-4xl leading-none font-extrabold uppercase md:text-6xl">
                            {service.title}
                        </h3>
                        <p className="text-base leading-relaxed text-muted-foreground">
                            {service.body}
                        </p>
                    </li>
                ))}
            </ol>
        </section>
    );
}
