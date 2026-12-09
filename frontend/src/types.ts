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

export const TOPICS = ['#Backend', '#React', '#Django', '#DevOps', '#TypeScript'] as const;

export const CURRENT_USER = {
    username: 'mikhail_dev',
    email: 'mikhail.dev@example.com',
    initials: 'MA',
};
