import { Link } from '@inertiajs/react';
import { CalendarCheck, LayoutGrid, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import BrandWordmark from '@/components/public/brand-wordmark';
import { usePublicSurface } from '@/hooks/use-public-surface';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

const VISUAL_SRC = '/storage/cars/byd-seal-2024/abu-abu-titanium.webp';

const points = [
    { icon: LayoutGrid, label: 'Katalog terkurasi' },
    { icon: CalendarCheck, label: 'Test drive mudah' },
    { icon: ShieldCheck, label: 'Booking aman' },
];

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    usePublicSurface();
    const [imageFailed, setImageFailed] = useState(false);

    return (
        <div className="surface-public dark relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-background p-4 text-foreground md:p-10">
            <div aria-hidden="true" className="absolute inset-0 -z-10">
                <div className="absolute -top-[30vh] left-1/2 size-[80vw] max-w-[900px] -translate-x-1/2 rounded-full bg-ember/15 blur-[140px]" />
                <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-ember/50 to-transparent" />
            </div>

            {/* Outer radius 24px, padding 8px -> inner visual radius 16px. */}
            <div className="grid w-full max-w-md rounded-3xl border border-border bg-card p-2 shadow-2xl lg:max-w-5xl lg:grid-cols-2">
                <div className="relative isolate hidden min-h-[640px] flex-col justify-end overflow-hidden rounded-2xl bg-secondary p-8 lg:flex">
                    {!imageFailed && (
                        <img
                            src={VISUAL_SRC}
                            alt=""
                            aria-hidden="true"
                            onError={() => setImageFailed(true)}
                            className="absolute inset-0 -z-20 size-full object-cover"
                        />
                    )}
                    <div
                        aria-hidden="true"
                        className="absolute -right-1/4 -bottom-1/4 -z-10 size-[90%] rounded-full bg-ember/25 blur-[100px]"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/40 to-black/20"
                    />

                    <h2 className="font-display text-5xl leading-[0.95] font-extrabold text-balance text-white uppercase">
                        Temukan mobil impian, tanpa ribet.
                    </h2>
                    <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
                        {points.map(({ icon: Icon, label }) => (
                            <li key={label} className="flex items-center gap-2">
                                <Icon className="size-4 text-ember" />
                                {label}
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="flex flex-col justify-center gap-8 px-4 py-10 sm:px-10 lg:px-12">
                    <div className="flex flex-col items-center gap-6">
                        <Link
                            href={home()}
                            className="rounded-sm text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                            <BrandWordmark className="text-2xl" />
                        </Link>

                        <div className="space-y-2 text-center">
                            <h1 className="font-display text-3xl leading-none font-extrabold uppercase">
                                {title}
                            </h1>
                            <p className="text-center text-sm text-balance text-muted-foreground">
                                {description}
                            </p>
                        </div>
                    </div>
                    <div className="mx-auto w-full max-w-sm">{children}</div>
                </div>
            </div>
        </div>
    );
}
