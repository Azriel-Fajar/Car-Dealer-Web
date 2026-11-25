import { useState } from 'react';
import { cn } from '@/lib/utils';

type CarPhotoProps = {
    src: string | null;
    alt: string;
    /** Shown as the large faded numeral on the placeholder. */
    index?: number;
    /** Brand name for the placeholder wordmark. */
    brand?: string;
    /** Sizing/aspect classes; defaults to a 16:10 box. */
    className?: string;
    /** Above-the-fold image: eager load with high fetch priority. */
    priority?: boolean;
};

/**
 * Car photo in an aspect-ratio box. Without a usable `src` (none uploaded, or
 * it fails to load) it renders the Fase 1 placeholder: brand wordmark, index
 * numeral and ember glow — never a broken image.
 */
export default function CarPhoto({
    src,
    alt,
    index,
    brand,
    className,
    priority = false,
}: CarPhotoProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const showImage = src !== null && src !== failedSrc;

    return (
        <div
            className={cn(
                '@container relative isolate aspect-16/10 overflow-hidden bg-secondary',
                className,
            )}
        >
            {showImage ? (
                <img
                    src={src}
                    alt={alt}
                    width={1600}
                    height={1000}
                    loading={priority ? 'eager' : 'lazy'}
                    fetchPriority={priority ? 'high' : 'auto'}
                    decoding="async"
                    onError={() => setFailedSrc(src)}
                    className="absolute inset-0 size-full object-cover"
                />
            ) : (
                <div role="img" aria-label={alt} className="absolute inset-0">
                    <div
                        aria-hidden="true"
                        className="absolute -right-1/4 -bottom-1/2 -z-10 size-[110%] rounded-full bg-ember/20 blur-[90px]"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-x-0 top-[62%] h-px bg-linear-to-r from-transparent via-ember/40 to-transparent"
                    />
                    {index !== undefined && (
                        <span
                            aria-hidden="true"
                            className="absolute -bottom-[0.18em] -left-[0.04em] font-display text-[clamp(4rem,38cqw,15rem)] leading-none font-extrabold text-foreground/5 select-none"
                        >
                            {String(index).padStart(2, '0')}
                        </span>
                    )}
                    {brand && (
                        <span
                            aria-hidden="true"
                            className="absolute top-[62%] right-5 -translate-y-[calc(100%+0.5rem)] font-display text-2xl leading-none font-extrabold tracking-[0.06em] text-foreground/15 uppercase"
                        >
                            {brand}
                        </span>
                    )}
                    <span
                        aria-hidden="true"
                        className="absolute right-5 bottom-4 label-spec text-muted-foreground"
                    >
                        Foto unit menyusul
                    </span>
                </div>
            )}
        </div>
    );
}
