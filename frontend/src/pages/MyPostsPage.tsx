import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PostCard } from '../components/PostCard';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchMyComments } from '../store/slices/commentsSlice';
import { deletePostThunk, fetchMyPosts } from '../store/slices/postsSlice';
import { formatDate, formatDateTime, getInitials } from '../utils/formatDate';

export function MyPostsPage() {
    const dispatch = useAppDispatch();
    const { currentUser, authChecked } = useAppSelector((state) => state.auth);
    const { myPosts, myPostsLoading, error: postsError } = useAppSelector((state) => state.posts);
    const { myComments } = useAppSelector((state) => state.comments);

    useEffect(() => {
        if (currentUser) {
            dispatch(fetchMyPosts(currentUser.id));
            dispatch(fetchMyComments(currentUser.id));
        }
    }, [dispatch, currentUser]);

    const responsesCount = useMemo(() => {
        return myPosts.reduce((sum, post) => sum + post.comments_count, 0);
    }, [myPosts]);

    const handleDeletePost = async (id: number) => {
        const confirmed = window.confirm('Удалить эту статью? Действие нельзя отменить.');
        if (!confirmed) {
            return;
        }
        const result = await dispatch(deletePostThunk(id));
        if (deletePostThunk.fulfilled.match(result) && currentUser) {
            dispatch(fetchMyComments(currentUser.id));
        }
    };

    if (!authChecked) {
        return (
            <main className="container page-content">
                <div className="state-box">Загружаем данные профиля...</div>
            </main>
        );
    }

    if (!currentUser) {
        return (
            <main className="container page-content">
                <div className="state-box">
                    <h1 className="state-box__title">Личный кабинет автора</h1>
                    <p>
                        Войдите в свой аккаунт или зарегистрируйтесь, чтобы управлять своими
                        публикациями и видеть историю комментариев.
                    </p>
                    <div className="state-box__actions">
                        <Link to="/login" className="btn btn--primary">
                            Войти в аккаунт
                        </Link>
                        <Link to="/register" className="btn btn--secondary">
                            Регистрация
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="container page-content">
            <section className="author-banner">
                <div className="author-banner__main">
                    <span className="avatar avatar--xl avatar--accent">
                        {getInitials(currentUser.username)}
                    </span>

                    <div className="author-banner__info">
                        <div className="author-banner__title-row">
                            <h1 className="author-banner__name">{currentUser.username}</h1>
                            <span className="author-banner__badge">АВТОРИЗОВАННЫЙ АВТОР</span>
                        </div>
                        <p className="author-banner__meta">
                            {currentUser.email ? `Email: ${currentUser.email} • ` : ''}
                            Дата регистрации (date_joined): {formatDate(currentUser.date_joined)}
                        </p>
                        <div className="author-banner__stats">
                            <div className="author-stat">
                                <span className="author-stat__value">{myPosts.length}</span>
                                <span className="author-stat__label">Опубликовано статей</span>
                            </div>
                            <div className="author-stat">
                                <span className="author-stat__value">{myComments.length}</span>
                                <span className="author-stat__label">Оставлено комментариев</span>
                            </div>
                            <div className="author-stat">
                                <span className="author-stat__value">{responsesCount}</span>
                                <span className="author-stat__label">Откликов к статьям</span>
                            </div>
                        </div>
                    </div>
                </div>

                <Link to="/posts/create" className="btn btn--primary btn--lg">
                    + Написать статью
                </Link>
            </section>

            <section className="my-posts-section">
                <div className="section-bar">
                    <h2 className="section-bar__title">Мои публикации ({myPosts.length})</h2>
                    <span className="section-bar__meta">
                        Фильтр: GET /api/posts/?author={currentUser.id}
                    </span>
                </div>

                {postsError && <div className="alert alert--error">{postsError}</div>}

                {myPostsLoading && myPosts.length === 0 ? (
                    <div className="state-box">Загружаем ваши публикации...</div>
                ) : (
                    <div className="my-posts-grid">
                        {myPosts.map((post) => (
                            <PostCard
                                key={post.id}
                                post={post}
                                currentUserId={currentUser.id}
                                onDelete={handleDeletePost}
                                forceOwnerStyle
                            />
                        ))}

                        <div className="new-post-slot">
                            <span className="new-post-slot__icon">+</span>
                            <h3 className="new-post-slot__title">Создать новую статью</h3>
                            <p className="new-post-slot__subtitle">
                                Переход на форму /posts/create
                            </p>
                            <Link to="/posts/create" className="btn btn--forest">
                                Открыть редактор
                            </Link>
                        </div>
                    </div>
                )}
            </section>

            <section className="recent-comments-card">
                <h2 className="recent-comments-card__title">
                    Последние комментарии пользователя (сущность Comment)
                </h2>
                <div className="recent-comments-card__divider" />

                {myComments.length === 0 ? (
                    <p className="recent-comments-card__empty">
                        Вы еще не оставляли комментариев под статьями.
                    </p>
                ) : (
                    <ul className="recent-comments-list">
                        {myComments.slice(0, 5).map((comment) => {
                            const postTitle = comment.post_title ?? `Статья #${comment.post}`;
                            return (
                                <li key={comment.id} className="recent-comment-item">
                                    <Link
                                        to={`/posts/${comment.post}#comments`}
                                        className="recent-comment-item__post"
                                    >
                                        К статье «{postTitle}» •{' '}
                                        {formatDateTime(comment.created_at)}
                                    </Link>
                                    <p className="recent-comment-item__text">«{comment.text}»</p>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>
        </main>
    );
}
