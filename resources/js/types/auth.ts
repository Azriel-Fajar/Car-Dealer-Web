export type Role = 'admin' | 'sales' | 'customer';

export type User = {
    id: number;
    name: string;
    email: string;
    role: Role;
    phone: string | null;
    is_active: boolean;
    avatar?: string;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User | null;
    wishlist: number[];
};
