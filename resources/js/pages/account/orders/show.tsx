import { Head } from '@inertiajs/react';

type Props = {
    order: {
        code: string;
        status: { value: string; label: string };
        car_name: string;
    };
};

/** Minimal order page; the full detail (payment, timeline) arrives in the next task. */
export default function OrderShow({ order }: Props) {
    return (
        <>
            <Head title={`Pesanan ${order.code}`} />
            <p className="label-spec text-muted-foreground">{order.code}</p>
            <h1 className="mt-3 font-display text-4xl leading-[0.9] font-extrabold tracking-tight uppercase md:text-6xl">
                {order.car_name}
            </h1>
            <p className="mt-4 text-lg">{order.status.label}</p>
        </>
    );
}
