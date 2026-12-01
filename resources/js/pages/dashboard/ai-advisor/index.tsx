import { Head, router, useForm } from '@inertiajs/react';
import { Bot, Trash2, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import aiAdvisor, { settings } from '@/routes/dashboard/ai-advisor';
import { destroy as destroyLogs } from '@/routes/dashboard/ai-advisor/logs';
import { BarChart } from '@/components/dashboard/bar-chart';
import { ConfirmDeleteDialog } from '@/components/dashboard/confirm-delete-dialog';
import { DataTableShell } from '@/components/dashboard/data-table-shell';
import { EmptyState } from '@/components/dashboard/empty-state';
import { PageHeader } from '@/components/dashboard/page-header';
import { PaginationBar } from '@/components/dashboard/pagination-bar';
import { StatusPill } from '@/components/dashboard/status-pill';
import InputError from '@/components/input-error';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDateTime } from '@/lib/format';
import { cleanQuery } from '@/lib/query';
import type { Paginated } from '@/types';
import type { AiAdvisorDay, AiAdvisorLog, Option } from '@/types/staff';

type Settings = {
    enabled: boolean;
    daily_token_budget: number;
    api_key_configured: boolean;
    turnstile_configured: boolean;
};

const nf = new Intl.NumberFormat('id-ID');

function Stat({
    label,
    value,
    children,
}: {
    label: string;
    value: string;
    children?: React.ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-border bg-card p-5">
            <p className="label-spec text-muted-foreground">{label}</p>
            <p className="mt-4 font-display text-3xl leading-none font-extrabold tabular-nums md:text-4xl">
                {value}
            </p>
            {children}
        </div>
    );
}

