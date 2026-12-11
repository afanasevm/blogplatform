import { CURRENT_USER, Post } from '../types';
import { formatDate, getInitials } from '../utils/formatDate';

interface FeaturedPostProps {
    post: Post;
    onRead: (post: Post) => void;
    onEdit: (post: Post) => void;
    onDelete: (id: number) => void;
}

export function FeaturedPost({ post, onRead, onEdit, onDelete }: FeaturedPostProps) {
    const isOwner = post.author === CURRENT_USER.username;
    const preview =
        post.content.length > 150 ? `${post.content.slice(0, 150).trim()}...` : post.content;

    return (
        <article className="hero-card">
            <div className="hero-card__body">
                <span className="pill pill--accent">ГЛАВНАЯ СТАТЬЯ • {post.topic}</span>
                <h1 className="hero-card__title">{post.title}</h1>
                <p className="hero-card__excerpt">{preview}</p>

                <div className="hero-card__meta">
                    <span className="avatar avatar--accent">{getInitials(post.author)}</span>
                    <span>
                        {post.author} • {formatDate(post.created_at)} • {post.comments_count}{' '}
                        комментариев
                    </span>
                </div>
            </div>

            <div className="hero-card__actions">
                <button type="button" className="btn btn--primary" onClick={() => onRead(post)}>
                    Читать статью →
                </button>
                {isOwner && (
                    <div className="hero-card__owner-actions">
                        <button
                            type="button"
                            className="btn btn--outline-light"
                            onClick={() => onEdit(post)}
                        >
                            Редактировать
                        </button>
                        <button
                            type="button"
                            className="btn btn--danger"
                            onClick={() => onDelete(post.id)}
                        >
                            Удалить статью
                        </button>
                    </div>
                )}
            </div>
        </article>
    );
}
