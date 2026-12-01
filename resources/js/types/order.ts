export type StatusTone = 'warning' | 'info' | 'success' | 'neutral' | 'danger';

export type OrderStatusValue =
    | 'pending_payment'
    | 'waiting_verification'
    | 'booking_paid'
    | 'processing'
    | 'ready'
    | 'completed'
    | 'cancelled';

export type OrderSummary = {
    code: string;
    car_name: string;
    color_name: string | null;
    status: { value: OrderStatusValue; label: string; tone: StatusTone };
    subtotal: number;
    created_at: string;
};

export type TimelineEntry = {
    status: OrderStatusValue;
    label: string;
    note: string | null;
    at: string;
};

export type PaymentRecord = {
    id: number;
    amount: number;
    bank_destination: string;
    sender_name: string;
    sender_bank: string;
    transfer_date: string;
    status: 'submitted' | 'approved' | 'rejected';
    rejection_note: string | null;
    type: { value: 'booking_fee' | 'remaining'; label: string };
    proof_url: string | null;
    created_at: string;
};

export type BankAccount = {
    bank: string;
    account_number: string;
    account_name: string;
};

export type OrderDetail = OrderSummary & {
    booking_fee: number;
    payment_scheme: { value: 'cash' | 'credit'; label: string };
    dp_amount: number | null;
    tenor_months: number | null;
    monthly_installment: number | null;
    delivery_method: { value: 'pickup' | 'delivery'; label: string };
    showroom: { name: string; city: string } | null;
    delivery_address: string | null;
    notes: string | null;
    payment_due_at: string | null;
    options: { group: string; name: string; price: number }[];
    timeline: TimelineEntry[];
    payments: PaymentRecord[];
    rejection_note: string | null;
    can_upload: boolean;
    can_cancel: boolean;
};
