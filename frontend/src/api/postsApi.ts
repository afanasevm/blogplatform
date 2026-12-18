import { PaginatedResponse, Post, PostPayload } from '../types';
import { apiRequest, jsonRequestInit } from './client';

export interface GetPostsParams {
    page?: number;
    pageSize?: number;
    topic?: string;
    author?: string | number;
    search?: string;
    exclude?: number;
}

export function getPosts(params: GetPostsParams = {}): Promise<PaginatedResponse<Post>> {
    const searchParams = new URLSearchParams();
    if (params.page) {
        searchParams.set('page', String(params.page));
    }
    if (params.pageSize) {
        searchParams.set('page_size', String(params.pageSize));
    }
    if (params.topic && params.topic !== 'ALL') {
        searchParams.set('topic', params.topic);
    }
    if (params.author !== undefined && params.author !== '') {
        searchParams.set('author', String(params.author));
    }
    if (params.search && params.search.trim()) {
        searchParams.set('search', params.search.trim());
    }
    if (params.exclude !== undefined) {
        searchParams.set('exclude', String(params.exclude));
    }
    const query = searchParams.toString();
    return apiRequest<PaginatedResponse<Post>>(
        `/posts/${query ? `?${query}` : ''}`,
        'Ошибка загрузки статей'
    );
}

export function getPostById(id: number): Promise<Post> {
    return apiRequest<Post>(`/posts/${id}/`, 'Ошибка загрузки статьи');
}

export function createPost(payload: PostPayload): Promise<Post> {
    return apiRequest<Post>('/posts/', 'Ошибка создания статьи', jsonRequestInit('POST', payload));
}

export function updatePost(id: number, payload: PostPayload): Promise<Post> {
    return apiRequest<Post>(
        `/posts/${id}/`,
        'Ошибка обновления статьи',
        jsonRequestInit('PUT', payload)
    );
}

export function deletePost(id: number): Promise<void> {
    return apiRequest<void>(`/posts/${id}/`, 'Ошибка удаления статьи', {
        method: 'DELETE',
    });
}
