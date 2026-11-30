import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, CalendarClock, Receipt, Trophy } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BarChart } from '@/components/dashboard/bar-chart';
import { StatusPill } from '@/components/dashboard/status-pill';
import { useAuthUser } from '@/hooks/use-auth-user';
import { formatDateTime, formatRupiah, formatRupiahShort } from '@/lib/format';
import { roleLabels } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import {
    index as ordersIndex,
    show as orderShow,
} from '@/routes/dashboard/orders';
import { index as paymentsIndex } from '@/routes/dashboard/payments';
import { index as testDrivesIndex } from '@/routes/dashboard/test-drives';
import type {
    MonthlyRow,
    StaffOrderRow,
    TestDriveRow,
    TopModel,
} from '@/types/staff';

type Kpis = {
    revenue_month: number;
    orders_month: number;
    pending_payments: number;
    test_drives_today: number;
};

function KpiCard({
    label,
    value,
    hint,
    href,
    accent = false,
}: {
    label: string;
    value: string;
    hint: string;
    href?: string;
    accent?: boolean;
}) {
    const body = (
        <>
            <div className="flex items-start justify-between gap-3">
                <p
                    className={cn(
                        'label-spec',
                        accent
                            ? 'text-primary-foreground/70'
                            : 'text-muted-foreground',
                    )}
                >
                    {label}
                </p>
                {href ? (
                    <ArrowUpRight
                        aria-hidden="true"
                        className="size-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                ) : (
                    accent && (
                        <span
                            aria-hidden="true"
                            className="mt-1 size-2 shrink-0 rotate-45 bg-ember"
                        />
                    )
                )}
            </div>
            <div>
                <p className="font-display text-4xl leading-none font-extrabold tabular-nums md:text-5xl">
                    {value}
                </p>
                <p
                    className={cn(
                        'mt-2 text-sm',
                        accent
                            ? 'text-primary-foreground/70'
                            : 'text-muted-foreground',
                    )}
                >
                    {hint}
                </p>
            </div>
        </>
    );

    const className = cn(
        'group flex min-h-40 flex-col justify-between gap-6 rounded-2xl border p-5 md:p-6',
        accent
            ? 'border-transparent bg-primary text-primary-foreground'
            : 'border-border bg-card text-card-foreground',
        href && 'transition-colors hover:border-foreground/30',
    );

    return href ? (
        <Link href={href} className={className}>
            {body}
        </Link>
    ) : (
        <div className={className}>{body}</div>
    );
}

