export const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export async function apiRequest<T>(
    path: string,
    errorPrefix: string,
    init?: RequestInit
): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, init);
    if (!response.ok) {
        throw new Error(`${errorPrefix}: ${response.status}`);
    }
    if (response.status === 204 || init?.method === 'DELETE') {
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
