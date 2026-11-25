import { usePage } from '@inertiajs/react';
import type { User } from '@/types';

/** The signed-in user, or null for guests. */
export function useAuthUser(): User | null {
    return usePage().props.auth.user;
}
