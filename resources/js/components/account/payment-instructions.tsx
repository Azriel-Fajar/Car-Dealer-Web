import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useClipboard } from '@/hooks/use-clipboard';
import { formatDateTime, formatRupiah } from '@/lib/format';
import type { BankAccount } from '@/types/order';

export default function PaymentInstructions({
    bookingFee,
    dueAt,
    banks,
}: {
    bookingFee: number;
    dueAt: string | null;
    banks: BankAccount[];
}) {
    const [, copy] = useClipboard();

    const copyNumber = async (number: string) => {
        if (await copy(number)) {
            toast.success('Nomor rekening disalin.');
        } else {
            toast.error('Gagal menyalin. Salin manual nomor rekeningnya.');
        }
    };

    return (
        <section aria-labelledby="payment-instructions" className="grid gap-6">
            <div>
                <h2
                    id="payment-instructions"
                    className="label-spec text-muted-foreground"
                >
                    Transfer Booking Fee
                </h2>
                <p className="mt-2 font-display text-4xl font-extrabold md:text-5xl">
                    {formatRupiah(bookingFee)}
                </p>
                {dueAt && (
                    <p className="mt-2 text-sm text-muted-foreground">
                        Bayar sebelum{' '}
                        <time dateTime={dueAt} className="text-foreground">
                            {formatDateTime(dueAt)}
                        </time>
                    </p>
                )}
            </div>
            <ul className="grid gap-3 sm:grid-cols-3">
                {banks.map((bank) => (
                    <li
                        key={bank.bank}
                        className="flex flex-col gap-2 rounded-lg border border-border p-4"
                    >
                        <p className="label-spec text-ember">{bank.bank}</p>
                        <p className="font-mono text-lg break-all">
                            {bank.account_number}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            a.n. {bank.account_name}
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="mt-auto self-start"
                            onClick={() => copyNumber(bank.account_number)}
                            aria-label={`Salin nomor rekening ${bank.bank}`}
                        >
                            <Copy className="size-3.5" />
                            Salin
                        </Button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
