import { User } from '../types';
import { apiRequest } from './client';

export function getUsers(): Promise<User[]> {
    return apiRequest<User[]>('/users', 'Ошибка загрузки пользователей');
}

export async function getUserByUsername(username: string): Promise<User | null> {
    const users = await apiRequest<User[]>(
        `/users?username=${encodeURIComponent(username)}`,
        'Ошибка загрузки профиля пользователя'
    );
    return users[0] ?? null;
}
