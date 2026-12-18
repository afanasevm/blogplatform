function getDefaultApiBaseUrl(): string {
    if (import.meta.env.VITE_API_URL) {
        return import.meta.env.VITE_API_URL.replace(/\/$/, '');
    }
    if (import.meta.env.DEV) {
        const host =
            typeof window !== 'undefined' ? window.location.hostname || 'localhost' : 'localhost';
        return `http://${host}:8000/api`;
    }
    return '/api';
}

export const API_BASE_URL = getDefaultApiBaseUrl();

export function getCookie(name: string): string | null {
    if (typeof document === 'undefined' || !document.cookie) {
        return null;
    }
    const prefix = `${name}=`;
    for (const part of document.cookie.split(';')) {
        const trimmed = part.trim();
        if (trimmed.startsWith(prefix)) {
            return decodeURIComponent(trimmed.slice(prefix.length));
        }
    }
    return null;
}

async function ensureCsrfToken(): Promise<string | null> {
    const existing = getCookie('csrftoken');
    if (existing) {
        return existing;
    }
    try {
        const response = await fetch(`${API_BASE_URL}/auth/csrf/`, {
            credentials: 'include',
        });
        const fromCookie = getCookie('csrftoken');
        if (fromCookie) {
            return fromCookie;
        }
        if (response.ok) {
            const data = (await response.json()) as { csrfToken?: string };
            return data.csrfToken ?? null;
        }
    } catch {
        // Let the main request report the connectivity error
    }
    return null;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
    if (!payload || typeof payload !== 'object') {
        return fallback;
    }
    const record = payload as Record<string, unknown>;
    if (typeof record.detail === 'string' && record.detail.trim()) {
        return record.detail;
    }
    const messages: string[] = [];
    for (const val of Object.values(record)) {
        if (Array.isArray(val)) {
            for (const item of val) {
                if (typeof item === 'string' && item.trim()) {
                    messages.push(item);
                }
            }
        } else if (typeof val === 'string' && val.trim()) {
            messages.push(val);
        }
    }
    return messages.length > 0 ? messages.join(' ') : fallback;
}

export async function apiRequest<T>(
    path: string,
    errorPrefix: string,
    init?: RequestInit
): Promise<T> {
    const method = (init?.method ?? 'GET').toUpperCase();
    const isMutating = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';

    const headers = new Headers(init?.headers);
    if (isMutating) {
        const csrfToken = await ensureCsrfToken();
        if (csrfToken && !headers.has('X-CSRFToken')) {
            headers.set('X-CSRFToken', csrfToken);
        }
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers,
        credentials: 'include',
    });

    if (!response.ok) {
        let errorMessage = `${errorPrefix}: ${response.status}`;
        try {
            const data: unknown = await response.json();
            errorMessage = extractErrorMessage(data, errorMessage);
        } catch {
            // Keep HTTP status fallback when response is not JSON
        }
        throw new Error(errorMessage);
    }

    if (response.status === 204 || method === 'DELETE') {
        return undefined as T;
    }
    return (await response.json()) as T;
}

export function jsonRequestInit(method: 'POST' | 'PUT' | 'PATCH', body: unknown): RequestInit {
    return {
        method,
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
    };
}
