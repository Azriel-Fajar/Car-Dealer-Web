import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import OrderStatusPill from '@/components/account/order-status-pill';
import SectionLabel from '@/components/public/section-label';
import { Button } from '@/components/ui/button';
import { formatDate, formatRupiah } from '@/lib/format';
import cars from '@/routes/cars';
import { show } from '@/routes/account/orders';
import type { Paginated } from '@/types';
import type { OrderSummary } from '@/types/order';

export default function OrdersIndex({
    orders,
}: {
    orders: Paginated<OrderSummary>;
}) {
    const prev = orders.links[0]?.url ?? null;
    const next = orders.links[orders.links.length - 1]?.url ?? null;

    return (
        <>
            <Head title="Pesanan Saya" />
            <SectionLabel>Pesanan</SectionLabel>
            <h1 className="mt-5 font-display text-display-lg font-extrabold uppercase">
                Pesanan Saya
            </h1>

            {orders.data.length === 0 ? (
                <div className="mt-10 rounded-lg border border-dashed border-border p-10 text-center">
                    <p className="text-lg">Belum ada pesanan.</p>
                    <p className="mt-1 text-muted-foreground">
                        Konfigurasi mobil impianmu dan buat pesanan pertama.
                    </p>
                    <Button asChild className="mt-6">
                        <Link href={cars.index()}>
                            Jelajahi mobil
                            <ArrowRight className="size-4" />
                        </Link>
                    </Button>
                </div>
            ) : (
                <ul className="mt-10 divide-y divide-border border-y border-border">
                    {orders.data.map((order) => (
                        <li key={order.code}>
                            <Link
                                href={show(order.code)}
                                className="grid gap-3 py-5 transition-colors hover:bg-secondary/40 focus-visible:bg-secondary/40 focus-visible:outline-none md:grid-cols-[10rem_1fr_auto_auto] md:items-center md:gap-8 md:px-4"
                            >
                                <span className="font-mono text-sm text-muted-foreground">
                                    {order.code}
                                </span>
                                <span className="min-w-0">
                                    <span className="block font-display text-xl font-extrabold uppercase">
                                        {order.car_name}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        {order.color_name
                                            ? `${order.color_name} · `
                                            : ''}
                                        {formatDate(order.created_at)}
                                    </span>
                                </span>
                                <span className="font-mono text-sm">
                                    {formatRupiah(order.subtotal)}
                                </span>
                                <OrderStatusPill
                                    label={order.status.label}
                                    tone={order.status.tone}
                                    className="justify-self-start"
                                />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            {orders.last_page > 1 && (
                <nav
                    aria-label="Halaman pesanan"
                    className="mt-8 flex items-center justify-between"
                >
                    <Button asChild variant="outline" disabled={!prev}>
                        {prev ? (
                            <Link href={prev}>
                                <ChevronLeft className="size-4" />
                                Sebelumnya
                            </Link>
                        ) : (
                            <span>
                                <ChevronLeft className="size-4" />
                                Sebelumnya
                            </span>
                        )}
                    </Button>
                    <span className="font-mono text-sm text-muted-foreground">
                        {orders.current_page} / {orders.last_page}
                    </span>
                    <Button asChild variant="outline" disabled={!next}>
                        {next ? (
                            <Link href={next}>
                                Berikutnya
                                <ChevronRight className="size-4" />
                            </Link>
                        ) : (
                            <span>
                                Berikutnya
                                <ChevronRight className="size-4" />
                            </span>
                        )}
                    </Button>
                </nav>
            )}
        </>
    );
}