function Panel({
    title,
    icon: Icon,
    action,
    className,
    children,
}: {
    title: string;
    icon: LucideIcon;
    action?: { label: string; href: string };
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <section
            className={cn(
                'flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-5 text-card-foreground md:p-6',
                className,
            )}
        >
            <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                    <Icon
                        aria-hidden="true"
                        className="size-4 text-muted-foreground"
                    />
                    {title}
                </h2>
                {action && (
                    <Link
                        href={action.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                        {action.label}
                    </Link>
                )}
            </div>
            {children}
        </section>
    );
}

function Empty({ children }: { children: React.ReactNode }) {
    return (
        <p className="flex flex-1 items-center justify-center py-8 text-center text-sm text-muted-foreground">
            {children}
        </p>
    );
}

export default function Dashboard({
    kpis,
    monthly,
    top_models,
    recent_orders,
    upcoming_test_drives,
}: {
    kpis: Kpis;
    monthly: MonthlyRow[];
    top_models: TopModel[];
    recent_orders: StaffOrderRow[];
    upcoming_test_drives: TestDriveRow[];
}) {
    const user = useAuthUser();
    const firstName = user?.name.split(' ')[0] ?? '';
    const totalSales = monthly.reduce((sum, m) => sum + m.sales_value, 0);
    const maxSold = Math.max(...top_models.map((m) => m.sold), 1);

    return (
        <>
            <Head title="Ringkasan" />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                <header className="flex flex-wrap items-center gap-3">
                    <h1 className="font-display text-3xl leading-none font-extrabold tracking-tight uppercase md:text-4xl">
                        Selamat datang, {firstName}
                    </h1>
                    <span className="rounded-full border border-border bg-card px-3 py-1 label-spec text-muted-foreground">
                        {user ? roleLabels[user.role] : ''}
                    </span>
                </header>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        accent
                        label="Revenue booking · bulan ini"
                        value={formatRupiahShort(kpis.revenue_month)}
                        hint="Booking fee yang sudah disetujui"
                    />
                    <KpiCard
                        label="Pesanan · bulan ini"
                        value={String(kpis.orders_month)}
                        hint="Tidak termasuk yang dibatalkan"
                        href={ordersIndex.url()}
                    />
                    <KpiCard
                        label="Menunggu verifikasi"
                        value={String(kpis.pending_payments)}
                        hint={
                            kpis.pending_payments === 0
                                ? 'Antrean kosong'
                                : 'Bukti transfer perlu dicek'
                        }
                        href={paymentsIndex.url()}
                    />
                    <KpiCard
                        label="Test drive hari ini"
                        value={String(kpis.test_drives_today)}
                        hint="Terjadwal & menunggu konfirmasi"
                        href={testDrivesIndex.url({
                            query: { when: 'today' },
                        })}
                    />
                </div>

                <div className="grid gap-4 lg:grid-cols-3">
                    <Panel
                        title="Penjualan per bulan"
                        icon={Receipt}
                        className="lg:col-span-2"
                    >
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <p className="font-display text-3xl leading-none font-extrabold tabular-nums">
                                {formatRupiahShort(totalSales)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                nilai pesanan terbayar · 6 bulan terakhir
                            </p>
                        </div>
                        <BarChart
                            data={monthly.map((m) => ({
                                label: m.label,
                                value: m.sales_value,
                                hint: `${m.label}: ${formatRupiah(m.sales_value)} · ${m.sold} unit`,
                            }))}
                            format={formatRupiahShort}
                        />
                    </Panel>

                    <Panel title="Model terlaris" icon={Trophy}>
                        {top_models.length === 0 ? (
                            <Empty>Belum ada penjualan.</Empty>
                        ) : (
                            <ol className="grid gap-4">
                                {top_models.map((model, i) => (
                                    <li
                                        key={model.car_name}
                                        className="grid gap-1.5"
                                    >
                                        <div className="flex items-baseline justify-between gap-3 text-sm">
                                            <span className="min-w-0 truncate">
                                                <span className="mr-2 font-mono text-xs text-muted-foreground">
                                                    {String(i + 1).padStart(
                                                        2,
                                                        '0',
                                                    )}
                                                </span>
                                                {model.car_name}
                                            </span>
                                            <span className="shrink-0 font-mono text-xs text-muted-foreground">
                                                {model.sold} unit
                                            </span>
                                        </div>
                                        <span
                                            aria-hidden="true"
                                            className="h-1.5 overflow-hidden rounded-full bg-muted"
                                        >
                                            <span
                                                className={cn(
                                                    'block h-full rounded-full',
                                                    i === 0
                                                        ? 'bg-ember'
                                                        : 'bg-foreground/70',
                                                )}
                                                style={{
                                                    width: `${(model.sold / maxSold) * 100}%`,
                                                }}
                                            />
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </Panel>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Panel
                        title="Pesanan terbaru"
                        icon={Receipt}
                        action={{ label: 'Semua', href: ordersIndex.url() }}
                    >
                        {recent_orders.length === 0 ? (
                            <Empty>Belum ada pesanan.</Empty>
                        ) : (
                            <ul className="-mx-2 grid">
                                {recent_orders.map((order) => (
                                    <li key={order.code}>
                                        <Link
                                            href={orderShow.url(order.code)}
                                            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl px-2 py-3 transition-colors hover:bg-muted"
                                        >
                                            <span className="min-w-0">
                                                <span className="block truncate text-sm font-medium">
                                                    {order.car_name}
                                                </span>
                                                <span className="block font-mono text-xs text-muted-foreground">
                                                    {order.code} ·{' '}
                                                    {order.customer}
                                                </span>
                                            </span>
                                            <StatusPill
                                                tone={order.status.tone}
                                            >
                                                {order.status.label}
                                            </StatusPill>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>

                    <Panel
                        title="Jadwal test drive"
                        icon={CalendarClock}
                        action={{
                            label: 'Semua',
                            href: testDrivesIndex.url(),
                        }}
                    >
                        {upcoming_test_drives.length === 0 ? (
                            <Empty>Tidak ada jadwal mendatang.</Empty>
                        ) : (
                            <ul className="grid gap-3">
                                {upcoming_test_drives.map((drive) => (
                                    <li
                                        key={drive.id}
                                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border pb-3 last:border-0 last:pb-0"
                                    >
                                        <span className="min-w-0">
                                            <span className="block truncate text-sm font-medium">
                                                {drive.car.name}
                                            </span>
                                            <span className="block text-xs text-muted-foreground">
                                                {drive.customer.name} ·{' '}
                                                {formatDateTime(
                                                    drive.scheduled_at,
                                                )}
                                            </span>
                                        </span>
                                        <StatusPill tone={drive.status.tone}>
                                            {drive.status.label}
                                        </StatusPill>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Ringkasan',
            href: dashboard(),
        },
    ],
};
