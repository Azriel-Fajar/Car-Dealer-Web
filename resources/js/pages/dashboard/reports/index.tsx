import { Head, router } from '@inertiajs/react';
import { Download } from 'lucide-react';
import ReportController from '@/actions/App/Http/Controllers/Dashboard/ReportController';
import ReportExportController from '@/actions/App/Http/Controllers/Dashboard/ReportExportController';
import { BarChart } from '@/components/dashboard/bar-chart';
import { DataTableShell } from '@/components/dashboard/data-table-shell';
import { PageHeader } from '@/components/dashboard/page-header';
import { StatusPill } from '@/components/dashboard/status-pill';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableFooter,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatRupiah, formatRupiahShort } from '@/lib/format';
import type { StatusTone } from '@/types';
import type { MonthlyRow, TopModel } from '@/types/staff';

type StatusCount = { label: string; tone: StatusTone; total: number };

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-2xl border border-border bg-card p-5">
            <p className="label-spec text-muted-foreground">{label}</p>
            <p className="mt-4 font-display text-3xl leading-none font-extrabold tabular-nums md:text-4xl">
                {value}
            </p>
        </div>
    );
}

function StatusList({ title, items }: { title: string; items: StatusCount[] }) {
    return (
        <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
            <h2 className="mb-4 text-base font-semibold">{title}</h2>
            <ul className="grid gap-2.5">
                {items.map((item) => (
                    <li
                        key={item.label}
                        className="flex items-center justify-between gap-3 text-sm"
                    >
                        <StatusPill tone={item.tone}>{item.label}</StatusPill>
                        <span className="font-mono tabular-nums">
                            {item.total}
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default function ReportsIndex({
    year,
    years,
    monthly,
    totals,
    top_models,
    order_statuses,
    test_drive_statuses,
}: {
    year: number;
    years: number[];
    monthly: MonthlyRow[];
    totals: {
        orders: number;
        sold: number;
        sales_value: number;
        revenue: number;
    };
    top_models: TopModel[];
    order_statuses: StatusCount[];
    test_drive_statuses: StatusCount[];
}) {
    return (
        <>
            <Head title={`Laporan ${year}`} />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader title={`Laporan ${year}`}>
                    <Button
                        variant="outline"
                        asChild
                        className="h-10 rounded-xl bg-card"
                    >
                        <a
                            href={ReportExportController.url({
                                query: { year },
                            })}
                        >
                            <Download className="size-4" />
                            Export CSV
                        </a>
                    </Button>
                    <Select
                        value={String(year)}
                        onValueChange={(value) =>
                            router.get(
                                ReportController.url(),
                                { year: value },
                                { preserveScroll: true, replace: true },
                            )
                        }
                    >
                        <SelectTrigger
                            aria-label="Pilih tahun"
                            className="h-10 w-32 rounded-xl bg-card"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {years.map((y) => (
                                <SelectItem key={y} value={String(y)}>
                                    {y}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </PageHeader>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Stat label="Pesanan masuk" value={String(totals.orders)} />
                    <Stat label="Unit terjual" value={String(totals.sold)} />
                    <Stat
                        label="Nilai penjualan"
                        value={formatRupiahShort(totals.sales_value)}
                    />
                    <Stat
                        label="Uang masuk"
                        value={formatRupiahShort(totals.revenue)}
                    />
                </div>

                <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
                    <h2 className="mb-5 text-base font-semibold">
                        Nilai penjualan per bulan
                    </h2>
                    <BarChart
                        className="h-64"
                        data={monthly.map((m) => ({
                            label: m.label.split(' ')[0],
                            value: m.sales_value,
                            hint: `${m.label}: ${formatRupiah(m.sales_value)} · ${m.sold} unit`,
                        }))}
                        format={formatRupiahShort}
                    />
                </section>

                <div className="grid gap-4 xl:grid-cols-3">
                    <div className="min-w-0 xl:col-span-2">
                        <DataTableShell>
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="pl-4 label-spec text-muted-foreground">
                                            Bulan
                                        </TableHead>
                                        <TableHead className="text-right label-spec text-muted-foreground">
                                            Pesanan
                                        </TableHead>
                                        <TableHead className="text-right label-spec text-muted-foreground">
                                            Terjual
                                        </TableHead>
                                        <TableHead className="text-right label-spec text-muted-foreground">
                                            Nilai penjualan
                                        </TableHead>
                                        <TableHead className="pr-4 text-right label-spec text-muted-foreground">
                                            Uang masuk
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {monthly.map((m) => (
                                        <TableRow key={m.month}>
                                            <TableCell className="pl-4">
                                                {m.label}
                                            </TableCell>
                                            <TableCell className="text-right font-mono">
                                                {m.orders}
                                            </TableCell>
                                            <TableCell className="text-right font-mono">
                                                {m.sold}
                                            </TableCell>
                                            <TableCell className="text-right font-mono whitespace-nowrap">
                                                {formatRupiah(m.sales_value)}
                                            </TableCell>
                                            <TableCell className="pr-4 text-right font-mono whitespace-nowrap">
                                                {formatRupiah(m.revenue)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                                <TableFooter>
                                    <TableRow>
                                        <TableCell className="pl-4 font-semibold">
                                            Total
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            {totals.orders}
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            {totals.sold}
                                        </TableCell>
                                        <TableCell className="text-right font-mono whitespace-nowrap">
                                            {formatRupiah(totals.sales_value)}
                                        </TableCell>
                                        <TableCell className="pr-4 text-right font-mono whitespace-nowrap">
                                            {formatRupiah(totals.revenue)}
                                        </TableCell>
                                    </TableRow>
                                </TableFooter>
                            </Table>
                        </DataTableShell>
                    </div>

                    <div className="grid content-start gap-4">
                        <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
                            <h2 className="mb-4 text-base font-semibold">
                                Model terlaris
                            </h2>
                            {top_models.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    Belum ada penjualan di tahun ini.
                                </p>
                            ) : (
                                <ol className="grid gap-3">
                                    {top_models.map((model, i) => (
                                        <li
                                            key={model.car_name}
                                            className="flex items-baseline justify-between gap-3 text-sm"
                                        >
                                            <span className="min-w-0 truncate">
                                                <span className="mr-2 font-mono text-xs text-muted-foreground">
                                                    {String(i + 1).padStart(
                                                        2,
                                                        '0',
                                                    )}
                                                </span>
                                                {model.car_name}
                                            </span>
                                            <span className="shrink-0 text-right font-mono text-xs text-muted-foreground">
                                                {model.sold} unit ·{' '}
                                                {formatRupiahShort(
                                                    model.sales_value,
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                            )}
                        </section>
                        <StatusList
                            title="Status pesanan"
                            items={order_statuses}
                        />
                        <StatusList
                            title="Status test drive"
                            items={test_drive_statuses}
                        />
                    </div>
                </div>
            </div>
        </>
    );
}

ReportsIndex.layout = {
    breadcrumbs: [{ title: 'Laporan', href: ReportController() }],
};
