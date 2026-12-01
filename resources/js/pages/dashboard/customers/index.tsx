import { Head, router } from '@inertiajs/react';
import { Ban, CircleCheck, Users } from 'lucide-react';
import CustomerController from '@/actions/App/Http/Controllers/Dashboard/CustomerController';
import { DataTableShell } from '@/components/dashboard/data-table-shell';
import { DataToolbar } from '@/components/dashboard/data-toolbar';
import { EmptyState } from '@/components/dashboard/empty-state';
import { PageHeader } from '@/components/dashboard/page-header';
import { PaginationBar } from '@/components/dashboard/pagination-bar';
import { StatusPill } from '@/components/dashboard/status-pill';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import { cleanQuery } from '@/lib/query';
import { index as ordersIndex } from '@/routes/dashboard/orders';
import type { IndexFilters, Paginated } from '@/types';

type CustomerRow = {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    is_active: boolean;
    orders_count: number;
    test_drives_count: number;
    last_order_at: string | null;
    created_at: string;
};

export default function CustomersIndex({
    items,
    filters,
}: {
    items: Paginated<CustomerRow>;
    filters: IndexFilters;
}) {
    const search = filters.q ?? '';

    return (
        <>
            <Head title="Pelanggan" />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader title="Pelanggan" />

                <DataToolbar
                    search={search}
                    onSearch={(q) =>
                        router.get(
                            CustomerController.index.url(),
                            cleanQuery({ q }),
                            {
                                preserveState: true,
                                preserveScroll: true,
                                replace: true,
                            },
                        )
                    }
                />

                <DataTableShell>
                    {items.data.length === 0 ? (
                        <EmptyState
                            icon={Users}
                            title={
                                search
                                    ? 'Pelanggan tidak ditemukan'
                                    : 'Belum ada pelanggan'
                            }
                            description="Pelanggan yang mendaftar akan muncul di sini."
                        />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="pl-4 label-spec text-muted-foreground">
                                        Nama
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Kontak
                                    </TableHead>
                                    <TableHead className="text-right label-spec text-muted-foreground">
                                        Pesanan
                                    </TableHead>
                                    <TableHead className="text-right label-spec text-muted-foreground">
                                        Test drive
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Pesanan terakhir
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Terdaftar
                                    </TableHead>
                                    <TableHead className="pr-4 label-spec text-muted-foreground">
                                        Status
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {items.data.map((customer) => (
                                    <TableRow key={customer.id}>
                                        <TableCell className="pl-4 font-medium">
                                            {customer.orders_count > 0 ? (
                                                <a
                                                    href={ordersIndex.url({
                                                        query: {
                                                            q: customer.name,
                                                        },
                                                    })}
                                                    className="hover:underline"
                                                >
                                                    {customer.name}
                                                </a>
                                            ) : (
                                                customer.name
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {customer.email}
                                            <span className="block font-mono text-xs text-muted-foreground">
                                                {customer.phone ?? '—'}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            {customer.orders_count}
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            {customer.test_drives_count}
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap text-muted-foreground">
                                            {customer.last_order_at
                                                ? formatDate(
                                                      customer.last_order_at,
                                                  )
                                                : '—'}
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap text-muted-foreground">
                                            {formatDate(customer.created_at)}
                                        </TableCell>
                                        <TableCell className="pr-4">
                                            <StatusPill
                                                tone={
                                                    customer.is_active
                                                        ? 'success'
                                                        : 'neutral'
                                                }
                                                icon={
                                                    customer.is_active
                                                        ? CircleCheck
                                                        : Ban
                                                }
                                            >
                                                {customer.is_active
                                                    ? 'Aktif'
                                                    : 'Nonaktif'}
                                            </StatusPill>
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

CustomersIndex.layout = {
    breadcrumbs: [{ title: 'Pelanggan', href: CustomerController.index() }],
};
