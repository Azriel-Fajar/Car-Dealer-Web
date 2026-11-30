import { Form, Head, router } from '@inertiajs/react';
import { Mail, MessageSquareReply, Trash2 } from 'lucide-react';
import { useState } from 'react';
import InquiryController from '@/actions/App/Http/Controllers/Dashboard/InquiryController';
import { ConfirmDeleteDialog } from '@/components/dashboard/confirm-delete-dialog';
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
import { formatDateTime } from '@/lib/format';
import { cleanQuery } from '@/lib/query';
import type { IndexFilters, Paginated } from '@/types';
import type { Option } from '@/types/staff';

type InquiryRow = {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    service: string;
    message: string;
    status: { value: 'new' | 'replied'; label: string };
    handled_by: string | null;
    created_at: string;
};

export default function InquiriesIndex({
    items,
    filters,
    statuses,
}: {
    items: Paginated<InquiryRow>;
    filters: IndexFilters;
    statuses: Option[];
}) {
    const [replyOpen, setReplyOpen] = useState(false);
    const [replying, setReplying] = useState<InquiryRow | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState<InquiryRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const search = filters.q ?? '';
    const status = filters.status ?? '';

    const visit = (next: { q?: string; status?: string }) => {
        router.get(
            InquiryController.index.url(),
            cleanQuery({ q: search, status, ...next }),
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleDelete = () => {
        if (!deleting) {
            return;
        }

        router.delete(InquiryController.destroy.url(deleting.id), {
            preserveScroll: true,
            onStart: () => setDeleteProcessing(true),
            onFinish: () => {
                setDeleteProcessing(false);
                setDeleteOpen(false);
            },
        });
    };

    return (
        <>
            <Head title="Pesan Masuk" />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader eyebrow="Operasional" title="Pesan Masuk" />

                <div className="flex flex-wrap items-center gap-3">
                    <StatusTabs
                        items={[{ value: '', label: 'Semua' }, ...statuses]}
                        value={status}
                        onChange={(value) => visit({ status: value })}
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
                            icon={Mail}
                            title="Tidak ada pesan"
                            description="Pesan dari form kontak akan muncul di sini."
                        />
                    </div>
                ) : (
                    <ul className="grid gap-4 lg:grid-cols-2">
                        {items.data.map((inquiry) => (
                            <li
                                key={inquiry.id}
                                className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold">
                                            {inquiry.name}
                                        </p>
                                        <p className="truncate text-sm text-muted-foreground">
                                            {inquiry.email}
                                            {inquiry.phone && (
                                                <span className="font-mono">
                                                    {' '}
                                                    · {inquiry.phone}
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                    <StatusPill
                                        tone={
                                            inquiry.status.value === 'new'
                                                ? 'warning'
                                                : 'success'
                                        }
                                    >
                                        {inquiry.status.label}
                                    </StatusPill>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                    <span className="rounded-full border border-border px-2 py-0.5 label-spec">
                                        {inquiry.service}
                                    </span>
                                    <span>
                                        {formatDateTime(inquiry.created_at)}
                                    </span>
                                </div>
                                <p className="text-sm whitespace-pre-line">
                                    {inquiry.message}
                                </p>
                                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                                    <p className="text-xs text-muted-foreground">
                                        {inquiry.handled_by
                                            ? `Dibalas oleh ${inquiry.handled_by}`
                                            : 'Belum dibalas'}
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="rounded-lg text-muted-foreground hover:text-destructive"
                                            aria-label={`Hapus pesan dari ${inquiry.name}`}
                                            onClick={() => {
                                                setDeleting(inquiry);
                                                setDeleteOpen(true);
                                            }}
                                        >
                                            <Trash2 />
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant={
                                                inquiry.status.value === 'new'
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            className="rounded-lg"
                                            onClick={() => {
                                                setReplying(inquiry);
                                                setReplyOpen(true);
                                            }}
                                        >
                                            <MessageSquareReply />
                                            Balas
                                        </Button>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <PaginationBar meta={items} />
            </div>

            <Dialog open={replyOpen} onOpenChange={setReplyOpen}>
                <DialogContent className="rounded-2xl sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>Balas {replying?.name}</DialogTitle>
                        <DialogDescription>
                            Balasan dikirim lewat email ke {replying?.email}.
                        </DialogDescription>
                    </DialogHeader>
                    {replying && (
                        <Form
                            key={replying.id}
                            {...InquiryController.reply.form(replying.id)}
                            options={{ preserveScroll: true }}
                            onSuccess={() => setReplyOpen(false)}
                            className="grid gap-4"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <blockquote className="max-h-32 overflow-y-auto rounded-xl bg-muted px-4 py-3 text-sm whitespace-pre-line text-muted-foreground">
                                        {replying.message}
                                    </blockquote>
                                    <div className="grid gap-2">
                                        <Label htmlFor="reply-message">
                                            Balasan
                                        </Label>
                                        <textarea
                                            id="reply-message"
                                            name="message"
                                            required
                                            maxLength={2000}
                                            autoFocus
                                            className={`${textareaClass} min-h-40`}
                                            aria-invalid={
                                                errors.message
                                                    ? true
                                                    : undefined
                                            }
                                        />
                                        <InputError message={errors.message} />
                                    </div>
                                    <DialogFooter className="gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setReplyOpen(false)}
                                            disabled={processing}
                                        >
                                            Batal
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={processing}
                                        >
                                            {processing && <Spinner />}
                                            Kirim balasan
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    )}
                </DialogContent>
            </Dialog>

            <ConfirmDeleteDialog
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title={`Hapus pesan dari ${deleting?.name ?? ''}?`}
                description="Pesan akan dihapus permanen."
                onConfirm={handleDelete}
                processing={deleteProcessing}
            />
        </>
    );
}

InquiriesIndex.layout = {
    breadcrumbs: [{ title: 'Pesan Masuk', href: InquiryController.index() }],
};
