import { Form, Head, router } from '@inertiajs/react';
import {
    Ban,
    CalendarClock,
    CalendarCog,
    Check,
    CheckCheck,
} from 'lucide-react';
import { useState } from 'react';
import TestDriveController from '@/actions/App/Http/Controllers/Dashboard/TestDriveController';
import { DataTableShell } from '@/components/dashboard/data-table-shell';
import { DataToolbar } from '@/components/dashboard/data-toolbar';
import { EmptyState } from '@/components/dashboard/empty-state';
import { PageHeader, StatusTabs } from '@/components/dashboard/page-header';
import { PaginationBar } from '@/components/dashboard/pagination-bar';
import { RowActions } from '@/components/dashboard/row-actions';
import type { RowAction } from '@/components/dashboard/row-actions';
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
import { addDaysIso } from '@/lib/test-drive';
import type { IndexFilters, Paginated } from '@/types';
import type { Option, TestDriveRow } from '@/types/staff';

const ALL = 'all';

const whenTabs = [
    { value: '', label: 'Semua' },
    { value: 'today', label: 'Hari ini' },
    { value: 'upcoming', label: 'Mendatang' },
    { value: 'past', label: 'Lewat' },
];

export default function TestDrivesIndex({
    items,
    filters,
    statuses,
    slots,
    max_days_ahead,
}: {
    items: Paginated<TestDriveRow>;
    filters: IndexFilters;
    statuses: Option[];
    slots: string[];
    max_days_ahead: number;
}) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<TestDriveRow | null>(null);

    const search = filters.q ?? '';
    const status = filters.status ?? '';
    const when = filters.when ?? '';

    const visit = (next: { q?: string; status?: string; when?: string }) => {
        router.get(
            TestDriveController.index.url(),
            cleanQuery({ q: search, status, when, ...next }),
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const act = (url: string) => router.post(url, {}, { preserveScroll: true });

    const actionsFor = (drive: TestDriveRow): RowAction[] => {
        const list: RowAction[] = [];
        const s = drive.status.value;

        if (s === 'requested') {
            list.push({
                label: 'Konfirmasi',
                icon: Check,
                onSelect: () => act(TestDriveController.confirm.url(drive.id)),
            });
        }

        if (s === 'requested' || s === 'confirmed') {
            list.push({
                label: 'Ubah jadwal',
                icon: CalendarCog,
                onSelect: () => {
                    setEditing(drive);
                    setOpen(true);
                },
            });
        }

        if (s === 'confirmed') {
            list.push({
                label: 'Tandai selesai',
                icon: CheckCheck,
                onSelect: () => act(TestDriveController.complete.url(drive.id)),
            });
        }

        if (s === 'requested' || s === 'confirmed') {
            list.push({
                label: 'Batalkan',
                icon: Ban,
                destructive: true,
                onSelect: () => act(TestDriveController.cancel.url(drive.id)),
            });
        }

        return list;
    };

    return (
        <>
            <Head title="Test Drive" />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader eyebrow="Operasional" title="Test Drive" />

                <div className="flex flex-wrap items-center gap-3">
                    <StatusTabs
                        items={whenTabs}
                        value={when}
                        onChange={(value) => visit({ when: value })}
                    />
                </div>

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
                            icon={CalendarClock}
                            title="Tidak ada test drive"
                            description="Permintaan test drive dari pelanggan akan muncul di sini."
                        />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="pl-4 label-spec text-muted-foreground">
                                        Jadwal
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Mobil
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Pelanggan
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Showroom
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Status
                                    </TableHead>
                                    <TableHead className="label-spec text-muted-foreground">
                                        Sales
                                    </TableHead>
                                    <TableHead className="w-12 pr-4">
                                        <span className="sr-only">Aksi</span>
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {items.data.map((drive) => {
                                    const actions = actionsFor(drive);

                                    return (
                                        <TableRow key={drive.id}>
                                            <TableCell className="pl-4 whitespace-nowrap">
                                                <span className="block font-medium">
                                                    {formatDate(drive.date)}
                                                </span>
                                                <span className="font-mono text-xs text-muted-foreground">
                                                    {drive.time}
                                                </span>
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {drive.car.name}
                                                {drive.notes && (
                                                    <span className="block max-w-64 truncate text-xs font-normal text-muted-foreground">
                                                        “{drive.notes}”
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {drive.customer.name}
                                                <span className="block font-mono text-xs text-muted-foreground">
                                                    {drive.customer.phone ??
                                                        drive.customer.email}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {drive.showroom
                                                    ? `${drive.showroom.name}, ${drive.showroom.city}`
                                                    : '—'}
                                            </TableCell>
                                            <TableCell>
                                                <StatusPill
                                                    tone={drive.status.tone}
                                                >
                                                    {drive.status.label}
                                                </StatusPill>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {drive.sales ?? '—'}
                                            </TableCell>
                                            <TableCell className="pr-4 text-right">
                                                {actions.length > 0 && (
                                                    <RowActions
                                                        items={actions}
                                                    />
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                </DataTableShell>

                <PaginationBar meta={items} />
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="rounded-2xl">
                    <DialogHeader>
                        <DialogTitle>Ubah jadwal test drive</DialogTitle>
                        <DialogDescription>
                            {editing
                                ? `${editing.car.name} · ${editing.customer.name}. Jadwal baru otomatis dikonfirmasi dan pelanggan menerima email.`
                                : ''}
                        </DialogDescription>
                    </DialogHeader>
                    {editing && (
                        <Form
                            key={editing.id}
                            {...TestDriveController.reschedule.form(editing.id)}
                            options={{ preserveScroll: true }}
                            onSuccess={() => setOpen(false)}
                            className="grid gap-4"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="td-date">
                                                Tanggal
                                            </Label>
                                            <Input
                                                id="td-date"
                                                name="date"
                                                type="date"
                                                min={addDaysIso(1)}
                                                max={addDaysIso(max_days_ahead)}
                                                defaultValue={
                                                    editing.is_past
                                                        ? addDaysIso(1)
                                                        : editing.date
                                                }
                                                required
                                                aria-invalid={
                                                    errors.date
                                                        ? true
                                                        : undefined
                                                }
                                            />
                                            <InputError message={errors.date} />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="td-time">Jam</Label>
                                            <Select
                                                name="time"
                                                defaultValue={
                                                    slots.includes(editing.time)
                                                        ? editing.time
                                                        : slots[0]
                                                }
                                            >
                                                <SelectTrigger
                                                    id="td-time"
                                                    className="w-full"
                                                >
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {slots.map((slot) => (
                                                        <SelectItem
                                                            key={slot}
                                                            value={slot}
                                                        >
                                                            {slot}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <InputError message={errors.time} />
                                        </div>
                                    </div>
                                    <DialogFooter className="gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setOpen(false)}
                                            disabled={processing}
                                        >
                                            Batal
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={processing}
                                        >
                                            {processing && <Spinner />}
                                            Simpan jadwal
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

TestDrivesIndex.layout = {
    breadcrumbs: [{ title: 'Test Drive', href: TestDriveController.index() }],
};
