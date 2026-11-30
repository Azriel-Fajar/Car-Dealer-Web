import { Form, Head, Link, router } from '@inertiajs/react';
import { Check, ExternalLink, FileText, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import PaymentVerificationController from '@/actions/App/Http/Controllers/Dashboard/PaymentVerificationController';
import { DataToolbar } from '@/components/dashboard/data-toolbar';
import { EmptyState } from '@/components/dashboard/empty-state';
import {
    PageHeader,
    StatusTabs,
    textareaClass,
} from '@/components/dashboard/page-header';
import { PaginationBar } from '@/components/dashboard/pagination-bar';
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
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';
import { cleanQuery } from '@/lib/query';
import { show as orderShow } from '@/routes/dashboard/orders';
import type { IndexFilters, Paginated, StatusTone } from '@/types';
import type { Option } from '@/types/staff';

type PaymentRow = {
    id: number;
    order: {
        code: string;
        car_name: string;
        status: { value: string; label: string; tone: StatusTone };
    };
    customer: { name: string; email: string };
    amount: number;
    bank_destination: string;
    sender_name: string;
    sender_bank: string;
    transfer_date: string;
    status: { value: 'submitted' | 'approved' | 'rejected'; label: string };
    rejection_note: string | null;
    proof_url: string | null;
    proof_is_pdf: boolean;
    verified_by: string | null;
    verified_at: string | null;
    created_at: string;
    can_verify: boolean;
};

const paymentTone: Record<PaymentRow['status']['value'], StatusTone> = {
    submitted: 'warning',
    approved: 'success',
    rejected: 'danger',
};

export default function PaymentsIndex({
    items,
    filters,
    counts,
    statuses,
}: {
    items: Paginated<PaymentRow>;
    filters: IndexFilters;
    counts: Record<string, number>;
    statuses: Option[];
}) {
    const [open, setOpen] = useState(false);
    const [selected, setSelected] = useState<PaymentRow | null>(null);

    const search = filters.q ?? '';
    const status = filters.status ?? 'submitted';

    const visit = (next: { q?: string; status?: string }) => {
        router.get(
            PaymentVerificationController.index.url(),
            cleanQuery({ q: search, status, ...next }),
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const review = (payment: PaymentRow) => {
        setSelected(payment);
        setOpen(true);
    };

    return (
        <>
            <Head title="Verifikasi Pembayaran" />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    eyebrow="Operasional"
                    title="Verifikasi Pembayaran"
                />

                <div className="flex flex-wrap items-center gap-3">
                    <StatusTabs
                        value={status}
                        onChange={(value) => visit({ status: value })}
                        items={statuses.map((option) => ({
                            ...option,
                            label:
                                option.value === 'submitted'
                                    ? 'Menunggu'
                                    : option.label,
                            count: counts[option.value],
                        }))}
                    />
                    <div className="w-full sm:ml-auto sm:w-auto">
                        <DataToolbar
                            search={search}
                            onSearch={(q) => visit({ q })}
                        />
                    </div>
                </div>

                {items.data.length === 0 ? (
                    <div className="rounded-2xl border border-border bg-card">
                        <EmptyState
                            icon={ShieldCheck}
                            title={
                                status === 'submitted'
                                    ? 'Antrean kosong'
                                    : 'Tidak ada data'
                            }
                            description={
                                status === 'submitted'
                                    ? 'Semua bukti transfer sudah diverifikasi.'
                                    : 'Belum ada pembayaran dengan status ini.'
                            }
                        />
                    </div>
                ) : (
                    <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                        {items.data.map((payment) => (
                            <li
                                key={payment.id}
                                className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <Link
                                            href={orderShow.url(
                                                payment.order.code,
                                            )}
                                            className="font-mono text-xs text-muted-foreground hover:text-foreground hover:underline"
                                        >
                                            {payment.order.code}
                                        </Link>
                                        <p className="truncate font-semibold">
                                            {payment.order.car_name}
                                        </p>
                                        <p className="truncate text-sm text-muted-foreground">
                                            {payment.customer.name}
                                        </p>
                                    </div>
                                    <StatusPill
                                        tone={paymentTone[payment.status.value]}
                                    >
                                        {payment.status.label}
                                    </StatusPill>
                                </div>

                                <p className="font-display text-3xl leading-none font-extrabold tabular-nums">
                                    {formatRupiah(payment.amount)}
                                </p>

                                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                                    <div>
                                        <dt className="label-spec text-muted-foreground">
                                            Pengirim
                                        </dt>
                                        <dd className="truncate">
                                            {payment.sender_name}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="label-spec text-muted-foreground">
                                            Bank pengirim
                                        </dt>
                                        <dd className="truncate">
                                            {payment.sender_bank}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="label-spec text-muted-foreground">
                                            Ke rekening
                                        </dt>
                                        <dd>{payment.bank_destination}</dd>
                                    </div>
                                    <div>
                                        <dt className="label-spec text-muted-foreground">
                                            Tgl transfer
                                        </dt>
                                        <dd>
                                            {formatDate(payment.transfer_date)}
                                        </dd>
                                    </div>
                                </dl>

                                {payment.rejection_note && (
                                    <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                                        {payment.rejection_note}
                                    </p>
                                )}

                                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                                    <p className="text-xs text-muted-foreground">
                                        {payment.verified_by
                                            ? `Oleh ${payment.verified_by}`
                                            : `Dikirim ${formatDateTime(payment.created_at)}`}
                                    </p>
                                    <Button
                                        size="sm"
                                        variant={
                                            payment.can_verify
                                                ? 'default'
                                                : 'outline'
                                        }
                                        className="rounded-lg"
                                        onClick={() => review(payment)}
                                    >
                                        {payment.can_verify
                                            ? 'Periksa bukti'
                                            : 'Lihat bukti'}
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <PaginationBar meta={items} />
            </div>

            <ReviewDialog
                open={open}
                payment={selected}
                onClose={() => setOpen(false)}
            />
        </>
    );
}

function ReviewDialog({
    open,
    payment,
    onClose,
}: {
    open: boolean;
    payment: PaymentRow | null;
    onClose: () => void;
}) {
    const [rejecting, setRejecting] = useState(false);
    const [approving, setApproving] = useState(false);

    const approve = () => {
        if (!payment) {
            return;
        }

        router.post(
            PaymentVerificationController.approve.url(payment.id),
            {},
            {
                preserveScroll: true,
                onStart: () => setApproving(true),
                onFinish: () => setApproving(false),
                onSuccess: onClose,
            },
        );
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next) {
                    onClose();
                    setRejecting(false);
                }
            }}
        >
            <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>
                        Bukti transfer {payment?.order.code}
                    </DialogTitle>
                    <DialogDescription>
                        {payment
                            ? `${payment.sender_name} (${payment.sender_bank}) → ${payment.bank_destination} · ${formatRupiah(payment.amount)} · ${formatDate(payment.transfer_date)}`
                            : ''}
                    </DialogDescription>
                </DialogHeader>

                {payment?.proof_url && (
                    <div className="overflow-hidden rounded-xl border border-border bg-muted">
                        {payment.proof_is_pdf ? (
                            <div className="flex flex-col items-center gap-3 p-10 text-center">
                                <FileText className="size-10 text-muted-foreground" />
                                <p className="text-sm text-muted-foreground">
                                    Bukti berupa PDF.
                                </p>
                                <Button asChild variant="outline" size="sm">
                                    <a
                                        href={payment.proof_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        Buka PDF
                                        <ExternalLink />
                                    </a>
                                </Button>
                            </div>
                        ) : (
                            <a
                                href={payment.proof_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Buka ukuran penuh"
                            >
                                <img
                                    src={payment.proof_url}
                                    alt={`Bukti transfer ${payment.order.code}`}
                                    className="mx-auto max-h-[55vh] w-auto object-contain"
                                />
                            </a>
                        )}
                    </div>
                )}

                {payment && !payment.can_verify && (
                    <p className="text-sm text-muted-foreground">
                        Pembayaran ini sudah diverifikasi
                        {payment.verified_by
                            ? ` oleh ${payment.verified_by}`
                            : ''}
                        .
                    </p>
                )}

                {payment?.can_verify &&
                    (rejecting ? (
                        <Form
                            {...PaymentVerificationController.reject.form(
                                payment.id,
                            )}
                            options={{ preserveScroll: true }}
                            onSuccess={() => {
                                setRejecting(false);
                                onClose();
                            }}
                            className="grid gap-4"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <div className="grid gap-2">
                                        <Label htmlFor="rejection-note">
                                            Alasan penolakan
                                        </Label>
                                        <textarea
                                            id="rejection-note"
                                            name="rejection_note"
                                            maxLength={200}
                                            required
                                            autoFocus
                                            placeholder="Mis. nominal tidak sesuai, bukti tidak terbaca…"
                                            className={textareaClass}
                                            aria-invalid={
                                                errors.rejection_note
                                                    ? true
                                                    : undefined
                                            }
                                        />
                                        <InputError
                                            message={errors.rejection_note}
                                        />
                                    </div>
                                    <DialogFooter className="gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setRejecting(false)}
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
                                            Tolak pembayaran
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    ) : (
                        <DialogFooter className="gap-2">
                            <Button
                                variant="outline"
                                onClick={() => setRejecting(true)}
                                disabled={approving}
                            >
                                <X />
                                Tolak
                            </Button>
                            <Button onClick={approve} disabled={approving}>
                                {approving ? <Spinner /> : <Check />}
                                Setujui pembayaran
                            </Button>
                        </DialogFooter>
                    ))}
            </DialogContent>
        </Dialog>
    );
}

PaymentsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Verifikasi Pembayaran',
            href: PaymentVerificationController.index(),
        },
    ],
};
