import type { InertiaLinkProps } from '@inertiajs/react';
import { isStaff } from '@/lib/roles';
import { account, dashboard, home, login, register } from '@/routes';
import cars from '@/routes/cars';
import type { User } from '@/types';

// Literal paths until their routes exist (Compare: Task 5, Contact: Task 6).
export const publicNavItems: {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
}[] = [
    { title: 'Beranda', href: home() },
    { title: 'Mobil', href: cars.index() },
    { title: 'Bandingkan', href: '/compare' },
    { title: 'Kontak', href: '/contact' },
];

export type AuthNavItem = {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
    primary?: boolean;
};

export function authNavItems(user: User | null): AuthNavItem[] {
    if (!user) {
        return [
            { title: 'Masuk', href: login() },
            { title: 'Daftar', href: register(), primary: true },
        ];
    }

    return isStaff(user.role)
        ? [{ title: 'Dashboard', href: dashboard() }]
        : [{ title: 'Akun Saya', href: account() }];
}
