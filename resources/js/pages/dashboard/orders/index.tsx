import { Head, Link, router } from '@inertiajs/react';
import { ArrowUpRight, Receipt } from 'lucide-react';
import OrderController from '@/actions/App/Http/Controllers/Dashboard/OrderController';
import { DataTableShell } from '@/components/dashboard/data-table-shell';
import { DataToolbar } from '@/components/dashboard/data-toolbar';
import { EmptyState } from '@/components/dashboard/empty-state';
import { PageHeader } from '@/components/dashboard/page-header';
import { PaginationBar } from '@/components/dashboard/pagination-bar';
import { StatusPill } from '@/components/dashboard/status-pill';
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
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDate, formatRupiah } from '@/lib/format';
import { cleanQuery } from '@/lib/query';
import type { IndexFilters, Paginated } from '@/types';
import type { Option, StaffOrderRow } from '@/types/staff';

const ALL = 'all';

export default function OrdersIndex({
    items,
    filters,
    statuses,
}: {
    items: Paginated<StaffOrderRow>;
    filters: IndexFilters;
    statuses: Option[];
}) {
    const search = filters.q ?? '';
    const status = filters.status ?? '';

    const visit = (next: { q?: string; status?: string }) => {
        router.get(
            OrderController.index.url(),
            cleanQuery({ q: search, status, ...next }),
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const filtered = search !== '' || status !== '';

    return (
        <>
            <Head title="Pesanan" />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader eyebrow="Operasional" title="Pesanan" />

                <DataToolbar
                    search={search}
                    onSearch={(q) => visit({ q })}
                    filters={
                        <Select
                            value={status || ALL}
                            onValueChange={(value) =>
                                visit({ status: value === ALL ? '' : value })
                            }
                        >
                            <SelectTrigger
                                aria-label="Filter status"
                                className="h-10 w-52 rounded-xl bg-card"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL}>
                                    Semua status
                                </SelectItem>
                                {statuses.map((option) => (
                                    <SelectItem
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    }
                />

                <DataTableShell>
                    {items.data.length === 0 ? (
                        <EmptyState
                            icon={Receipt}
                            title={
                                filtered
                                    ? 'Pesanan tidak ditemukan'
                                    : 'Belum ada pesanan'
                            }
                            description={
                                filtered
                                    ? 'Tidak ada pesanan yang cocok dengan pencarian atau filter ini.'
                                    : 'Pesanan dari pelanggan akan muncul di sini.'
                            }
                        />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="pl-4 label-spec text-muted-foreground">
                                        Kode
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Mobil
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Pelanggan
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Skema
                                    </TableHead>
                                    <TableHead className="text-right label-spec text-muted-foreground">
                                        Subtotal
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Status
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Sales
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Dibuat
                                    </TableHead>
                                    <TableHead className="w-12 pr-4">
                                        <span className="sr-only">Buka</span>
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {items.data.map((order) => (
                                    <TableRow key={order.code}>
                                        <TableCell className="pl-4 font-mono text-sm whitespace-nowrap">
                                            {order.code}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {order.car_name}
                                            {order.color_name && (
                                                <span className="block text-xs font-normal text-muted-foreground">
                                                    {order.color_name}
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell>{order.customer}</TableCell>
                                        <TableCell>
                                            {order.payment_scheme}
                                        </TableCell>
                                        <TableCell className="text-right font-mono text-sm whitespace-nowrap">
                                            {formatRupiah(order.subtotal)}
                                        </TableCell>
                                        <TableCell>
                                            <StatusPill
                                                tone={order.status.tone}
                                            >
                                                {order.status.label}
                                            </StatusPill>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {order.sales ?? '—'}
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap text-muted-foreground">
                                            {formatDate(order.created_at)}
                                        </TableCell>
                                        <TableCell className="pr-4 text-right">
                                            <Link
                                                href={OrderController.show.url(
                                                    order.code,
                                                )}
                                                aria-label={`Buka pesanan ${order.code}`}
                                                className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-muted"
                                            >
                                                <ArrowUpRight className="size-4" />
                                            </Link>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </DataTableShell>

                <PaginationBar meta={items} />
            </div>
        </>
    );
}

OrdersIndex.layout = {
    breadcrumbs: [{ title: 'Pesanan', href: OrderController.index() }],
};
