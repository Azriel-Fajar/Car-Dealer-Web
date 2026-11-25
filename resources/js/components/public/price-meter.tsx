import { cn } from '@/lib/utils';
import type { PriceMeter as Rating } from '@/types/catalog';

const levels: Record<Rating, { label: string; filled: number }> = {
    great: { label: 'Great deal', filled: 3 },
    fair: { label: 'Fair price', filled: 2 },
};

const SEGMENTS = 3;

/** Price vs. the category median; renders nothing when there is no rating. */
export default function PriceMeter({
    rating,
    className,
}: {
    rating: Rating | null;
    className?: string;
}) {
    if (rating === null) {
        return null;
    }

    const { label, filled } = levels[rating];

    return (
        <div className={cn('flex items-center gap-3', className)}>
            <div aria-hidden="true" className="flex gap-1">
                {Array.from({ length: SEGMENTS }, (_, i) => (
                    <span
                        key={i}
                        className={cn(
                            'h-1 w-5 rounded-full',
                            i < filled
                                ? rating === 'great'
                                    ? 'bg-ember'
                                    : 'bg-foreground/70'
                                : 'bg-foreground/15',
                        )}
                    />
                ))}
            </div>
            <span
                className={cn(
                    'label-spec',
                    rating === 'great' ? 'text-ember' : 'text-foreground/80',
                )}
            >
                {label}
            </span>
        </div>
    );
}
