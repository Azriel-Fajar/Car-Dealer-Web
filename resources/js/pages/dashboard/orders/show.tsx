import { Form, Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Ban,
    ExternalLink,
    HandCoins,
    Printer,
    ShieldCheck,
    UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import OrderController from '@/actions/App/Http/Controllers/Dashboard/OrderController';
import { textareaClass } from '@/components/dashboard/page-header';
import { StatusPill } from '@/components/dashboard/status-pill';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';
import { addDaysIso } from '@/lib/test-drive';
import { cn } from '@/lib/utils';
import { index as paymentsIndex } from '@/routes/dashboard/payments';
import type { OrderSummary, StatusTone } from '@/types';
import type { Option } from '@/types/staff';

type StaffOrderDetail = OrderSummary & {
    customer: { name: string; email: string; phone: string | null };
    sales: { id: number; name: string } | null;
    booking_fee: number;
    payment_scheme: string;
    dp_amount: number | null;
    tenor_months: number | null;
    monthly_installment: number | null;
    delivery_method: string;
    showroom: { name: string; city: string } | null;
    delivery_address: string | null;
    notes: string | null;
    options: { group: string; name: string; price: number }[];
    timeline: {
        status: string;
        label: string;
        note: string | null;
        at: string;
        by: string | null;
    }[];
    payments: {
        id: number;
        type: string;
        amount: number;
        bank_destination: string;
        sender_name: string;
        sender_bank: string;
        transfer_date: string;
        status: { value: 'submitted' | 'approved' | 'rejected'; label: string };
        rejection_note: string | null;
        verified_by: string | null;
        proof_url: string | null;
    }[];
    paid_total: number;
};

type Actions = {
    can_assign: boolean;
    next: Option[];
    can_cancel: boolean;
    can_settle: boolean;
    awaiting_verification: boolean;
};

const paymentTone: Record<'submitted' | 'approved' | 'rejected', StatusTone> = {
    submitted: 'warning',
    approved: 'success',
    rejected: 'danger',
};

function Card({
    title,
    children,
    className,
}: {
    title: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={cn(
                'flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5 md:p-6',
                className,
            )}
        >
            <h2 className="text-base font-semibold">{title}</h2>
            {children}
        </section>
    );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-border py-2.5 text-sm last:border-0">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right">{children}</dd>
        </div>
    );
}

