import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CommentCard } from '../components/CommentCard';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
    clearPostComments,
    createCommentThunk,
    deleteCommentThunk,
    fetchCommentsByPost,
    updateCommentThunk,
} from '../store/slices/commentsSlice';
import { clearCurrentPost, deletePostThunk, fetchPostById } from '../store/slices/postsSlice';
import { Comment } from '../types';
import {
    formatDate,
    formatDateTime,
    formatShortDateTime,
    getInitials,
    pluralize,
} from '../utils/formatDate';

export function PostDetailPage() {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const postId = Number(id);
    const isValidId = Boolean(id) && !Number.isNaN(postId) && postId > 0;

    const currentUser = useAppSelector((state) => state.auth.currentUser);
    const {
        items: posts,
        currentPost,
        detailLoading,
        detailError,
    } = useAppSelector((state) => state.posts);
    const {
        postComments,
        postCommentsLoading,
        submitting: commentSubmitting,
        error: commentsError,
    } = useAppSelector((state) => state.comments);
    const users = useAppSelector((state) => state.users.items);

    const [commentText, setCommentText] = useState('');
    const [commentValidationError, setCommentValidationError] = useState('');

    useEffect(() => {
        if (!isValidId) {
            return;
        }
        dispatch(fetchPostById(postId));
        dispatch(fetchCommentsByPost(postId));

        return () => {
            dispatch(clearCurrentPost());
            dispatch(clearPostComments());
        };
    }, [dispatch, isValidId, postId]);

    useEffect(() => {
        if (location.hash === '#comments' && !detailLoading && !postCommentsLoading) {
            const target = document.getElementById('comments');
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        }
    }, [location.hash, detailLoading, postCommentsLoading]);

    const post = useMemo(() => {
        if (currentPost && currentPost.id === postId) {
            return currentPost;
        }
        return posts.find((item) => item.id === postId) ?? null;
    }, [currentPost, posts, postId]);

    const authorUser = useMemo(() => {
        if (!post) {
            return null;
        }
        return users.find((user) => user.username === post.author) ?? null;
    }, [users, post]);

    const isPostOwner = Boolean(currentUser && post && currentUser.username === post.author);

    const handleDeletePost = async () => {
        if (!post) {
            return;
        }
        const confirmed = window.confirm(
            'Удалить эту статью и все её комментарии? Действие нельзя отменить.'
        );
        if (!confirmed) {
            return;
        }
        const result = await dispatch(deletePostThunk(post.id));
        if (deletePostThunk.fulfilled.match(result)) {
            navigate('/');
        }
    };

    const handleCreateComment = async (e: FormEvent) => {
        e.preventDefault();
        if (!currentUser || !isValidId) {
            return;
        }
        const trimmed = commentText.trim();
        if (!trimmed) {
            setCommentValidationError('Введите текст комментария.');
            return;
        }
        setCommentValidationError('');
        const now = new Date().toISOString();
        const result = await dispatch(
            createCommentThunk({
                post: postId,
                author: currentUser.username,
                text: trimmed,
                created_at: now,
                updated_at: now,
            })
        );
        if (createCommentThunk.fulfilled.match(result)) {
            setCommentText('');
        }
    };

    const handleUpdateComment = async (comment: Comment, text: string): Promise<boolean> => {
        const result = await dispatch(
            updateCommentThunk({
                id: comment.id,
                payload: {
                    ...comment,
                    text,
                    updated_at: new Date().toISOString(),
                },
            })
        );
        return updateCommentThunk.fulfilled.match(result);
    };

    const handleDeleteComment = async (commentId: number) => {
        if (!isValidId) {
            return;
        }
        const confirmed = window.confirm('Удалить этот комментарий?');
        if (!confirmed) {
            return;
        }
        await dispatch(deleteCommentThunk({ id: commentId, postId }));
    };

    if (!isValidId) {
        return (
            <main className="container page-content">
                <Link to="/" className="back-link">
                    ← Вернуться в ленту журнала
                </Link>
                <div className="state-box">
                    <p>Некорректный идентификатор статьи.</p>
                    <Link to="/" className="btn btn--primary">
                        Перейти на главную
                    </Link>
                </div>
            </main>
        );
    }

    if (detailLoading && !post) {
        return (
            <main className="container page-content">
                <Link to="/" className="back-link">
                    ← Вернуться в ленту журнала
                </Link>
                <div className="state-box">Загружаем статью и комментарии...</div>
            </main>
        );
    }

    if (!post) {
        return (
            <main className="container page-content">
                <Link to="/" className="back-link">
                    ← Вернуться в ленту журнала
                </Link>
                <div className="state-box">
                    <p>{detailError ?? 'Статья не найдена или была удалена.'}</p>
                    <Link to="/" className="btn btn--primary">
                        Вернуться к списку статей
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="container page-content">
            <Link to="/" className="back-link">
                ← Вернуться в ленту журнала
            </Link>

            <div className="detail-layout">
                <div className="detail-main">
                    <article className="article-sheet">
                        <div className="article-sheet__meta">
                            <span className="pill pill--forest">{post.topic}</span>
                            <span className="article-sheet__dates">
                                Опубликовано {formatDateTime(post.created_at)}
                                {post.updated_at !== post.created_at &&
                                    ` • Обновлено ${formatDateTime(post.updated_at)}`}
                            </span>
                        </div>

                        <h1 className="article-sheet__title">{post.title}</h1>

                        <div className="article-sheet__divider" />

                        <div className="article-sheet__content">
                            {post.content
                                .split('\n')
                                .map((paragraph, index) =>
                                    paragraph.trim() ? <p key={index}>{paragraph}</p> : null
                                )}
                        </div>
                    </article>

                    <section id="comments" className="comments-section">
                        <h2 className="comments-section__title">
                            Обсуждение статьи ({postComments.length})
                        </h2>

                        {commentsError && <div className="alert alert--error">{commentsError}</div>}

                        {currentUser ? (
                            <form className="comment-form-card" onSubmit={handleCreateComment}>
                                {commentValidationError && (
                                    <div className="alert alert--error alert--compact">
                                        {commentValidationError}
                                    </div>
                                )}
                                <textarea
                                    className="textarea"
                                    rows={3}
                                    placeholder="Поделитесь мнением или вопросом по статье..."
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                />
                                <div className="comment-form-card__footer">
                                    <span className="comment-form-card__author">
                                        Комментарий от имени {currentUser.username}
                                    </span>
                                    <button
                                        type="submit"
                                        className="btn btn--primary"
                                        disabled={commentSubmitting}
                                    >
                                        {commentSubmitting
                                            ? 'Отправка...'
                                            : 'Отправить комментарий'}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="comment-guest-card">
                                <span>
                                    Войдите в аккаунт, чтобы оставлять и редактировать комментарии.
                                </span>
                                <div className="comment-guest-card__actions">
                                    <Link to="/login" className="btn btn--primary btn--sm">
                                        Войти
                                    </Link>
                                    <Link to="/register" className="btn btn--secondary btn--sm">
                                        Регистрация
                                    </Link>
                                </div>
                            </div>
                        )}

                        {postCommentsLoading && postComments.length === 0 ? (
                            <div className="state-box">Загружаем комментарии...</div>
                        ) : postComments.length === 0 ? (
                            <div className="state-box state-box--compact">
                                Комментариев пока нет. Будьте первым, кто начнет обсуждение!
                            </div>
                        ) : (
                            <div className="comments-list">
                                {postComments.map((comment) => (
                                    <CommentCard
                                        key={comment.id}
                                        comment={comment}
                                        isOwner={Boolean(
                                            currentUser && currentUser.username === comment.author
                                        )}
                                        isSubmitting={commentSubmitting}
                                        onUpdate={handleUpdateComment}
                                        onDelete={handleDeleteComment}
                                    />
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                <aside className="detail-aside">
                    <section className="side-card side-card--aside">
                        <div className="aside-eyebrow">АВТОР ПУБЛИКАЦИИ</div>
                        <div className="aside-author">
                            <span className="avatar avatar--lg avatar--forest">
                                {getInitials(post.author)}
                            </span>
                            <div>
                                <div className="aside-author__name">{post.author}</div>
                                <div className="aside-author__since">
                                    {authorUser
                                        ? `На платформе с ${formatDate(authorUser.date_joined)}`
                                        : 'Автор BlogPlatform'}
                                </div>
                            </div>
                        </div>

                        {isPostOwner && (
                            <>
                                <div className="aside-divider" />
                                <div className="aside-manage-label">
                                    Управление статьей (доступно автору)
                                </div>
                                <div className="aside-manage-actions">
                                    <Link to={`/posts/${post.id}/edit`} className="btn btn--forest">
                                        Редактировать
                                    </Link>
                                    <button
                                        type="button"
                                        className="btn btn--danger"
                                        onClick={handleDeletePost}
                                    >
                                        Удалить
                                    </button>
                                </div>
                            </>
                        )}
                    </section>

                    <section className="side-card side-card--tint">
                        <h3 className="side-card__title side-card__title--forest">
                            Свойства сущности Post
                        </h3>
                        <dl className="entity-props">
                            <div className="entity-props__row">
                                <dt>id:</dt>
                                <dd>{post.id}</dd>
                            </div>
                            <div className="entity-props__row">
                                <dt>topic:</dt>
                                <dd>{post.topic}</dd>
                            </div>
                            <div className="entity-props__row">
                                <dt>created_at:</dt>
                                <dd>{formatShortDateTime(post.created_at)}</dd>
                            </div>
                            <div className="entity-props__row">
                                <dt>updated_at:</dt>
                                <dd>{formatShortDateTime(post.updated_at)}</dd>
                            </div>
                            <div className="entity-props__row">
                                <dt>comments:</dt>
                                <dd>
                                    {postComments.length}{' '}
                                    {pluralize(postComments.length, [
                                        'запись',
                                        'записи',
                                        'записей',
                                    ])}{' '}
                                    (FK → Post)
                                </dd>
                            </div>
                        </dl>
                    </section>
                </aside>
            </div>
        </main>
    );
}
