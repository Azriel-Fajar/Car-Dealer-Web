import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import CarPhoto from '@/components/public/car-photo';
import {
    ADVISOR_MAX_CHARS,
    sendAdvisorMessage,
    resetAdvisor,
} from '@/lib/ai-advisor';
import type { AdvisorMessage } from '@/lib/ai-advisor';
import { formatRupiah, formatRupiahShort } from '@/lib/format';
import { cn } from '@/lib/utils';
import { configure, show } from '@/routes/cars';
import type { CarCard } from '@/types/catalog';

type AdvisorProps = {
    enabled: boolean;
    turnstile_site_key: string | null;
};

type TurnstileApi = {
    render: (
        el: HTMLElement,
        options: {
            sitekey: string;
            theme?: 'dark' | 'light' | 'auto';
            callback: (token: string) => void;
            'expired-callback'?: () => void;
        },
    ) => string;
    reset: (id?: string) => void;
    remove: (id?: string) => void;
};

declare global {
    interface Window {
        turnstile?: TurnstileApi;
    }
}

const STORAGE_KEY = 'ai-advisor:messages';
const VERIFIED_KEY = 'ai-advisor:verified';
const TURNSTILE_SRC =
    'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

const QUICK_QUESTIONS = [
    'Mobil keluarga 7 kursi di bawah 500 juta?',
    'SUV irit buat perjalanan luar kota',
    'Rekomendasi mobil listrik',
    'Gimana cara kredit dan berapa DP-nya?',
];

const GREETING: AdvisorMessage = {
    id: 'greeting',
    role: 'assistant',
    text: 'Halo, aku AI Car Advisor. Ceritakan budget, kebutuhan, dan gaya berkendaramu — aku bantu pilih mobil dari katalog kami.',
    cars: [],
};

function loadMessages(): AdvisorMessage[] {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;

        return Array.isArray(parsed) && parsed.length > 0
            ? (parsed as AdvisorMessage[])
            : [GREETING];
    } catch {
        return [GREETING];
    }
}

function loadTurnstile(): Promise<TurnstileApi> {
    if (window.turnstile) {
        return Promise.resolve(window.turnstile);
    }

    return new Promise((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>(
            `script[src="${TURNSTILE_SRC}"]`,
        );
        const script = existing ?? document.createElement('script');
        script.addEventListener('load', () =>
            window.turnstile ? resolve(window.turnstile) : reject(),
        );
        script.addEventListener('error', () => reject());

        if (!existing) {
            script.src = TURNSTILE_SRC;
            script.async = true;
            document.head.appendChild(script);
        }
    });
}

/**
 * Floating AI Car Advisor on public pages. Replies are rendered as plain text
 * (React escapes them); links only come from car slugs returned by the server.
 */
