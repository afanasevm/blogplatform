import { Post, PostPayload } from '../types';
import { apiRequest, jsonRequestInit } from './client';

export function getPosts(): Promise<Post[]> {
    return apiRequest<Post[]>('/posts?_sort=created_at&_order=desc', 'Ошибка загрузки статей');
}

export function getPostById(id: number): Promise<Post> {
    return apiRequest<Post>(`/posts/${id}`, 'Ошибка загрузки статьи');
}

export function createPost(payload: PostPayload): Promise<Post> {
    return apiRequest<Post>('/posts', 'Ошибка создания статьи', jsonRequestInit('POST', payload));
}

export function updatePost(id: number, payload: Post): Promise<Post> {
    return apiRequest<Post>(
        `/posts/${id}`,
        'Ошибка обновления статьи',
        jsonRequestInit('PUT', payload)
    );
}

export function patchPostCommentsCount(id: number, commentsCount: number): Promise<Post> {
    return apiRequest<Post>(
        `/posts/${id}`,
        'Ошибка обновления счетчика комментариев',
        jsonRequestInit('PATCH', { comments_count: commentsCount })
    );
}

export function deletePost(id: number): Promise<void> {
    return apiRequest<void>(`/posts/${id}`, 'Ошибка удаления статьи', {
        method: 'DELETE',
    });
}
