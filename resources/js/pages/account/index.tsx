import { Head, Link } from '@inertiajs/react';
import { ArrowRight, CalendarClock, Heart, Receipt } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import OrderStatusPill from '@/components/account/order-status-pill';
import { Button } from '@/components/ui/button';
import { useAuthUser } from '@/hooks/use-auth-user';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { home } from '@/routes';
import { index as ordersIndex, show } from '@/routes/account/orders';
import { testDrives, wishlist } from '@/routes/account';
import type { OrderSummary, TimelineEntry } from '@/types/order';
import type { TestDriveRow } from '@/types/staff';

type ActiveOrder = OrderSummary & { timeline: TimelineEntry[] };

function AccountCard({
    label,
    icon: Icon,
    empty,
    children,
}: {
    label: string;
    icon: LucideIcon;
    empty?: string;
    children?: React.ReactNode;
}) {
    return (
        <section className="flex flex-col rounded-2xl border border-border bg-card p-6 md:p-8">
            <div className="flex items-center justify-between gap-4">
                <h2 className="label-spec text-muted-foreground">{label}</h2>
                <Icon aria-hidden="true" className="size-4 text-ember" />
            </div>
            <div className="flex flex-1 flex-col items-start justify-end gap-5 pt-12 md:pt-16">
                {empty && <p className="text-lg text-foreground">{empty}</p>}
                {children}
            </div>
        </section>
    );
}

export default function AccountIndex({
    active_orders,
    wishlist_count,
    next_test_drive,
}: {
    active_orders: ActiveOrder[];
    wishlist_count: number;
    next_test_drive: TestDriveRow | null;
}) {
    const firstName = useAuthUser()?.name.split(' ')[0] ?? '';

    return (
        <>
            <Head title="Akun Saya" />

            <header className="mb-10 md:mb-14">
                <p className="mb-4 label-spec text-ember">Akun Saya</p>
                <h1 className="font-display text-5xl leading-[0.9] font-extrabold tracking-tight uppercase md:text-7xl">
                    Halo, {firstName}
                </h1>
                <p className="mt-4 max-w-xl text-base text-muted-foreground md:text-lg">
                    Pantau pesanan dan jadwal test drive Anda di sini.
                </p>
            </header>

            <div className="grid gap-4 md:grid-cols-2 md:gap-6">
                {active_orders.length === 0 ? (
                    <AccountCard
                        label="Pesanan aktif"
                        icon={Receipt}
                        empty="Belum ada pesanan."
                    >
                        <Button
                            asChild
                            className="rounded-full px-5 font-semibold"
                        >
                            <Link href={home()}>
                                Jelajahi mobil
                                <ArrowRight aria-hidden="true" />
                            </Link>
                        </Button>
                    </AccountCard>
                ) : (
                    <AccountCard label="Pesanan aktif" icon={Receipt}>
                        <ul className="grid w-full gap-6">
                            {active_orders.map((order) => (
                                <li
                                    key={order.code}
                                    className="grid gap-3 border-t border-border pt-5 first:border-t-0 first:pt-0"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-mono text-xs text-muted-foreground">
                                            {order.code}
                                        </span>
                                        <OrderStatusPill
                                            label={order.status.label}
                                            tone={order.status.tone}
                                        />
                                    </div>
                                    <p className="font-display text-xl leading-none font-extrabold uppercase">
                                        {order.car_name}
                                    </p>
                                    <p className="font-mono text-sm text-muted-foreground">
                                        {formatRupiah(order.subtotal)}
                                    </p>
                                    <ol className="grid gap-1.5 border-l border-border pl-4 text-sm">
                                        {order.timeline.map((entry, i) => (
                                            <li
                                                key={`${entry.status}-${i}`}
                                                className="text-muted-foreground"
                                            >
                                                <span className="text-foreground">
                                                    {entry.label}
                                                </span>{' '}
                                                ·{' '}
                                                <time dateTime={entry.at}>
                                                    {formatDateTime(entry.at)}
                                                </time>
                                            </li>
                                        ))}
                                    </ol>
                                    <Link
                                        href={show(order.code)}
                                        className="inline-flex items-center gap-1.5 text-sm text-ember hover:underline"
                                    >
                                        Lihat pesanan
                                        <ArrowRight className="size-3.5" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <Link
                            href={ordersIndex()}
                            className="label-spec text-muted-foreground transition-colors hover:text-foreground"
                        >
                            Semua pesanan
                        </Link>
                    </AccountCard>
                )}

                <div className="grid gap-4 md:gap-6">
                    <AccountCard label="Wishlist" icon={Heart}>
                        <p className="font-display text-5xl leading-none font-extrabold">
                            {wishlist_count}
                        </p>
                        <p className="text-muted-foreground">
                            {wishlist_count === 0
                                ? 'Belum ada mobil tersimpan.'
                                : 'mobil tersimpan'}
                        </p>
                        <Link
                            href={wishlist()}
                            className="inline-flex items-center gap-1.5 text-sm text-ember hover:underline"
                        >
                            Buka wishlist
                            <ArrowRight className="size-3.5" />
                        </Link>
                    </AccountCard>
                    {next_test_drive ? (
                        <AccountCard
                            label="Test drive terdekat"
                            icon={CalendarClock}
                        >
                            <OrderStatusPill
                                label={next_test_drive.status.label}
                                tone={next_test_drive.status.tone}
                            />
                            <p className="font-display text-2xl leading-none font-extrabold uppercase">
                                {next_test_drive.car.name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                <time dateTime={next_test_drive.scheduled_at}>
                                    {formatDateTime(
                                        next_test_drive.scheduled_at,
                                    )}
                                </time>
                                {next_test_drive.showroom
                                    ? ` · ${next_test_drive.showroom.name}`
                                    : ''}
                            </p>
                            <Link
                                href={testDrives()}
                                className="inline-flex items-center gap-1.5 text-sm text-ember hover:underline"
                            >
                                Semua jadwal
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </AccountCard>
                    ) : (
                        <AccountCard
                            label="Test drive terdekat"
                            icon={CalendarClock}
                            empty="Belum ada jadwal test drive."
                        >
                            <Link
                                href={testDrives()}
                                className="inline-flex items-center gap-1.5 text-sm text-ember hover:underline"
                            >
                                Riwayat test drive
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </AccountCard>
                    )}
                </div>
            </div>
        </>
    );
}
