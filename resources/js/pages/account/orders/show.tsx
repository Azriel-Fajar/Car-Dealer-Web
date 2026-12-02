import { Head, Link, router } from '@inertiajs/react';
import { AlertTriangle, ArrowLeft, ExternalLink, Printer } from 'lucide-react';
import { useState } from 'react';
import OrderStatusPill from '@/components/account/order-status-pill';
import OrderTimeline from '@/components/account/order-timeline';
import PaymentInstructions from '@/components/account/payment-instructions';
import PaymentProofForm from '@/components/account/payment-proof-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { formatDate, formatRupiah } from '@/lib/format';
import { cancel, index } from '@/routes/account/orders';
import type { BankAccount, OrderDetail } from '@/types/order';

type Props = {
    order: OrderDetail;
    bank_accounts: BankAccount[];
};

const paymentTone = {
    submitted: 'text-sky-300',
    approved: 'text-emerald-300',
    rejected: 'text-red-300',
} as const;

const paymentLabel = {
    submitted: 'Menunggu verifikasi',
    approved: 'Disetujui',
    rejected: 'Ditolak',
} as const;

function Row({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex justify-between gap-6 py-2.5 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right">{children}</dd>
        </div>
    );
}

export default function OrderShow({ order, bank_accounts }: Props) {
    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    const handleCancelOrder = () => {
        router.post(
            cancel.url(order.code),
            {},
            {
                preserveScroll: true,
                onStart: () => setCancelling(true),
                onFinish: () => {
                    setCancelling(false);
                    setCancelOpen(false);
                },
            },
        );
    };

    return (
        <>
            <Head title={`Pesanan ${order.code}`} />

            <div className="mb-6 hidden border-b border-border pb-4 print:block">
                <p className="label-spec text-muted-foreground">
                    AFA MOTORS · Ringkasan Pesanan
                </p>
                <p className="mt-1 font-mono text-sm">
                    Kode Pesanan: {order.code} · Tanggal:{' '}
                    {formatDate(order.created_at)}
                </p>
            </div>

            <Link
                href={index()}
                className="inline-flex items-center gap-2 label-spec text-muted-foreground transition-colors hover:text-foreground print:hidden"
            >
                <ArrowLeft className="size-3.5" />
                Semua pesanan
            </Link>

            <header className="mt-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between print:mt-0">
                <div className="min-w-0">
                    <h1 className="font-display text-display-lg font-extrabold break-words uppercase">
                        {order.car_name}
                    </h1>
                </div>
                <div className="flex flex-col items-start gap-3 md:items-end">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <OrderStatusPill
                            label={order.status.label}
                            tone={order.status.tone}
                        />
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => window.print()}
                            className="rounded-full print:hidden"
                        >
                            <Printer className="size-3.5" />
                            Cetak ringkasan
                        </Button>
                    </div>
                    {order.can_cancel && (
                        <button
                            type="button"
                            onClick={() => setCancelOpen(true)}
                            className="label-spec text-muted-foreground transition-colors hover:text-ember print:hidden"
                        >
                            Batalkan pesanan
                        </button>
                    )}
                </div>
            </header>

            <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16">
                <div className="grid min-w-0 content-start gap-12">
                    {order.rejection_note && order.can_upload && (
                        <Alert variant="destructive">
                            <AlertTriangle />
                            <div className="col-start-2">
                                <p className="font-semibold">
                                    Bukti transfer sebelumnya ditolak
                                </p>
                                <p className="mt-0.5">{order.rejection_note}</p>
                            </div>
                        </Alert>
                    )}

                    {order.can_upload && (
                        <>
                            <PaymentInstructions
                                bookingFee={order.booking_fee}
                                dueAt={order.payment_due_at}
                                banks={bank_accounts}
                            />
                            <section
                                aria-labelledby="proof-form-title"
                                className="print:hidden"
                            >
                                <h2
                                    id="proof-form-title"
                                    className="mb-5 font-display text-2xl font-extrabold uppercase"
                                >
                                    Unggah Bukti Transfer
                                </h2>
                                <PaymentProofForm
                                    orderCode={order.code}
                                    banks={bank_accounts}
                                    minDate={order.created_at.slice(0, 10)}
                                />
                            </section>
                        </>
                    )}

                    {order.payments.length > 0 && (
                        <section aria-labelledby="payment-history-title">
                            <h2
                                id="payment-history-title"
                                className="mb-4 font-display text-2xl font-extrabold uppercase"
                            >
                                Riwayat Pembayaran
                            </h2>
                            <ul className="divide-y divide-border border-y border-border">
                                {order.payments.map((payment) => (
                                    <li
                                        key={payment.id}
                                        className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"
                                    >
                                        <div>
                                            <p className="font-mono">
                                                {formatRupiah(payment.amount)} ·{' '}
                                                {payment.bank_destination}
                                            </p>
                                            <p className="text-muted-foreground">
                                                {payment.sender_name} (
                                                {payment.sender_bank}) ·{' '}
                                                {formatDate(
                                                    payment.transfer_date,
                                                )}
                                            </p>
                                            {payment.rejection_note && (
                                                <p className="mt-1 text-red-300">
                                                    {payment.rejection_note}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <span
                                                className={`label-spec ${paymentTone[payment.status]}`}
                                            >
                                                {paymentLabel[payment.status]}
                                            </span>
                                            {payment.proof_url && (
                                                <a
                                                    href={payment.proof_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1.5 text-ember hover:underline"
                                                >
                                                    Lihat bukti
                                                    <ExternalLink className="size-3.5" />
                                                </a>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    <section aria-labelledby="summary-title">
                        <h2
                            id="summary-title"
                            className="mb-2 font-display text-2xl font-extrabold uppercase"
                        >
                            Ringkasan Pesanan
                        </h2>
                        <dl className="divide-y divide-border border-y border-border">
                            <Row label="Mobil">{order.car_name}</Row>
                            {order.color_name && (
                                <Row label="Warna">{order.color_name}</Row>
                            )}
                            {order.options.map((option) => (
                                <Row
                                    key={`${option.group}-${option.name}`}
                                    label={option.group}
                                >
                                    {option.name}
                                    <span className="block font-mono text-xs text-muted-foreground">
                                        +{formatRupiah(option.price)}
                                    </span>
                                </Row>
                            ))}
                            <Row label="Total">
                                <span className="font-mono">
                                    {formatRupiah(order.subtotal)}
                                </span>
                            </Row>
                            <Row label="Booking fee">
                                <span className="font-mono">
                                    {formatRupiah(order.booking_fee)}
                                </span>
                            </Row>
                            <Row label="Skema">
                                {order.payment_scheme.label}
                                {order.payment_scheme.value === 'credit' &&
                                    order.dp_amount !== null &&
                                    order.monthly_installment !== null && (
                                        <span className="block font-mono text-xs text-muted-foreground">
                                            DP {formatRupiah(order.dp_amount)} ·{' '}
                                            {order.tenor_months} bln ×{' '}
                                            {formatRupiah(
                                                order.monthly_installment,
                                            )}
                                        </span>
                                    )}
                            </Row>
                            <Row label="Pengiriman">
                                {order.delivery_method.label}
                                <span className="block max-w-xs text-xs text-muted-foreground">
                                    {order.delivery_method.value === 'pickup' &&
                                    order.showroom
                                        ? `${order.showroom.name}, ${order.showroom.city}`
                                        : order.delivery_address}
                                </span>
                            </Row>
                            {order.notes && (
                                <Row label="Catatan">{order.notes}</Row>
                            )}
                        </dl>
                    </section>
                </div>

                <aside aria-labelledby="timeline-title" className="min-w-0">
                    <h2
                        id="timeline-title"
                        className="mb-6 font-display text-2xl font-extrabold uppercase"
                    >
                        Status Pesanan
                    </h2>
                    <OrderTimeline
                        entries={order.timeline}
                        current={order.status.value}
                    />
                </aside>
            </div>

            <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
                <DialogContent className="rounded-2xl sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Batalkan pesanan {order.code}?
                        </DialogTitle>
                        <DialogDescription>
                            Pesanan {order.car_name} akan dibatalkan dan tidak
                            dapat dilanjutkan lagi.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCancelOpen(false)}
                            disabled={cancelling}
                        >
                            Kembali
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleCancelOrder}
                            disabled={cancelling}
                        >
                            {cancelling && <Spinner />}
                            Ya, batalkan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
