import { LoginPayload, RegisterPayload, User } from '../types';
import { API_BASE_URL, apiRequest, jsonRequestInit } from './client';

export async function fetchCurrentUser(): Promise<User | null> {
    const response = await fetch(`${API_BASE_URL}/auth/me/`, {
        credentials: 'include',
    });
    if (response.status === 401 || response.status === 403) {
        return null;
    }
    if (!response.ok) {
        throw new Error(`Ошибка проверки сессии: ${response.status}`);
    }
    return (await response.json()) as User;
}

export function login(payload: LoginPayload): Promise<User> {
    return apiRequest<User>('/auth/login/', 'Ошибка входа', jsonRequestInit('POST', payload));
}

export function register(payload: RegisterPayload): Promise<User> {
    return apiRequest<User>(
        '/auth/register/',
        'Ошибка регистрации',
        jsonRequestInit('POST', payload)
    );
}

export function logout(): Promise<void> {
    return apiRequest<void>('/auth/logout/', 'Ошибка выхода', {
        method: 'POST',
    });
}
