import { CURRENT_USER, Post } from '../types';
import { formatDate, getInitials } from '../utils/formatDate';

interface PostCardProps {
    post: Post;
    onRead: (post: Post) => void;
    onEdit: (post: Post) => void;
    onDelete: (id: number) => void;
}

export function PostCard({ post, onRead, onEdit, onDelete }: PostCardProps) {
    const isOwner = post.author === CURRENT_USER.username;
    const excerpt =
        post.content.length > 115 ? `${post.content.slice(0, 115).trim()}...` : post.content;

    return (
        <article className={`post-card ${isOwner ? 'post-card--owner' : ''}`}>
            <div className="post-card__top">
                <span className="pill pill--forest">{post.topic}</span>
                <span className="post-card__date">{formatDate(post.created_at)}</span>
            </div>

            <h2 className="post-card__title" onClick={() => onRead(post)}>
                {post.title}
            </h2>

            <p className="post-card__excerpt">{excerpt}</p>

            <div className="post-card__footer">
                <div className="post-card__author">
                    <span className={`avatar avatar--sm ${isOwner ? 'avatar--accent' : 'avatar--forest'}`}>
                        {getInitials(post.author)}
                    </span>
                    <span className="post-card__author-name">{post.author}</span>
                </div>

                {isOwner ? (
                    <div className="post-card__controls">
                        <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={() => onEdit(post)}
                        >
                            Изменить
                        </button>
                        <button
                            type="button"
                            className="btn btn--danger btn--sm"
                            onClick={() => onDelete(post.id)}
                        >
                            Удалить
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        className="link-btn"
                        onClick={() => onRead(post)}
                    >
                        Комментарии: {post.comments_count} →
                    </button>
                )}
            </div>
        </article>
    );
}
