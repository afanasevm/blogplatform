import { Link } from 'react-router-dom';
import { Post } from '../types';
import { formatDate, getInitials } from '../utils/formatDate';

interface PostCardProps {
    post: Post;
    currentUserId: number | null;
    onDelete: (id: number) => void;
    forceOwnerStyle?: boolean;
}

export function PostCard({
    post,
    currentUserId,
    onDelete,
    forceOwnerStyle = false,
}: PostCardProps) {
    const isOwner = currentUserId !== null && currentUserId === post.author;
    const excerpt =
        post.content.length > 115 ? `${post.content.slice(0, 115).trim()}...` : post.content;

    return (
        <article className={`post-card ${isOwner || forceOwnerStyle ? 'post-card--owner' : ''}`}>
            <div className="post-card__top">
                <span className="pill pill--forest">{post.topic}</span>
                <div className="post-card__top-meta">
                    {isOwner && (
                        <Link
                            to={`/posts/${post.id}#comments`}
                            className="post-card__comments-meta"
                        >
                            Комм.: {post.comments_count}
                        </Link>
                    )}
                    <span className="post-card__date">{formatDate(post.created_at)}</span>
                </div>
            </div>

            <h2 className="post-card__title">
                <Link to={`/posts/${post.id}`} className="post-card__title-link">
                    {post.title}
                </Link>
            </h2>

            <p className="post-card__excerpt">{excerpt}</p>

            <div className="post-card__footer">
                <div className="post-card__author">
                    <span
                        className={`avatar avatar--sm ${isOwner ? 'avatar--accent' : 'avatar--forest'}`}
                    >
                        {getInitials(post.author_username)}
                    </span>
                    <span className="post-card__author-name">{post.author_username}</span>
                </div>

                {isOwner ? (
                    <div className="post-card__controls">
                        <Link to={`/posts/${post.id}/edit`} className="btn btn--secondary btn--sm">
                            Изменить
                        </Link>
                        <button
                            type="button"
                            className="btn btn--danger btn--sm"
                            onClick={() => onDelete(post.id)}
                        >
                            Удалить
                        </button>
                    </div>
                ) : (
                    <Link to={`/posts/${post.id}#comments`} className="link-btn">
                        Комментарии: {post.comments_count} →
                    </Link>
                )}
            </div>
        </article>
    );
}
