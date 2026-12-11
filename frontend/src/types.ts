export interface User {
    id: number;
    username: string;
    email: string;
    date_joined: string;
}

export interface Post {
    id: number;
    title: string;
    topic: string;
    content: string;
    author: string;
    created_at: string;
    updated_at: string;
    comments_count: number;
}

export interface PostPayload {
    title: string;
    topic: string;
    content: string;
    author: string;
    created_at: string;
    updated_at: string;
    comments_count: number;
}

export interface Comment {
    id: number;
    post: number;
    author: string;
    text: string;
    created_at: string;
    updated_at: string;
}

export interface CommentPayload {
    post: number;
    author: string;
    text: string;
    created_at: string;
    updated_at: string;
}

export const TOPICS = ['#Backend', '#React', '#Django', '#DevOps', '#TypeScript'] as const;

export const DEFAULT_USER: User = {
    id: 1,
    username: 'mikhail_dev',
    email: 'mikhail.dev@example.com',
    date_joined: '2026-09-14T10:00:00Z',
};
