import { Link } from 'react-router-dom';
import { Post } from '../types';
import { formatDate, getInitials, pluralize } from '../utils/formatDate';

interface FeaturedPostProps {
    post: Post;
    commentsCount: number;
    currentUsername: string | null;
    onDelete: (id: number) => void;
}

export function FeaturedPost({
    post,
    commentsCount,
    currentUsername,
    onDelete,
}: FeaturedPostProps) {
    const isOwner = currentUsername === post.author;
    const preview =
        post.content.length > 150 ? `${post.content.slice(0, 150).trim()}...` : post.content;

    return (
        <article className="hero-card">
            <div className="hero-card__body">
                <span className="pill pill--accent">ГЛАВНАЯ СТАТЬЯ • {post.topic}</span>
                <h1 className="hero-card__title">
                    <Link to={`/posts/${post.id}`} className="hero-card__title-link">
                        {post.title}
                    </Link>
                </h1>
                <p className="hero-card__excerpt">{preview}</p>

                <div className="hero-card__meta">
                    <span className="avatar avatar--accent">{getInitials(post.author)}</span>
                    <span>
                        {post.author} • {formatDate(post.created_at)} • {commentsCount}{' '}
                        {pluralize(commentsCount, ['комментарий', 'комментария', 'комментариев'])}
                    </span>
                </div>
            </div>

            <div className="hero-card__actions">
                <Link to={`/posts/${post.id}`} className="btn btn--primary">
                    Читать статью →
                </Link>
                {isOwner && (
                    <div className="hero-card__owner-actions">
                        <Link to={`/posts/${post.id}/edit`} className="btn btn--outline-light">
                            Редактировать
                        </Link>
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