export default function AiAdvisorIndex({
    settings: config,
    today,
    daily,
    logs,
    filters,
    statuses,
}: {
    settings: Settings;
    today: { requests: number; tokens: number; blocked: number };
    daily: AiAdvisorDay[];
    logs: Paginated<AiAdvisorLog>;
    filters: { status: string | null };
    statuses: Option[];
}) {
    const form = useForm({
        enabled: config.enabled,
        daily_token_budget: String(config.daily_token_budget),
    });
    const [clearOpen, setClearOpen] = useState(false);
    const [clearing, setClearing] = useState(false);

    const status = filters.status ?? '';
    const used = Math.min(
        100,
        config.daily_token_budget > 0
            ? (today.tokens / config.daily_token_budget) * 100
            : 0,
    );

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.put(settings.url(), { preserveScroll: true });
    };

    const filterStatus = (value: string) => {
        router.get(
            aiAdvisor.index.url(),
            cleanQuery({ status: value === 'all' ? '' : value }),
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const clearLogs = () => {
        router.delete(destroyLogs.url(), {
            preserveScroll: true,
            onStart: () => setClearing(true),
            onFinish: () => {
                setClearing(false);
                setClearOpen(false);
            },
        });
    };

    return (
        <>
            <Head title="AI Car Advisor" />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader eyebrow="Admin" title="AI Car Advisor" />
                <p className="-mt-3 max-w-2xl text-sm text-muted-foreground">
                    Pantau pemakaian asisten AI di situs publik, atur batas
                    token harian, dan tinjau percakapan yang masuk.
                </p>

                {!config.api_key_configured && (
                    <Alert variant="destructive">
                        <TriangleAlert />
                        <AlertDescription>
                            OPENAI_API_KEY belum diisi di .env — advisor akan
                            menjawab &quot;sedang sibuk&quot;.
                        </AlertDescription>
                    </Alert>
                )}
                {!config.turnstile_configured && (
                    <Alert>
                        <AlertDescription>
                            Turnstile belum dikonfigurasi. Perlindungan memakai
                            honeypot dan pembatasan laju (rate limit).
                        </AlertDescription>
                    </Alert>
                )}

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Stat
                        label="Request hari ini"
                        value={nf.format(today.requests)}
                    />
                    <Stat
                        label="Token hari ini"
                        value={nf.format(today.tokens)}
                    >
                        <div
                            role="progressbar"
                            aria-valuenow={Math.round(used)}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label="Pemakaian budget token"
                            className="mt-4 h-2 overflow-hidden rounded-full bg-muted"
                        >
                            <div
                                className={`h-full rounded-full ${used >= 90 ? 'bg-destructive' : 'bg-primary'}`}
                                style={{ width: `${used}%` }}
                            />
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                            dari {nf.format(config.daily_token_budget)} token
                        </p>
                    </Stat>
                    <Stat
                        label="Diblokir hari ini"
                        value={nf.format(today.blocked)}
                    />
                    <Stat
                        label="Status advisor"
                        value={config.enabled ? 'Aktif' : 'Nonaktif'}
                    />
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                    <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
                        <h2 className="mb-5 text-base font-semibold">
                            Request per hari (14 hari)
                        </h2>
                        <BarChart
                            className="h-56"
                            data={daily.map((d) => ({
                                label: d.label,
                                value: d.requests,
                                hint: `${d.label}: ${d.requests} request · ${d.blocked} diblokir`,
                            }))}
                            format={(v) => nf.format(v)}
                        />
                    </section>
                    <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
                        <h2 className="mb-5 text-base font-semibold">
                            Token per hari (14 hari)
                        </h2>
                        <BarChart
                            className="h-56"
                            data={daily.map((d) => ({
                                label: d.label,
                                value: d.tokens,
                                hint: `${d.label}: ${nf.format(d.tokens)} token`,
                            }))}
                            format={(v) => nf.format(v)}
                        />
                    </section>
                </div>

                <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
                    <h2 className="mb-4 text-base font-semibold">Pengaturan</h2>
                    <form onSubmit={submit} className="grid max-w-md gap-4">
                        <div className="flex items-center gap-3">
                            <Checkbox
                                id="advisor-enabled"
                                checked={form.data.enabled}
                                onCheckedChange={(v) =>
                                    form.setData('enabled', v === true)
                                }
                            />
                            <Label htmlFor="advisor-enabled">
                                Aktifkan AI Car Advisor
                            </Label>
                        </div>
                        <InputError message={form.errors.enabled} />
                        <div className="grid gap-2">
                            <Label htmlFor="advisor-budget">
                                Budget token harian
                            </Label>
                            <Input
                                id="advisor-budget"
                                type="number"
                                min={1000}
                                max={10000000}
                                step={1}
                                inputMode="numeric"
                                value={form.data.daily_token_budget}
                                onChange={(e) =>
                                    form.setData(
                                        'daily_token_budget',
                                        e.target.value,
                                    )
                                }
                                aria-invalid={
                                    form.errors.daily_token_budget
                                        ? true
                                        : undefined
                                }
                            />
                            <InputError
                                message={form.errors.daily_token_budget}
                            />
                        </div>
                        <div>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Spinner />}
                                Simpan pengaturan
                            </Button>
                        </div>
                    </form>
                </section>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-semibold">Log percakapan</h2>
                    <div className="flex flex-wrap items-center gap-2">
                        <Select
                            value={status === '' ? 'all' : status}
                            onValueChange={filterStatus}
                        >
                            <SelectTrigger
                                aria-label="Filter status"
                                className="h-10 w-44 rounded-xl bg-card"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    Semua status
                                </SelectItem>
                                {statuses.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button
                            variant="outline"
                            className="rounded-xl text-destructive"
                            onClick={() => setClearOpen(true)}
                            disabled={logs.total === 0}
                        >
                            <Trash2 />
                            Hapus semua log
                        </Button>
                    </div>
                </div>

                {logs.data.length === 0 ? (
                    <div className="rounded-2xl border border-border bg-card">
                        <EmptyState
                            icon={Bot}
                            title="Belum ada log"
                            description="Percakapan dengan AI Car Advisor akan muncul di sini."
                        />
                    </div>
                ) : (
                    <DataTableShell>
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="pl-4 label-spec text-muted-foreground">
                                        Waktu
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Pengguna
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Pertanyaan
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Jawaban
                                    </TableHead>
                                    <TableHead className="text-right label-spec text-muted-foreground">
                                        Token
                                    </TableHead>
                                    <TableHead className="pr-4 label-spec text-muted-foreground">
                                        Status
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {logs.data.map((log) => (
                                    <TableRow key={log.id}>
                                        <TableCell className="pl-4 whitespace-nowrap">
                                            {formatDateTime(log.created_at)}
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap">
                                            {log.user ?? 'Tamu'}
                                        </TableCell>
                                        <TableCell
                                            className="max-w-64 truncate"
                                            title={log.question}
                                        >
                                            {log.question}
                                        </TableCell>
                                        <TableCell
                                            className="max-w-64 truncate text-muted-foreground"
                                            title={log.reply_excerpt ?? ''}
                                        >
                                            {log.reply_excerpt ?? '—'}
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            {nf.format(log.tokens)}
                                        </TableCell>
                                        <TableCell className="pr-4">
                                            <div className="flex flex-col items-start gap-1">
                                                <StatusPill
                                                    tone={log.status.tone}
                                                >
                                                    {log.status.label}
                                                </StatusPill>
                                                {log.block_reason && (
                                                    <span className="text-xs text-muted-foreground">
                                                        {log.block_reason}
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </DataTableShell>
                )}

                <PaginationBar meta={logs} />
            </div>

            <ConfirmDeleteDialog
                open={clearOpen}
                onOpenChange={setClearOpen}
                title="Hapus semua log?"
                description="Seluruh log percakapan AI Advisor akan dihapus permanen."
                onConfirm={clearLogs}
                processing={clearing}
            />
        </>
    );
}

AiAdvisorIndex.layout = {
    breadcrumbs: [{ title: 'AI Advisor', href: aiAdvisor.index() }],
};