export default function AiAdvisor() {
    const advisor = usePage().props.aiAdvisor as AdvisorProps | undefined;
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<AdvisorMessage[]>([GREETING]);
    const [input, setInput] = useState('');
    const [pending, setPending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
    const [verified, setVerified] = useState(false);
    const honeypot = useRef<HTMLInputElement>(null);
    const panelRef = useRef<HTMLElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const turnstileRef = useRef<HTMLDivElement>(null);
    const widgetId = useRef<string | null>(null);
    const busy = useRef(false);

    const siteKey = advisor?.turnstile_site_key ?? null;
    const needsTurnstile = siteKey !== null && !verified;

    useEffect(() => {
        setMessages(loadMessages());
        setVerified(sessionStorage.getItem(VERIFIED_KEY) === '1');
    }, []);

    useEffect(() => {
        sessionStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(messages.slice(-30)),
        );
    }, [messages]);

    useEffect(() => {
        if (!open) {
            return;
        }

        inputRef.current?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };
        const onPointerDown = (event: PointerEvent) => {
            if (!panelRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        window.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onPointerDown);

        return () => {
            window.removeEventListener('keydown', onKey);
            document.removeEventListener('pointerdown', onPointerDown);
        };
    }, [open]);

    useEffect(() => {
        listRef.current?.scrollTo({
            top: listRef.current.scrollHeight,
            behavior: 'smooth',
        });
    }, [messages, pending, open]);

    useEffect(() => {
        if (cooldown <= 0) {
            return;
        }

        const timer = window.setTimeout(() => setCooldown((s) => s - 1), 1000);

        return () => window.clearTimeout(timer);
    }, [cooldown]);

    useEffect(() => {
        if (!open || !needsTurnstile || !siteKey) {
            return;
        }

        let cancelled = false;
        loadTurnstile()
            .then((api) => {
                if (cancelled || !turnstileRef.current || widgetId.current) {
                    return;
                }

                widgetId.current = api.render(turnstileRef.current, {
                    sitekey: siteKey,
                    theme: 'dark',
                    callback: (token) => setTurnstileToken(token),
                    'expired-callback': () => setTurnstileToken(null),
                });
            })
            .catch(() => undefined);

        return () => {
            cancelled = true;

            if (widgetId.current) {
                window.turnstile?.remove(widgetId.current);
                widgetId.current = null;
            }
        };
    }, [open, needsTurnstile, siteKey]);

    const push = useCallback((message: Omit<AdvisorMessage, 'id'>) => {
        setMessages((list) => [
            ...list,
            { ...message, id: `${Date.now()}-${list.length}` },
        ]);
    }, []);

    const send = useCallback(
        async (raw: string) => {
            const text = raw.trim();

            if (!text || busy.current || cooldown > 0) {
                return;
            }

            if (needsTurnstile && !turnstileToken) {
                push({
                    role: 'error',
                    text: 'Selesaikan verifikasi keamanan di atas kolom pesan dulu, lalu kirim ulang pertanyaanmu.',
                    cars: [],
                });

                return;
            }

            busy.current = true;
            setPending(true);
            setInput('');
            push({ role: 'user', text, cars: [] });

            const result = await sendAdvisorMessage({
                message: text,
                website: honeypot.current?.value ?? '',
                turnstile_token: turnstileToken,
            });

            if (result.ok) {
                push({
                    role: 'assistant',
                    text: result.reply,
                    cars: result.cars,
                });

                if (needsTurnstile) {
                    setVerified(true);
                    sessionStorage.setItem(VERIFIED_KEY, '1');
                }
            } else {
                push({ role: 'error', text: result.message, cars: [] });

                if (result.retryAfter) {
                    setCooldown(result.retryAfter);
                }

                if (result.turnstile && widgetId.current) {
                    window.turnstile?.reset(widgetId.current);
                    setTurnstileToken(null);
                }
            }

            busy.current = false;
            setPending(false);
            inputRef.current?.focus();
        },
        [cooldown, needsTurnstile, turnstileToken, push],
    );

    const reset = useCallback(async () => {
        if (busy.current) {
            return;
        }

        await resetAdvisor();
        setMessages([GREETING]);
        setCooldown(0);
        inputRef.current?.focus();
    }, []);

    if (!advisor?.enabled) {
        return null;
    }

    const asked = messages.some((m) => m.role === 'user');
    const locked = pending || cooldown > 0;

    const EASE = 'ease-[cubic-bezier(0.32,0.72,0,1)]';

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label="Buka AI Car Advisor"
                title="Tanya AI Car Advisor"
                className={cn(
                    'fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full bg-ember px-5 py-3 text-sm font-semibold text-ember-foreground shadow-[0_10px_40px_-10px] shadow-ember/60 transition duration-300 hover:bg-ember/90 focus-visible:ring-2 focus-visible:ring-ember focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none sm:right-6 sm:bottom-6 print:hidden',
                    EASE,
                    open && 'pointer-events-none scale-90 opacity-0',
                )}
            >
                <Sparkles className="size-4" aria-hidden="true" />
                Tanya AI
            </button>

            <section
                ref={panelRef}
                role="dialog"
                aria-modal="false"
                aria-labelledby="ai-advisor-title"
                inert={!open}
                className={cn(
                    'fixed inset-0 z-50 flex origin-bottom-right flex-col overflow-hidden bg-background text-foreground transition-[opacity,transform,visibility] duration-300 sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(680px,calc(100svh-3rem))] sm:w-[400px] sm:rounded-3xl sm:border sm:border-border sm:shadow-2xl print:hidden',
                    EASE,
                    open
                        ? 'visible translate-y-0 scale-100 opacity-100'
                        : 'invisible translate-y-4 scale-95 opacity-0',
                )}
            >
                <header className="flex items-center gap-3 border-b border-border px-4 py-3.5">
                    <span className="grid size-10 place-items-center rounded-full bg-ember/15 text-ember">
                        <Sparkles className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h2
                            id="ai-advisor-title"
                            className="font-display text-xl leading-none font-bold tracking-wide uppercase"
                        >
                            AI Car Advisor
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Bantu pilih mobil dari katalog kami
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={reset}
                        disabled={pending}
                        className="grid size-10 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none disabled:opacity-40"
                        aria-label="Mulai percakapan baru"
                        title="Mulai percakapan baru"
                    >
                        <RotateCcw className="size-4" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="grid size-10 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none"
                        aria-label="Tutup AI Car Advisor"
                        title="Tutup"
                    >
                        <X className="size-4" aria-hidden="true" />
                    </button>
                </header>

                <div
                    ref={listRef}
                    data-lenis-prevent
                    aria-live="polite"
                    className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5"
                >
                    {messages.map((message) => (
                        <MessageBubble key={message.id} message={message} />
                    ))}

                    {pending && (
                        <div
                            className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-secondary px-4 py-3.5"
                            role="status"
                            aria-label="AI Advisor sedang menyusun jawaban"
                        >
                            {[0, 150, 300].map((delay) => (
                                <span
                                    key={delay}
                                    className="size-2 rounded-full bg-muted-foreground motion-safe:animate-bounce"
                                    style={{ animationDelay: `${delay}ms` }}
                                />
                            ))}
                        </div>
                    )}

                    {!asked && !pending && (
                        <div className="flex flex-wrap gap-2 pt-1">
                            {QUICK_QUESTIONS.map((question) => (
                                <button
                                    key={question}
                                    type="button"
                                    onClick={() => send(question)}
                                    disabled={locked}
                                    className="rounded-full border border-border px-3.5 py-2 text-left text-sm leading-snug text-foreground/80 transition hover:border-ember hover:bg-ember/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none disabled:opacity-40"
                                >
                                    {question}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <form
                    className="border-t border-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
                    onSubmit={(event) => {
                        event.preventDefault();
                        void send(input);
                    }}
                >
                    <input
                        ref={honeypot}
                        type="text"
                        name="website"
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden"
                    />

                    {needsTurnstile && (
                        <div
                            ref={turnstileRef}
                            className="mb-3 min-h-[65px]"
                        />
                    )}

                    <div className="flex items-end gap-2 rounded-2xl border border-input bg-secondary/40 p-1.5 transition focus-within:border-ember/70 focus-within:ring-[3px] focus-within:ring-ember/25">
                        <label htmlFor="ai-advisor-input" className="sr-only">
                            Pertanyaan untuk AI Car Advisor
                        </label>
                        <textarea
                            id="ai-advisor-input"
                            ref={inputRef}
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter' && !event.shiftKey) {
                                    event.preventDefault();
                                    void send(input);
                                }
                            }}
                            maxLength={ADVISOR_MAX_CHARS}
                            rows={1}
                            placeholder={
                                cooldown > 0
                                    ? `Tunggu ${cooldown} detik sebelum bertanya lagi…`
                                    : 'Contoh: mobil keluarga budget 400 juta'
                            }
                            disabled={cooldown > 0}
                            className="field-sizing-content max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2.5 py-2 text-base leading-6 outline-none placeholder:text-muted-foreground disabled:opacity-50 sm:text-sm"
                        />
                        <button
                            type="submit"
                            disabled={locked || input.trim() === ''}
                            className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-ember text-ember-foreground transition hover:bg-ember/90 focus-visible:ring-2 focus-visible:ring-ember focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none disabled:opacity-40"
                            aria-label="Kirim pertanyaan"
                            title="Kirim (Enter)"
                        >
                            <Send className="size-4" aria-hidden="true" />
                        </button>
                    </div>
                    <div className="mt-2 flex justify-between gap-3 text-xs leading-snug text-muted-foreground">
                        <p>
                            Jawaban AI bisa keliru, jadi cek harga dan detail
                            resmi di halaman mobil. Jangan kirim data pribadi.
                        </p>
                        <span className="shrink-0 tabular-nums">
                            {input.length}/{ADVISOR_MAX_CHARS}
                        </span>
                    </div>
                </form>
            </section>
        </>
    );
}

function MessageBubble({ message }: { message: AdvisorMessage }) {
    if (message.role === 'user') {
        return (
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-ember px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line text-ember-foreground">
                {message.text}
            </p>
        );
    }

    if (message.role === 'error') {
        return (
            <p
                role="alert"
                className="w-fit max-w-[90%] rounded-2xl rounded-bl-md border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-foreground"
            >
                {message.text}
            </p>
        );
    }

    return (
        <div className="space-y-3">
            <p className="w-fit max-w-[90%] rounded-2xl rounded-bl-md bg-secondary px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line">
                {message.text}
            </p>
            {message.cars.length > 0 && (
                <ul className="grid gap-2">
                    {message.cars.map((car) => (
                        <li key={car.id}>
                            <AdvisorCarCard car={car} />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function AdvisorCarCard({ car }: { car: CarCard }) {
    const title = `${car.brand.name} ${car.name}`;

    return (
        <article className="flex gap-3 rounded-2xl border border-border bg-card p-2 transition hover:border-ember/60">
            <CarPhoto
                src={car.cover_url}
                alt={title}
                brand={car.brand.name}
                className="aspect-4/3 w-28 shrink-0 rounded-lg"
            />
            <div className="flex min-w-0 flex-1 flex-col py-0.5">
                <p className="text-xs text-muted-foreground">
                    {car.year} · {car.category.name} · {car.transmission.label}
                </p>
                <h3 className="truncate font-display text-lg leading-tight font-bold uppercase">
                    {title}
                </h3>
                <p className="text-sm font-semibold">
                    {formatRupiah(car.base_price)}
                </p>
                <p className="text-xs text-muted-foreground">
                    cicilan mulai {formatRupiahShort(car.monthly_installment)}/bln
                </p>
                <div className="mt-auto flex gap-3 pt-1.5 text-xs font-semibold">
                    <Link
                        href={show(car.slug)}
                        aria-label={`Lihat detail ${title}`}
                        className="inline-flex items-center gap-0.5 rounded text-ember hover:underline focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none"
                    >
                        Lihat detail{' '}
                        <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Link>
                    <Link
                        href={configure(car.slug)}
                        aria-label={`Konfigurasi ${title}`}
                        className="rounded text-muted-foreground hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none"
                    >
                        Konfigurasi
                    </Link>
                </div>
            </div>
        </article>
    );
}
