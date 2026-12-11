import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
    clearCurrentPost,
    createPostThunk,
    fetchPostById,
    updatePostThunk,
} from '../store/slices/postsSlice';
import { TOPICS } from '../types';
import { formatShortDateTime } from '../utils/formatDate';

export function PostEditorPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const isEditMode = Boolean(id);
    const postId = Number(id);
    const isValidEditId = isEditMode && !Number.isNaN(postId) && postId > 0;

    const currentUser = useAppSelector((state) => state.auth.currentUser);
    const {
        items: posts,
        currentPost,
        detailLoading,
        detailError,
        submitting,
        error: submitError,
    } = useAppSelector((state) => state.posts);

    const editingPost = useMemo(() => {
        if (!isValidEditId) {
            return null;
        }
        if (currentPost && currentPost.id === postId) {
            return currentPost;
        }
        return posts.find((item) => item.id === postId) ?? null;
    }, [isValidEditId, currentPost, posts, postId]);

    const [title, setTitle] = useState('');
    const [topic, setTopic] = useState<string>(TOPICS[0]);
    const [content, setContent] = useState('');
    const [validationError, setValidationError] = useState('');

    useEffect(() => {
        if (isValidEditId) {
            dispatch(fetchPostById(postId));
            return () => {
                dispatch(clearCurrentPost());
            };
        }
        setTitle('');
        setTopic(TOPICS[0]);
        setContent('');
        setValidationError('');
        return undefined;
    }, [dispatch, isValidEditId, postId]);

    useEffect(() => {
        if (isEditMode && editingPost) {
            setTitle(editingPost.title);
            setTopic(editingPost.topic);
            setContent(editingPost.content);
            setValidationError('');
        }
    }, [isEditMode, editingPost]);

    const backPath = isValidEditId ? `/posts/${postId}` : '/';

    if (!currentUser) {
        return (
            <main className="container page-content">
                <Link to="/" className="back-link">
                    ← Вернуться в ленту журнала
                </Link>
                <div className="state-box">
                    <p>
                        Создавать и редактировать статьи могут только авторизованные пользователи.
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

    if (isEditMode && !isValidEditId) {
        return (
            <main className="container page-content">
                <Link to="/" className="back-link">
                    ← Вернуться в ленту журнала
                </Link>
                <div className="state-box">
                    <p>Некорректный идентификатор статьи для редактирования.</p>
                    <Link to="/" className="btn btn--primary">
                        На главную
                    </Link>
                </div>
            </main>
        );
    }

    if (isEditMode && detailLoading && !editingPost) {
        return (
            <main className="container page-content">
                <Link to="/" className="back-link">
                    ← Вернуться без сохранения
                </Link>
                <div className="state-box">Загружаем данные статьи...</div>
            </main>
        );
    }

    if (isEditMode && !editingPost) {
        return (
            <main className="container page-content">
                <Link to="/" className="back-link">
                    ← Вернуться в ленту журнала
                </Link>
                <div className="state-box">
                    <p>{detailError ?? 'Статья не найдена.'}</p>
                    <Link to="/" className="btn btn--primary">
                        На главную
                    </Link>
                </div>
            </main>
        );
    }

    if (isEditMode && editingPost && editingPost.author !== currentUser.username) {
        return (
            <main className="container page-content">
                <Link to={`/posts/${editingPost.id}`} className="back-link">
                    ← Вернуться к статье
                </Link>
                <div className="state-box">
                    <p>Редактировать статью может только её автор ({editingPost.author}).</p>
                    <Link to={`/posts/${editingPost.id}`} className="btn btn--primary">
                        Вернуться к чтению
                    </Link>
                </div>
            </main>
        );
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const trimmedTitle = title.trim();
        const trimmedTopic = topic.trim();
        const trimmedContent = content.trim();

        if (!trimmedTitle || !trimmedTopic || !trimmedContent) {
            setValidationError('Заполните заголовок, рубрику и основной текст статьи.');
            return;
        }
        if (trimmedTitle.length > 150) {
            setValidationError('Заголовок не должен превышать 150 символов.');
            return;
        }

        setValidationError('');
        const now = new Date().toISOString();

        if (isEditMode && editingPost) {
            const result = await dispatch(
                updatePostThunk({
                    id: editingPost.id,
                    payload: {
                        ...editingPost,
                        title: trimmedTitle,
                        topic: trimmedTopic,
                        content: trimmedContent,
                        updated_at: now,
                    },
                })
            );
            if (updatePostThunk.fulfilled.match(result)) {
                navigate(`/posts/${result.payload.id}`);
            }
        } else {
            const result = await dispatch(
                createPostThunk({
                    title: trimmedTitle,
                    topic: trimmedTopic,
                    content: trimmedContent,
                    author: currentUser.username,
                    created_at: now,
                    updated_at: now,
                    comments_count: 0,
                })
            );
            if (createPostThunk.fulfilled.match(result)) {
                navigate(`/posts/${result.payload.id}`);
            }
        }
    };

    const displayError = validationError || submitError;

    return (
        <main className="container page-content">
            <Link to={backPath} className="back-link">
                ← Вернуться без сохранения
            </Link>

            <form className="editor-layout" onSubmit={handleSubmit}>
                <section className="editor-canvas">
                    <div className="editor-canvas__eyebrow">
                        {isEditMode ? 'РЕДАКТИРОВАНИЕ ПУБЛИКАЦИИ' : 'РЕДАКТОР ПУБЛИКАЦИИ'}
                    </div>
                    <h1 className="editor-canvas__heading">
                        {title.trim() || 'Новая статья в журнал BlogPlatform'}
                    </h1>
                    <div className="editor-canvas__divider" />

                    {displayError && <div className="alert alert--error">{displayError}</div>}

                    <label className="field">
                        <span className="field__label-row">
                            <span className="field__label">
                                Заголовок статьи (title, max 150 символов) *
                            </span>
                            <span className="field__counter">{title.length}/150</span>
                        </span>
                        <input
                            type="text"
                            className="input input--lg"
                            maxLength={150}
                            placeholder="Например: Настройка Django REST Framework и CORS для связки с React"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </label>

                    <label className="field">
                        <span className="field__label">Основной текст статьи (content) *</span>
                        <textarea
                            className="textarea textarea--editor"
                            rows={14}
                            placeholder="Напишите основной текст публикации..."
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                        />
                    </label>
                </section>

                <aside className="editor-aside">
                    <section className="publish-card">
                        <div className="publish-card__header">Параметры публикации</div>
                        <div className="publish-card__body">
                            <label className="field">
                                <span className="field__label">Рубрика (topic) *</span>
                                <input
                                    type="text"
                                    className="input"
                                    maxLength={100}
                                    placeholder="#Backend"
                                    value={topic}
                                    onChange={(e) => setTopic(e.target.value)}
                                />
                            </label>

                            <div className="field">
                                <span className="field__sublabel">Популярные рубрики:</span>
                                <div className="topics-wrap">
                                    {TOPICS.map((preset) => (
                                        <button
                                            key={preset}
                                            type="button"
                                            className={`topic-btn ${topic === preset ? 'topic-btn--active' : ''}`}
                                            onClick={() => setTopic(preset)}
                                        >
                                            {preset}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="publish-card__divider" />

                            <div className="publish-card__actions">
                                <button
                                    type="submit"
                                    className="btn btn--primary btn--lg btn--full"
                                    disabled={submitting}
                                >
                                    {submitting
                                        ? 'Сохранение...'
                                        : isEditMode
                                          ? 'Сохранить изменения'
                                          : 'Опубликовать статью'}
                                </button>
                                <Link to={backPath} className="btn btn--secondary btn--full">
                                    Отмена
                                </Link>
                            </div>
                        </div>
                    </section>

                    <section className="side-card side-card--tint">
                        <h3 className="side-card__title side-card__title--forest">
                            Автоматические поля модели
                        </h3>
                        <ul className="auto-fields-list">
                            <li>author: {currentUser.username} (из сессии User)</li>
                            <li>
                                created_at:{' '}
                                {isEditMode && editingPost
                                    ? formatShortDateTime(editingPost.created_at)
                                    : 'заполняется при POST'}
                            </li>
                            <li>
                                updated_at:{' '}
                                {isEditMode ? 'обновляется при PUT' : 'заполняется при POST'}
                            </li>
                        </ul>
                        <div className="auto-fields-mode">
                            Режим: {isEditMode ? `/posts/${postId}/edit` : '/posts/create'}
                        </div>
                    </section>
                </aside>
            </form>
        </main>
    );
}
