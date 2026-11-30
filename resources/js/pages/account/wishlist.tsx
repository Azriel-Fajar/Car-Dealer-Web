import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import CarCard from '@/components/public/car-card';
import SectionLabel from '@/components/public/section-label';
import { Button } from '@/components/ui/button';
import cars from '@/routes/cars';
import type { CarCard as Car } from '@/types/catalog';

export default function Wishlist({ cars: saved }: { cars: Car[] }) {
    return (
        <>
            <Head title="Wishlist" />
            <SectionLabel>Wishlist</SectionLabel>
            <h1 className="mt-5 font-display text-display-lg font-extrabold uppercase">
                Mobil Tersimpan
            </h1>

            {saved.length === 0 ? (
                <div className="mt-10 rounded-lg border border-dashed border-border p-10 text-center">
                    <p className="text-lg">Wishlist kamu masih kosong.</p>
                    <p className="mt-1 text-muted-foreground">
                        Tekan ikon hati pada mobil yang kamu suka untuk
                        menyimpannya di sini.
                    </p>
                    <Button asChild className="mt-6">
                        <Link href={cars.index()}>
                            Jelajahi mobil
                            <ArrowRight className="size-4" />
                        </Link>
                    </Button>
                </div>
            ) : (
                <ul className="mt-10 grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                    {saved.map((car, i) => (
                        <li key={car.id} className="flex">
                            <CarCard car={car} index={i + 1} layout="grid" />
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
