import { useEffect, useMemo, useState } from 'react';
import { createPost, deletePost, getPosts, updatePost } from './api/postsApi';
import { FeaturedPost } from './components/FeaturedPost';
import { Header } from './components/Header';
import { PostCard } from './components/PostCard';
import { PostFormModal } from './components/PostFormModal';
import { ReadPostModal } from './components/ReadPostModal';
import { Sidebar } from './components/Sidebar';
import { CURRENT_USER, Post } from './types';

const PAGE_SIZE = 4;

export function App() {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTopic, setSelectedTopic] = useState('ALL');
    const [onlyMine, setOnlyMine] = useState(false);
    const [page, setPage] = useState(1);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingPost, setEditingPost] = useState<Post | null>(null);
    const [readingPost, setReadingPost] = useState<Post | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const loadPosts = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getPosts();
            setPosts(data);
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Не удалось загрузить статьи с тестового сервера.';
            setError(
                `${message}. Убедитесь, что запущен mock-сервер: npm run server (порт 3001).`
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPosts();
    }, []);

    useEffect(() => {
        setPage(1);
    }, [searchQuery, selectedTopic, onlyMine]);

    const filteredPosts = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return posts.filter((post) => {
            if (onlyMine && post.author !== CURRENT_USER.username) {
                return false;
            }
            if (selectedTopic !== 'ALL' && post.topic !== selectedTopic) {
                return false;
            }
            if (!query) {
                return true;
            }
            return (
                post.title.toLowerCase().includes(query) ||
                post.content.toLowerCase().includes(query) ||
                post.topic.toLowerCase().includes(query) ||
                post.author.toLowerCase().includes(query)
            );
        });
    }, [posts, searchQuery, selectedTopic, onlyMine]);

    const featuredPost = !onlyMine && filteredPosts.length > 0 ? filteredPosts[0] : null;
    const listPosts = featuredPost ? filteredPosts.slice(1) : filteredPosts;

    const totalPages = Math.max(1, Math.ceil(listPosts.length / PAGE_SIZE));
    const paginatedPosts = listPosts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    const myPostsCount = useMemo(
        () => posts.filter((p) => p.author === CURRENT_USER.username).length,
        [posts]
    );

    const handleOpenCreate = () => {
        setEditingPost(null);
        setIsFormOpen(true);
    };

    const handleOpenEdit = (post: Post) => {
        setEditingPost(post);
        setIsFormOpen(true);
    };

    const handleSavePost = async (data: { title: string; topic: string; content: string }) => {
        try {
            setIsSubmitting(true);
            setError(null);
            const now = new Date().toISOString();

            if (editingPost) {
                const updated = await updatePost(editingPost.id, {
                    ...editingPost,
                    title: data.title,
                    topic: data.topic,
                    content: data.content,
                    updated_at: now,
                });
                setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            } else {
                const created = await createPost({
                    title: data.title,
                    topic: data.topic,
                    content: data.content,
                    author: CURRENT_USER.username,
                    created_at: now,
                    updated_at: now,
                    comments_count: 0,
                });
                setPosts((prev) => [created, ...prev]);
            }

            setIsFormOpen(false);
            setEditingPost(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Не удалось сохранить статью.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeletePost = async (id: number) => {
        const confirmed = window.confirm('Удалить эту статью? Действие нельзя отменить.');
        if (!confirmed) {
            return;
        }

        try {
            setError(null);
            await deletePost(id);
            setPosts((prev) => prev.filter((p) => p.id !== id));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Не удалось удалить статью.');
        }
    };

    return (
        <div className="page">
            <Header
                onlyMine={onlyMine}
                onToggleOnlyMine={setOnlyMine}
                onOpenCreate={handleOpenCreate}
            />

            <main className="container main-layout">
                <div className="feed-column">
                    {error && (
                        <div className="alert alert--error">
                            <span>{error}</span>
                            <button type="button" className="btn btn--secondary btn--sm" onClick={loadPosts}>
                                Повторить
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <div className="state-box">Загружаем статьи с сервера...</div>
                    ) : filteredPosts.length === 0 ? (
                        <div className="state-box">
                            <p>По выбранным условиям статей пока нет.</p>
                            <button
                                type="button"
                                className="btn btn--primary"
                                onClick={handleOpenCreate}
                            >
                                + Создать первую статью
                            </button>
                        </div>
                    ) : (
                        <>
                            {featuredPost && (
                                <FeaturedPost
                                    post={featuredPost}
                                    onRead={setReadingPost}
                                    onEdit={handleOpenEdit}
                                    onDelete={handleDeletePost}
                                />
                            )}

                            {listPosts.length > 0 && (
                                <>
                                    <div className="section-bar">
                                        <h2 className="section-bar__title">
                                            {onlyMine ? 'Мои публикации' : 'Свежие публикации'}
                                        </h2>
                                        <span className="section-bar__meta">
                                            Всего в ленте: {filteredPosts.length}
                                        </span>
                                    </div>

                                    <div className="posts-grid">
                                        {paginatedPosts.map((post) => (
                                            <PostCard
                                                key={post.id}
                                                post={post}
                                                onRead={setReadingPost}
                                                onEdit={handleOpenEdit}
                                                onDelete={handleDeletePost}
                                            />
                                        ))}
                                    </div>
                                </>
                            )}

                            {totalPages > 1 && (
                                <div className="pagination">
                                    <button
                                        type="button"
                                        className="page-btn"
                                        disabled={page === 1}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    >
                                        ← Назад
                                    </button>
                                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                                        (num) => (
                                            <button
                                                key={num}
                                                type="button"
                                                className={`page-btn ${num === page ? 'page-btn--active' : ''}`}
                                                onClick={() => setPage(num)}
                                            >
                                                {num}
                                            </button>
                                        )
                                    )}
                                    <button
                                        type="button"
                                        className="page-btn"
                                        disabled={page === totalPages}
                                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    >
                                        Вперед →
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>

                <Sidebar
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    selectedTopic={selectedTopic}
                    onTopicChange={setSelectedTopic}
                    totalCount={filteredPosts.length}
                    myPostsCount={myPostsCount}
                    onlyMine={onlyMine}
                    onToggleOnlyMine={setOnlyMine}
                    onOpenCreate={handleOpenCreate}
                />
            </main>

            <PostFormModal
                isOpen={isFormOpen}
                editingPost={editingPost}
                isSubmitting={isSubmitting}
                onClose={() => {
                    setIsFormOpen(false);
                    setEditingPost(null);
                }}
                onSubmit={handleSavePost}
            />

            <ReadPostModal
                post={readingPost}
                onClose={() => setReadingPost(null)}
                onEdit={handleOpenEdit}
                onDelete={handleDeletePost}
            />
        </div>
    );
}

export default App;
