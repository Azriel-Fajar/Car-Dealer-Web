import { Head } from '@inertiajs/react';
import { MapPin, Phone } from 'lucide-react';
import InquiryForm from '@/components/public/inquiry-form';
import SectionLabel from '@/components/public/section-label';
import ShowroomMap from '@/components/public/showroom-map';
import type { Option, Showroom } from '@/types/catalog';

type Props = {
    showrooms: Showroom[];
    services: Option[];
    prefill: {
        service: string | null;
        car: { slug: string; name: string } | null;
    };
};

export default function Contact({ showrooms, services, prefill }: Props) {
    return (
        <>
            <Head title="Hubungi Kami" />

            <div className="mx-auto max-w-screen-2xl px-5 pt-28 pb-32 md:px-10 md:pt-36">
                <SectionLabel>Kontak</SectionLabel>
                <h1 className="mt-5 font-display text-display-lg font-extrabold uppercase">
                    Hubungi kami
                </h1>

                <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-16">
                    <section aria-labelledby="showroom-heading">
                        <h2
                            id="showroom-heading"
                            className="label-spec text-muted-foreground"
                        >
                            Showroom kami
                        </h2>

                        <ShowroomMap
                            showrooms={showrooms}
                            className="relative z-0 mt-5 h-80 w-full overflow-hidden rounded-lg border border-border md:h-[480px]"
                        />

                        <ul className="mt-6 grid gap-4">
                            {showrooms.map((showroom) => (
                                <li
                                    key={showroom.id}
                                    className="rounded-lg border border-border p-5"
                                >
                                    <p className="font-display text-xl font-bold uppercase">
                                        {showroom.name}
                                    </p>
                                    <p className="mt-1 label-spec text-muted-foreground">
                                        {showroom.city}
                                    </p>
                                    <p className="mt-3 flex gap-2 text-sm">
                                        <MapPin
                                            aria-hidden="true"
                                            className="mt-0.5 size-4 shrink-0 text-ember"
                                        />
                                        {showroom.address}
                                    </p>
                                    <a
                                        href={`tel:${showroom.phone.replace(/[^\d+]/g, '')}`}
                                        className="mt-2 inline-flex items-center gap-2 text-sm hover:text-ember"
                                    >
                                        <Phone
                                            aria-hidden="true"
                                            className="size-4 text-ember"
                                        />
                                        {showroom.phone}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section
                        aria-labelledby="inquiry-heading"
                        className="relative"
                    >
                        <h2
                            id="inquiry-heading"
                            className="label-spec text-muted-foreground"
                        >
                            Kirim pesan
                        </h2>
                        <div className="mt-5">
                            <InquiryForm
                                services={services}
                                prefill={prefill}
                            />
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}
