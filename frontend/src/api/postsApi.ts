import { Post, PostPayload } from '../types';

const API_URL = 'http://localhost:3001/posts';

export async function getPosts(): Promise<Post[]> {
    const response = await fetch(`${API_URL}?_sort=created_at&_order=desc`);
    if (!response.ok) {
        throw new Error(`Ошибка загрузки статей: ${response.status}`);
    }
    return response.json();
}

export async function createPost(payload: PostPayload): Promise<Post> {
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });
    if (!response.ok) {
        throw new Error(`Ошибка создания статьи: ${response.status}`);
    }
    return response.json();
}

export async function updatePost(id: number, payload: Post): Promise<Post> {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });
    if (!response.ok) {
        throw new Error(`Ошибка обновления статьи: ${response.status}`);
    }
    return response.json();
}

export async function deletePost(id: number): Promise<void> {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
    });
    if (!response.ok) {
        throw new Error(`Ошибка удаления статьи: ${response.status}`);
    }
}
