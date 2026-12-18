import { Comment, CommentPayload, PaginatedResponse } from '../types';
import { apiRequest, jsonRequestInit } from './client';

export interface GetCommentsParams {
    post?: number;
    author?: string | number;
    page?: number;
    pageSize?: number;
    ordering?: string;
}

export function getComments(params: GetCommentsParams = {}): Promise<PaginatedResponse<Comment>> {
    const searchParams = new URLSearchParams();
    if (params.post !== undefined) {
        searchParams.set('post', String(params.post));
    }
    if (params.author !== undefined && params.author !== '') {
        searchParams.set('author', String(params.author));
    }
    if (params.page) {
        searchParams.set('page', String(params.page));
    }
    if (params.pageSize) {
        searchParams.set('page_size', String(params.pageSize));
    }
    if (params.ordering) {
        searchParams.set('ordering', params.ordering);
    }
    const query = searchParams.toString();
    return apiRequest<PaginatedResponse<Comment>>(
        `/comments/${query ? `?${query}` : ''}`,
        'Ошибка загрузки комментариев'
    );
}

export function createComment(payload: CommentPayload): Promise<Comment> {
    return apiRequest<Comment>(
        '/comments/',
        'Ошибка добавления комментария',
        jsonRequestInit('POST', payload)
    );
}

export function updateComment(id: number, payload: CommentPayload): Promise<Comment> {
    return apiRequest<Comment>(
        `/comments/${id}/`,
        'Ошибка обновления комментария',
        jsonRequestInit('PUT', payload)
    );
}

export function deleteComment(id: number): Promise<void> {
    return apiRequest<void>(`/comments/${id}/`, 'Ошибка удаления комментария', {
        method: 'DELETE',
    });
}
