import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, CalendarClock, MapPin } from 'lucide-react';
import { useState } from 'react';
import OrderStatusPill from '@/components/account/order-status-pill';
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
import { formatDateTime } from '@/lib/format';
import { cancel } from '@/routes/account/test-drives';
import cars from '@/routes/cars';
import type { TestDriveRow } from '@/types/staff';

type AccountTestDrive = TestDriveRow & { can_cancel: boolean };

export default function AccountTestDrives({
    test_drives,
}: {
    test_drives: AccountTestDrive[];
}) {
    const [cancelling, setCancelling] = useState<AccountTestDrive | null>(null);
    const [busy, setBusy] = useState(false);

    const confirmCancel = () => {
        if (!cancelling) {
            return;
        }

        router.post(
            cancel.url(cancelling.id),
            {},
            {
                preserveScroll: true,
                onStart: () => setBusy(true),
                onFinish: () => {
                    setBusy(false);
                    setCancelling(null);
                },
            },
        );
    };

    return (
        <>
            <Head title="Test Drive" />

            <header className="mb-10 md:mb-14">
                <p className="mb-4 label-spec text-ember">Akun Saya</p>
                <h1 className="font-display text-5xl leading-[0.9] font-extrabold tracking-tight uppercase md:text-7xl">
                    Test Drive
                </h1>
            </header>

            {test_drives.length === 0 ? (
                <div className="flex flex-col items-start gap-5 rounded-2xl border border-border bg-card p-8">
                    <CalendarClock
                        aria-hidden="true"
                        className="size-6 text-ember"
                    />
                    <p className="text-lg">Belum ada jadwal test drive.</p>
                    <Button asChild className="rounded-full px-5 font-semibold">
                        <Link href={cars.index()}>
                            Pilih mobil
                            <ArrowRight aria-hidden="true" />
                        </Link>
                    </Button>
                </div>
            ) : (
                <ul className="grid gap-4 md:grid-cols-2">
                    {test_drives.map((drive) => (
                        <li
                            key={drive.id}
                            className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <time
                                    dateTime={drive.scheduled_at}
                                    className="font-mono text-sm text-muted-foreground"
                                >
                                    {formatDateTime(drive.scheduled_at)}
                                </time>
                                <OrderStatusPill
                                    label={drive.status.label}
                                    tone={drive.status.tone}
                                />
                            </div>
                            <Link
                                href={cars.show(drive.car.slug)}
                                className="font-display text-2xl leading-none font-extrabold uppercase hover:text-ember"
                            >
                                {drive.car.name}
                            </Link>
                            {drive.showroom && (
                                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <MapPin className="size-3.5 text-ember" />
                                    {drive.showroom.name}, {drive.showroom.city}
                                </p>
                            )}
                            {drive.notes && (
                                <p className="text-sm text-muted-foreground">
                                    “{drive.notes}”
                                </p>
                            )}
                            {drive.can_cancel && (
                                <div className="mt-auto border-t border-border pt-4">
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => setCancelling(drive)}
                                        className="label-spec text-muted-foreground transition-colors hover:text-ember disabled:opacity-50"
                                    >
                                        Batalkan jadwal
                                    </button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            <Dialog
                open={cancelling !== null}
                onOpenChange={(open) => {
                    if (!open && !busy) {
                        setCancelling(null);
                    }
                }}
            >
                <DialogContent className="rounded-2xl sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Batalkan test drive {cancelling?.car.name ?? ''}?
                        </DialogTitle>
                        <DialogDescription>
                            Jadwal test drive pada{' '}
                            {cancelling
                                ? formatDateTime(cancelling.scheduled_at)
                                : ''}{' '}
                            akan dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCancelling(null)}
                            disabled={busy}
                        >
                            Kembali
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={confirmCancel}
                            disabled={busy}
                        >
                            {busy && <Spinner />}
                            Ya, batalkan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
