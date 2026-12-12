import { Comment, CommentPayload } from '../types';
import { apiRequest, jsonRequestInit } from './client';

export function getAllComments(): Promise<Comment[]> {
    return apiRequest<Comment[]>(
        '/comments?_sort=created_at&_order=desc',
        'Ошибка загрузки комментариев'
    );
}

export function getCommentsByPost(postId: number): Promise<Comment[]> {
    return apiRequest<Comment[]>(
        `/comments?post=${postId}&_sort=created_at&_order=asc`,
        'Ошибка загрузки комментариев к статье'
    );
}

export function createComment(payload: CommentPayload): Promise<Comment> {
    return apiRequest<Comment>(
        '/comments',
        'Ошибка добавления комментария',
        jsonRequestInit('POST', payload)
    );
}

export function updateComment(id: number, payload: Comment): Promise<Comment> {
    return apiRequest<Comment>(
        `/comments/${id}`,
        'Ошибка обновления комментария',
        jsonRequestInit('PUT', payload)
    );
}

export function deleteComment(id: number): Promise<void> {
    return apiRequest<void>(`/comments/${id}`, 'Ошибка удаления комментария', {
        method: 'DELETE',
    });
}
