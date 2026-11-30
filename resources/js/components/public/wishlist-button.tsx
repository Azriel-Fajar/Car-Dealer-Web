import { router, usePage } from '@inertiajs/react';
import { Heart } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { login } from '@/routes';
import wishlist from '@/routes/wishlist';

/** ♡ toggle: customers save to their wishlist, guests get a login hint, staff see nothing. */
export default function WishlistButton({
    carId,
    slug,
    className,
}: {
    carId: number;
    slug: string;
    className?: string;
}) {
    const { auth } = usePage().props;
    const [optimistic, setOptimistic] = useState<boolean | null>(null);
    const user = auth.user;

    if (user !== null && user.role !== 'customer') {
        return null;
    }

    const saved = optimistic ?? auth.wishlist.includes(carId);
    const label = saved ? 'Hapus dari wishlist' : 'Simpan ke wishlist';

    const toggle = () => {
        if (user === null) {
            toast.error('Masuk untuk menyimpan mobil.', {
                action: {
                    label: 'Masuk',
                    onClick: () => router.visit(login()),
                },
            });

            return;
        }

        setOptimistic(!saved);
        router.post(
            wishlist.toggle.url(slug),
            {},
            {
                preserveScroll: true,
                only: ['auth', 'cars'],
                onFinish: () => setOptimistic(null),
            },
        );
    };

    return (
        <button
            type="button"
            aria-pressed={saved}
            aria-label={label}
            title={label}
            onClick={toggle}
            className={cn(
                'relative z-10 grid size-10 place-items-center rounded-full border bg-background/60 backdrop-blur transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                saved
                    ? 'border-ember text-ember'
                    : 'border-foreground/20 text-foreground hover:border-ember hover:text-ember',
                className,
            )}
        >
            <Heart
                aria-hidden="true"
                className={cn('size-4', saved && 'fill-current')}
            />
        </button>
    );
}