export default function OrderShow({
    order,
    actions,
    settlement,
}: {
    order: StaffOrderDetail;
    actions: Actions;
    settlement: { default_amount: number; destinations: string[] };
}) {
    const [cancelOpen, setCancelOpen] = useState(false);
    const [settleOpen, setSettleOpen] = useState(false);
    const [busy, setBusy] = useState(false);

    const post = (url: string, data: Record<string, string> = {}) =>
        router.post(url, data, {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
        });

    const remaining = Math.max(0, order.subtotal - order.paid_total);

    return (
        <>
            <Head title={`Pesanan ${order.code}`} />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="print:hidden">
                    <Link
                        href={OrderController.index.url()}
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" />
                        Semua pesanan
                    </Link>
                </div>

                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-3">
                            <p className="font-mono text-sm text-muted-foreground">
                                {order.code}
                            </p>
                            <StatusPill tone={order.status.tone}>
                                {order.status.label}
                            </StatusPill>
                        </div>
                        <h1 className="font-display text-3xl leading-none font-extrabold tracking-tight uppercase md:text-4xl">
                            {order.car_name}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Dibuat {formatDateTime(order.created_at)} · Sales:{' '}
                            {order.sales?.name ?? 'belum ditugaskan'}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2 print:hidden">
                        <Button
                            type="button"
                            variant="outline"
                            className="rounded-xl"
                            onClick={() => window.print()}
                        >
                            <Printer />
                            Cetak ringkasan
                        </Button>
                        {actions.can_assign && (
                            <Button
                                variant="outline"
                                className="rounded-xl"
                                disabled={busy}
                                onClick={() =>
                                    post(OrderController.assign.url(order.code))
                                }
                            >
                                <UserCheck />
                                Tugaskan ke saya
                            </Button>
                        )}
                        {actions.awaiting_verification && (
                            <Button asChild className="rounded-xl">
                                <Link
                                    href={paymentsIndex.url({
                                        query: { q: order.code },
                                    })}
                                >
                                    <ShieldCheck />
                                    Verifikasi pembayaran
                                </Link>
                            </Button>
                        )}
                        {actions.next.map((next) => (
                            <Button
                                key={next.value}
                                className="rounded-xl"
                                disabled={busy}
                                onClick={() =>
                                    post(
                                        OrderController.status.url(order.code),
                                        {
                                            status: next.value,
                                        },
                                    )
                                }
                            >
                                {busy && <Spinner />}
                                Tandai: {next.label}
                            </Button>
                        ))}
                        {actions.can_settle && (
                            <Button
                                className="rounded-xl"
                                onClick={() => setSettleOpen(true)}
                            >
                                <HandCoins />
                                Catat pelunasan
                            </Button>
                        )}
                        {actions.can_cancel && (
                            <Button
                                variant="outline"
                                className="rounded-xl text-destructive hover:text-destructive"
                                onClick={() => setCancelOpen(true)}
                            >
                                <Ban />
                                Batalkan
                            </Button>
                        )}
                    </div>
                </header>

                <div className="grid gap-4 lg:grid-cols-3">
                    <div className="grid min-w-0 gap-4 lg:col-span-2">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Card title="Pelanggan">
                                <dl>
                                    <Row label="Nama">
                                        {order.customer.name}
                                    </Row>
                                    <Row label="Email">
                                        <a
                                            href={`mailto:${order.customer.email}`}
                                            className="hover:underline"
                                        >
                                            {order.customer.email}
                                        </a>
                                    </Row>
                                    <Row label="Telepon">
                                        <span className="font-mono">
                                            {order.customer.phone ?? '—'}
                                        </span>
                                    </Row>
                                </dl>
                            </Card>
                            <Card title="Pengiriman">
                                <dl>
                                    <Row label="Metode">
                                        {order.delivery_method}
                                    </Row>
                                    {order.showroom && (
                                        <Row label="Showroom">
                                            {order.showroom.name},{' '}
                                            {order.showroom.city}
                                        </Row>
                                    )}
                                    {order.delivery_address && (
                                        <Row label="Alamat">
                                            {order.delivery_address}
                                        </Row>
                                    )}
                                    {order.notes && (
                                        <Row label="Catatan">{order.notes}</Row>
                                    )}
                                </dl>
                            </Card>
                        </div>

                        <Card title="Rincian pesanan">
                            <dl>
                                <Row label="Mobil">
                                    {order.car_name}
                                    {order.color_name
                                        ? ` · ${order.color_name}`
                                        : ''}
                                </Row>
                                {order.options.map((option) => (
                                    <Row
                                        key={`${option.group}-${option.name}`}
                                        label={option.group}
                                    >
                                        {option.name}{' '}
                                        <span className="font-mono text-muted-foreground">
                                            +{formatRupiah(option.price)}
                                        </span>
                                    </Row>
                                ))}
                                <Row label="Subtotal">
                                    <span className="font-mono font-semibold">
                                        {formatRupiah(order.subtotal)}
                                    </span>
                                </Row>
                                <Row label="Booking fee">
                                    <span className="font-mono">
                                        {formatRupiah(order.booking_fee)}
                                    </span>
                                </Row>
                                <Row label="Skema bayar">
                                    {order.payment_scheme}
                                    {order.dp_amount !== null &&
                                        order.tenor_months !== null && (
                                            <span className="block font-mono text-xs text-muted-foreground">
                                                DP{' '}
                                                {formatRupiah(order.dp_amount)}{' '}
                                                · {order.tenor_months} bln ·{' '}
                                                {formatRupiah(
                                                    order.monthly_installment ??
                                                        0,
                                                )}
                                                /bln
                                            </span>
                                        )}
                                </Row>
                                <Row label="Sudah dibayar">
                                    <span className="font-mono">
                                        {formatRupiah(order.paid_total)}
                                    </span>
                                </Row>
                                <Row label="Sisa">
                                    <span className="font-mono">
                                        {formatRupiah(remaining)}
                                    </span>
                                </Row>
                            </dl>
                        </Card>

                        <Card title="Riwayat pembayaran">
                            {order.payments.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    Belum ada pembayaran.
                                </p>
                            ) : (
                                <ul className="grid gap-3">
                                    {order.payments.map((payment) => (
                                        <li
                                            key={payment.id}
                                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-medium">
                                                    {payment.type} ·{' '}
                                                    <span className="font-mono">
                                                        {formatRupiah(
                                                            payment.amount,
                                                        )}
                                                    </span>
                                                </p>
                                                <p className="text-muted-foreground">
                                                    {payment.sender_name} (
                                                    {payment.sender_bank}) →{' '}
                                                    {payment.bank_destination} ·{' '}
                                                    {formatDate(
                                                        payment.transfer_date,
                                                    )}
                                                </p>
                                                {payment.rejection_note && (
                                                    <p className="text-red-600 dark:text-red-300">
                                                        {payment.rejection_note}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <StatusPill
                                                    tone={
                                                        paymentTone[
                                                            payment.status.value
                                                        ]
                                                    }
                                                >
                                                    {payment.status.label}
                                                </StatusPill>
                                                {payment.proof_url && (
                                                    <a
                                                        href={payment.proof_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                                                    >
                                                        Bukti
                                                        <ExternalLink className="size-3.5" />
                                                    </a>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Card>
                    </div>

                    <Card title="Aktivitas" className="self-start">
                        <ol className="grid">
                            {[...order.timeline].reverse().map((entry, i) => (
                                <li
                                    key={`${entry.at}-${i}`}
                                    className="relative flex gap-3 pb-5 last:pb-0"
                                >
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            'relative z-10 mt-1.5 size-2.5 shrink-0 rounded-full',
                                            i === 0 ? 'bg-ember' : 'bg-border',
                                        )}
                                    />
                                    {i < order.timeline.length - 1 && (
                                        <span
                                            aria-hidden="true"
                                            className="absolute top-4 bottom-0 left-[4.5px] w-px bg-border"
                                        />
                                    )}
                                    <div className="min-w-0 text-sm">
                                        <p className="font-medium">
                                            {entry.label}
                                        </p>
                                        {entry.note && (
                                            <p className="text-muted-foreground">
                                                {entry.note}
                                            </p>
                                        )}
                                        <p className="text-xs text-muted-foreground">
                                            {formatDateTime(entry.at)}
                                            {entry.by ? ` · ${entry.by}` : ''}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </Card>
                </div>
            </div>

            <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
                <DialogContent className="rounded-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            Batalkan pesanan {order.code}?
                        </DialogTitle>
                        <DialogDescription>
                            Pelanggan akan menerima email pembatalan. Stok unit
                            dikembalikan bila booking sudah dibayar.
                        </DialogDescription>
                    </DialogHeader>
                    <Form
                        {...OrderController.status.form(order.code)}
                        options={{ preserveScroll: true }}
                        onSuccess={() => setCancelOpen(false)}
                        className="grid gap-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <input
                                    type="hidden"
                                    name="status"
                                    value="cancelled"
                                />
                                <div className="grid gap-2">
                                    <Label htmlFor="cancel-note">Alasan</Label>
                                    <textarea
                                        id="cancel-note"
                                        name="note"
                                        required
                                        maxLength={200}
                                        className={textareaClass}
                                        aria-invalid={
                                            errors.note ? true : undefined
                                        }
                                    />
                                    <InputError
                                        message={errors.note ?? errors.status}
                                    />
                                </div>
                                <DialogFooter className="gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setCancelOpen(false)}
                                        disabled={processing}
                                    >
                                        Kembali
                                    </Button>
                                    <Button
                                        type="submit"
                                        variant="destructive"
                                        disabled={processing}
                                    >
                                        {processing && <Spinner />}
                                        Batalkan pesanan
                                    </Button>
                                </DialogFooter>
                            </>
                        )}
                    </Form>
                </DialogContent>
            </Dialog>

            <SettlementDialog
                open={settleOpen}
                onClose={() => setSettleOpen(false)}
                code={order.code}
                customer={order.customer.name}
                defaults={settlement}
            />
        </>
    );
}

function SettlementDialog({
    open,
    onClose,
    code,
    customer,
    defaults,
}: {
    open: boolean;
    onClose: () => void;
    code: string;
    customer: string;
    defaults: { default_amount: number; destinations: string[] };
}) {
    const today = addDaysIso(0);

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
                <DialogHeader>
                    <DialogTitle>Catat pelunasan</DialogTitle>
                    <DialogDescription>
                        Mencatat pembayaran sisa harga dan menyelesaikan pesanan{' '}
                        {code}.
                    </DialogDescription>
                </DialogHeader>
                <Form
                    {...OrderController.settle.form(code)}
                    options={{ preserveScroll: true }}
                    onSuccess={onClose}
                    className="grid gap-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="settle-amount">
                                    Nominal (Rp)
                                </Label>
                                <Input
                                    id="settle-amount"
                                    name="amount"
                                    type="number"
                                    min={1}
                                    defaultValue={defaults.default_amount}
                                    className="font-mono"
                                    required
                                    aria-invalid={
                                        errors.amount ? true : undefined
                                    }
                                />
                                <InputError message={errors.amount} />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="settle-destination">
                                        Diterima via
                                    </Label>
                                    <Select
                                        name="bank_destination"
                                        defaultValue={defaults.destinations[0]}
                                    >
                                        <SelectTrigger
                                            id="settle-destination"
                                            className="w-full"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {defaults.destinations.map((d) => (
                                                <SelectItem key={d} value={d}>
                                                    {d}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={errors.bank_destination}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="settle-date">
                                        Tanggal bayar
                                    </Label>
                                    <Input
                                        id="settle-date"
                                        name="transfer_date"
                                        type="date"
                                        max={today}
                                        defaultValue={today}
                                        required
                                        aria-invalid={
                                            errors.transfer_date
                                                ? true
                                                : undefined
                                        }
                                    />
                                    <InputError
                                        message={errors.transfer_date}
                                    />
                                </div>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="settle-name">
                                        Nama pembayar
                                    </Label>
                                    <Input
                                        id="settle-name"
                                        name="sender_name"
                                        defaultValue={customer}
                                        maxLength={100}
                                        required
                                        aria-invalid={
                                            errors.sender_name
                                                ? true
                                                : undefined
                                        }
                                    />
                                    <InputError message={errors.sender_name} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="settle-bank">
                                        Bank / metode
                                    </Label>
                                    <Input
                                        id="settle-bank"
                                        name="sender_bank"
                                        maxLength={50}
                                        placeholder="Mis. BCA, Tunai, Leasing XYZ"
                                        required
                                        aria-invalid={
                                            errors.sender_bank
                                                ? true
                                                : undefined
                                        }
                                    />
                                    <InputError message={errors.sender_bank} />
                                </div>
                            </div>
                            <DialogFooter className="gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={onClose}
                                    disabled={processing}
                                >
                                    Batal
                                </Button>
                                <Button type="submit" disabled={processing}>
                                    {processing && <Spinner />}
                                    Simpan & selesaikan
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

OrderShow.layout = {
    breadcrumbs: [{ title: 'Pesanan', href: OrderController.index() }],
};
