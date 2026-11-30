import { Form } from '@inertiajs/react';
import { useState } from 'react';
import ContactController from '@/actions/App/Http/Controllers/Public/ContactController';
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
import type { Option } from '@/types/catalog';
import type { FlashToast } from '@/types/ui';

type Props = {
    services: Option[];
    prefill: {
        service: string | null;
        car: { slug: string; name: string } | null;
    };
};

export default function InquiryForm({ services, prefill }: Props) {
    // Remounting the form clears every field (including the Radix select) after a send.
    const [round, setRound] = useState(0);

    return (
        <Form
            key={round}
            {...ContactController.store.form()}
            options={{ preserveScroll: true }}
            onSuccess={(page) => {
                // A throttled send is also a successful visit (back + error toast):
                // keep what was typed and clear only after a real send.
                const flash = page.flash as { toast?: FlashToast } | undefined;

                if (flash?.toast?.type === 'success') {
                    setRound((n) => n + 1);
                }
            }}
            className="grid gap-5"
        >
            {({ processing, errors }) => (
                <>
                    {/* Honeypot: hidden from people and the tab order, bots fill it. */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden"
                    >
                        <label htmlFor="inquiry-website">Website</label>
                        <input
                            id="inquiry-website"
                            type="text"
                            name="website"
                            tabIndex={-1}
                            autoComplete="off"
                        />
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="inquiry-name">Nama</Label>
                            <Input
                                id="inquiry-name"
                                name="name"
                                maxLength={100}
                                autoComplete="name"
                                required
                                aria-invalid={errors.name ? true : undefined}
                            />
                            <InputError message={errors.name} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="inquiry-email">Email</Label>
                            <Input
                                id="inquiry-email"
                                type="email"
                                name="email"
                                maxLength={150}
                                autoComplete="email"
                                required
                                aria-invalid={errors.email ? true : undefined}
                            />
                            <InputError message={errors.email} />
                        </div>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="inquiry-phone">
                                Telepon (opsional)
                            </Label>
                            <Input
                                id="inquiry-phone"
                                type="tel"
                                name="phone"
                                maxLength={20}
                                autoComplete="tel"
                                aria-invalid={errors.phone ? true : undefined}
                            />
                            <InputError message={errors.phone} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="inquiry-service">Layanan</Label>
                            <Select
                                name="service"
                                defaultValue={prefill.service ?? undefined}
                                required
                            >
                                <SelectTrigger
                                    id="inquiry-service"
                                    className="w-full"
                                    aria-invalid={
                                        errors.service ? true : undefined
                                    }
                                >
                                    <SelectValue placeholder="Pilih layanan" />
                                </SelectTrigger>
                                <SelectContent>
                                    {services.map((service) => (
                                        <SelectItem
                                            key={service.value}
                                            value={service.value}
                                        >
                                            {service.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.service} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="inquiry-message">Pesan</Label>
                        <textarea
                            id="inquiry-message"
                            name="message"
                            rows={6}
                            minLength={10}
                            maxLength={2000}
                            required
                            defaultValue={
                                prefill.car
                                    ? `Saya tertarik dengan ${prefill.car.name}.`
                                    : ''
                            }
                            aria-invalid={errors.message ? true : undefined}
                            className="flex w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm"
                        />
                        <InputError message={errors.message} />
                    </div>

                    <div>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="bg-ember text-ember-foreground hover:bg-ember/90"
                        >
                            {processing && <Spinner />}
                            Kirim pesan
                        </Button>
                    </div>
                </>
            )}
        </Form>
    );
}
