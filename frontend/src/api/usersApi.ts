import { PaginatedResponse, User } from '../types';
import { apiRequest } from './client';

export function getUsers(): Promise<PaginatedResponse<User>> {
    return apiRequest<PaginatedResponse<User>>(
        '/users/?page_size=100',
        'Ошибка загрузки пользователей'
    );
}

export async function getUserByUsername(username: string): Promise<User | null> {
    const data = await apiRequest<PaginatedResponse<User>>(
        `/users/?username=${encodeURIComponent(username)}`,
        'Ошибка загрузки профиля пользователя'
    );
    return data.results[0] ?? null;
}
