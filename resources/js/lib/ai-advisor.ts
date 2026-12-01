import { destroy, store } from '@/routes/ai-advisor';
import type { CarCard } from '@/types/catalog';

export const ADVISOR_MAX_CHARS = 500;

export type AdvisorMessage = {
    id: string;
    role: 'user' | 'assistant' | 'error';
    text: string;
    cars: CarCard[];
};

export type AdvisorResponse =
    | { ok: true; reply: string; cars: CarCard[] }
    | {
          ok: false;
          message: string;
          retryAfter: number | null;
          turnstile: boolean;
      };

const GENERIC_ERROR = 'Advisor sedang sibuk, coba lagi sebentar lagi.';

/** Laravel's XSRF-TOKEN cookie, echoed back as a header (CSRF protection). */
export function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

function headers(): HeadersInit {
    return {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-XSRF-TOKEN': xsrfToken(),
    };
}

export function errorFromResponse(
    status: number,
    body: unknown,
): Extract<AdvisorResponse, { ok: false }> {
    const data = (body ?? {}) as {
        message?: unknown;
        retry_after?: unknown;
        turnstile?: unknown;
        errors?: Record<string, unknown>;
    };
    const firstError = data.errors
        ? Object.values(data.errors)
              .flat()
              .find((e) => typeof e === 'string')
        : undefined;

    let message =
        typeof firstError === 'string'
            ? firstError
            : typeof data.message === 'string'
              ? data.message
              : GENERIC_ERROR;

    if (status === 419) {
        message = 'Sesi kedaluwarsa. Muat ulang halaman lalu coba lagi.';
    }

    return {
        ok: false,
        message,
        retryAfter:
            typeof data.retry_after === 'number' ? data.retry_after : null,
        turnstile: data.turnstile === true,
    };
}

export async function sendAdvisorMessage(payload: {
    message: string;
    website: string;
    turnstile_token: string | null;
}): Promise<AdvisorResponse> {
    try {
        const response = await fetch(store().url, {
            method: 'POST',
            credentials: 'same-origin',
            headers: headers(),
            body: JSON.stringify(payload),
        });
        const body: unknown = await response.json().catch(() => null);

        if (!response.ok) {
            return errorFromResponse(response.status, body);
        }

        const data = body as { reply?: unknown; cars?: unknown };

        return {
            ok: true,
            reply: typeof data.reply === 'string' ? data.reply : '',
            cars: Array.isArray(data.cars) ? (data.cars as CarCard[]) : [],
        };
    } catch {
        return {
            ok: false,
            message: GENERIC_ERROR,
            retryAfter: null,
            turnstile: false,
        };
    }
}

export async function resetAdvisor(): Promise<void> {
    await fetch(destroy().url, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: headers(),
    }).catch(() => undefined);
}
