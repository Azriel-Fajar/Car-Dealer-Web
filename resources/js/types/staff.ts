import type { OrderSummary, StatusTone } from './order';

export type Option = { value: string; label: string };

export type DashboardCounts = {
    pending_payments: number;
    new_inquiries: number;
    requested_test_drives: number;
};

export type TestDriveStatusValue =
    | 'requested'
    | 'confirmed'
    | 'completed'
    | 'cancelled';

export type TestDriveRow = {
    id: number;
    car: { name: string; slug: string };
    showroom: { name: string; city: string } | null;
    scheduled_at: string;
    date: string;
    time: string;
    status: { value: TestDriveStatusValue; label: string; tone: StatusTone };
    notes: string | null;
    customer: { name: string; email: string; phone: string | null };
    sales: string | null;
    is_past: boolean;
};

export type StaffOrderRow = OrderSummary & {
    customer: string;
    payment_scheme?: string;
    sales?: string | null;
};

export type MonthlyRow = {
    month: string;
    label: string;
    orders: number;
    sold: number;
    sales_value: number;
    revenue: number;
};

export type TopModel = { car_name: string; sold: number; sales_value: number };

export type AiAdvisorLog = {
    id: number;
    user: string | null;
    question: string;
    reply_excerpt: string | null;
    recommended_car_ids: number[];
    tokens: number;
    status: {
        value: string;
        label: string;
        tone: 'warning' | 'info' | 'success' | 'neutral' | 'danger';
    };
    block_reason: string | null;
    created_at: string;
};

export type AiAdvisorDay = {
    date: string;
    label: string;
    requests: number;
    tokens: number;
    blocked: number;
};
