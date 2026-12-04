import { Form, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useAuthUser } from '@/hooks/use-auth-user';
import { addDaysIso } from '@/lib/test-drive';
import { cn } from '@/lib/utils';
import cars from '@/routes/cars';
import type { CarDetail } from '@/types/catalog';

export type TestDriveConfig = {
    showrooms: { id: number; name: string; city: string }[];
    default_showroom_id: number | null;
    slots: string[];
    max_days_ahead: number;
};

const fieldClass =
    'h-11 w-full rounded-xl border border-input bg-transparent px-3 text-sm [color-scheme:dark] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive';

/**
 * "Jadwalkan Test Drive": customers get a booking dialog, guests go through login
 * (the GET route sends them back here with `?jadwal=1`), staff see nothing.
 */
export default function TestDriveButton({
    car,
    autoOpen = false,
    className,
}: {
    car: CarDetail;
    autoOpen?: boolean;
    className?: string;
}) {
    const user = useAuthUser();
    const config = usePage().props.test_drive as TestDriveConfig;
    const [open, setOpen] = useState(false);
    const [slot, setSlot] = useState(config.slots[0] ?? '');

    useEffect(() => {
        if (
            autoOpen &&
            user?.role === 'customer' &&
            new URLSearchParams(window.location.search).get('jadwal') === '1'
        ) {
            setOpen(true);
        }
    }, [autoOpen, user?.role]);

    if (user && user.role !== 'customer') {
        return null;
    }

    const label = (
        <>
            Jadwalkan Test Drive
            <ArrowUpRight className="size-4" />
        </>
    );

    if (!user) {
        return (
            <Button
                asChild
                size="lg"
                className={cn('rounded-full px-6 font-semibold', className)}
            >
                <Link href={cars.testDrive.url(car.slug)} data-magnetic>
                    {label}
                </Link>
            </Button>
        );
    }

    return (
        <>
            <Button
                size="lg"
                className={cn('rounded-full px-6 font-semibold', className)}
                onClick={() => setOpen(true)}
                data-magnetic
            >
                {label}
            </Button>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="surface-public dark max-h-[92vh] overflow-y-auto rounded-2xl border-border bg-background text-foreground sm:max-w-lg">
                    <DialogHeader>
                        <p className="label-spec text-ember">Test Drive</p>
                        <DialogTitle className="font-display text-3xl leading-none font-extrabold uppercase">
                            {car.brand.name} {car.name}
                        </DialogTitle>
                        <DialogDescription>
                            Pilih showroom dan waktu. Sales kami akan
                            mengonfirmasi jadwal lewat email.
                        </DialogDescription>
                    </DialogHeader>

                    <Form
                        {...cars.testDrive.store.form(car.slug)}
                        className="grid gap-5"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="td-showroom">
                                        Showroom
                                    </Label>
                                    <select
                                        id="td-showroom"
                                        name="showroom_id"
                                        defaultValue={
                                            config.default_showroom_id ??
                                            config.showrooms[0]?.id
                                        }
                                        className={fieldClass}
                                        aria-invalid={
                                            errors.showroom_id
                                                ? true
                                                : undefined
                                        }
                                    >
                                        {config.showrooms.map((showroom) => (
                                            <option
                                                key={showroom.id}
                                                value={showroom.id}
                                                className="bg-background"
                                            >
                                                {showroom.name} -{' '}
                                                {showroom.city}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={errors.showroom_id} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="td-date">Tanggal</Label>
                                    <input
                                        id="td-date"
                                        name="date"
                                        type="date"
                                        required
                                        min={addDaysIso(1)}
                                        max={addDaysIso(config.max_days_ahead)}
                                        defaultValue={addDaysIso(1)}
                                        className={fieldClass}
                                        aria-invalid={
                                            errors.date ? true : undefined
                                        }
                                    />
                                    <InputError message={errors.date} />
                                </div>

                                <fieldset className="grid gap-2">
                                    <legend className="mb-2 text-sm font-medium">
                                        Jam
                                    </legend>
                                    <input
                                        type="hidden"
                                        name="time"
                                        value={slot}
                                    />
                                    <div className="grid grid-cols-4 gap-2">
                                        {config.slots.map((s) => (
                                            <button
                                                key={s}
                                                type="button"
                                                aria-pressed={slot === s}
                                                onClick={() => setSlot(s)}
                                                className={cn(
                                                    'h-11 rounded-xl border font-mono text-sm transition-colors',
                                                    slot === s
                                                        ? 'border-ember bg-ember/15 text-foreground'
                                                        : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                                                )}
                                            >
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                    <InputError message={errors.time} />
                                </fieldset>

                                <div className="grid gap-2">
                                    <Label htmlFor="td-notes">
                                        Catatan (opsional)
                                    </Label>
                                    <textarea
                                        id="td-notes"
                                        name="notes"
                                        maxLength={500}
                                        rows={3}
                                        placeholder="Mis. ingin mencoba di jalan tol."
                                        className={cn(
                                            fieldClass,
                                            'h-auto py-2',
                                        )}
                                        aria-invalid={
                                            errors.notes ? true : undefined
                                        }
                                    />
                                    <InputError message={errors.notes} />
                                </div>

                                <Button
                                    type="submit"
                                    size="lg"
                                    disabled={processing}
                                    className="rounded-full font-semibold"
                                >
                                    {processing && <Spinner />}
                                    Kirim permintaan
                                </Button>
                            </>
                        )}
                    </Form>
                </DialogContent>
            </Dialog>
        </>
    );
}
