import { Form } from '@inertiajs/react';
import { useState } from 'react';
import PaymentController from '@/actions/App/Http/Controllers/Account/PaymentController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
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
import type { BankAccount } from '@/types/order';

const MAX_BYTES = 2 * 1024 * 1024;

export default function PaymentProofForm({
    orderCode,
    banks,
    minDate,
}: {
    orderCode: string;
    banks: BankAccount[];
    minDate: string;
}) {
    const [fileError, setFileError] = useState<string | null>(null);
    const today = new Date().toLocaleDateString('en-CA');

    return (
        <Form
            {...PaymentController.store.form(orderCode)}
            options={{ preserveScroll: true }}
            resetOnSuccess
            className="grid gap-5"
        >
            {({ processing, errors }) => (
                <>
                    <div className="grid gap-5 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="bank_destination">
                                Bank tujuan
                            </Label>
                            <Select name="bank_destination" required>
                                <SelectTrigger
                                    id="bank_destination"
                                    className="w-full"
                                    aria-invalid={
                                        errors.bank_destination
                                            ? true
                                            : undefined
                                    }
                                >
                                    <SelectValue placeholder="Pilih bank tujuan" />
                                </SelectTrigger>
                                <SelectContent>
                                    {banks.map((bank) => (
                                        <SelectItem
                                            key={bank.bank}
                                            value={bank.bank}
                                        >
                                            {bank.bank}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.bank_destination} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="transfer_date">
                                Tanggal transfer
                            </Label>
                            <Input
                                id="transfer_date"
                                name="transfer_date"
                                type="date"
                                min={minDate}
                                max={today}
                                defaultValue={today}
                                required
                            />
                            <InputError message={errors.transfer_date} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="sender_name">Nama pengirim</Label>
                            <Input
                                id="sender_name"
                                name="sender_name"
                                minLength={2}
                                maxLength={100}
                                required
                            />
                            <InputError message={errors.sender_name} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="sender_bank">Bank pengirim</Label>
                            <Input
                                id="sender_bank"
                                name="sender_bank"
                                minLength={2}
                                maxLength={50}
                                required
                            />
                            <InputError message={errors.sender_bank} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="proof">Bukti transfer</Label>
                        <Input
                            id="proof"
                            name="proof"
                            type="file"
                            accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                            required
                            onChange={(event) => {
                                const file = event.currentTarget.files?.[0];
                                const tooBig = !!file && file.size > MAX_BYTES;
                                setFileError(
                                    tooBig
                                        ? 'Ukuran berkas maksimal 2 MB.'
                                        : null,
                                );

                                if (tooBig) {
                                    event.currentTarget.value = '';
                                }
                            }}
                        />
                        <p className="text-xs text-muted-foreground">
                            JPG, PNG, atau PDF. Maksimal 2 MB.
                        </p>
                        <InputError message={fileError ?? errors.proof} />
                    </div>

                    <Button
                        type="submit"
                        disabled={processing}
                        className="self-start"
                    >
                        {processing && <Spinner />}
                        Kirim Bukti Transfer
                    </Button>
                </>
            )}
        </Form>
    );
}
