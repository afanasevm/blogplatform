export interface User {
    id: number;
    username: string;
    email?: string;
    date_joined: string;
}

export interface Post {
    id: number;
    title: string;
    topic: string;
    content: string;
    author: number;
    author_username: string;
    comments_count: number;
    created_at: string;
    updated_at: string;
}

export interface PostPayload {
    title: string;
    topic: string;
    content: string;
}

export interface Comment {
    id: number;
    text: string;
    post: number;
    post_title?: string;
    author: number;
    author_username: string;
    created_at: string;
    updated_at: string;
}

export interface CommentPayload {
    post: number;
    text: string;
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface LoginPayload {
    username: string;
    password: string;
}

export interface RegisterPayload {
    username: string;
    email: string;
    password: string;
    password_confirm: string;
}

export const TOPICS = ['#Backend', '#React', '#Django', '#DevOps', '#TypeScript'] as const;
