import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FeaturedPost } from '../components/FeaturedPost';
import { PostCard } from '../components/PostCard';
import { Sidebar } from '../components/Sidebar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchAllComments } from '../store/slices/commentsSlice';
import { deletePostThunk, fetchPosts } from '../store/slices/postsSlice';
import { fetchUsers } from '../store/slices/usersSlice';

const PAGE_SIZE = 4;

export function HomePage() {
    const dispatch = useAppDispatch();
    const { items: posts, loading, error } = useAppSelector((state) => state.posts);
    const { items: comments, loaded: commentsLoaded } = useAppSelector((state) => state.comments);
    const { items: users } = useAppSelector((state) => state.users);
    const currentUser = useAppSelector((state) => state.auth.currentUser);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTopic, setSelectedTopic] = useState('ALL');
    const [page, setPage] = useState(1);

    useEffect(() => {
        setPage(1);
    }, [searchQuery, selectedTopic]);

    const commentsCountByPost = useMemo(() => {
        const counts = new Map<number, number>();
        for (const comment of comments) {
            counts.set(comment.post, (counts.get(comment.post) ?? 0) + 1);
        }
        return counts;
    }, [comments]);

    const getPostCommentsCount = (postId: number, fallback: number): number => {
        if (!commentsLoaded) {
            return fallback;
        }
        return commentsCountByPost.get(postId) ?? 0;
    };

    const filteredPosts = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return posts.filter((post) => {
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
    }, [posts, searchQuery, selectedTopic]);

    // Keep featuredPost pinned regardless of pagination page to prevent layout shift and duplicates
    const featuredPost = filteredPosts.length > 0 ? filteredPosts[0] : null;
    const listPosts = featuredPost ? filteredPosts.slice(1) : [];

    const totalPages = Math.max(1, Math.ceil(listPosts.length / PAGE_SIZE));
    const paginatedPosts = listPosts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    const authorsCount = useMemo(() => {
        if (users.length > 0) {
            return users.length;
        }
        return new Set(posts.map((post) => post.author)).size;
    }, [users, posts]);

    const myPostsCount = useMemo(() => {
        if (!currentUser) {
            return 0;
        }
        return posts.filter((post) => post.author === currentUser.username).length;
    }, [posts, currentUser]);

    const myCommentsCount = useMemo(() => {
        if (!currentUser) {
            return 0;
        }
        return comments.filter((comment) => comment.author === currentUser.username).length;
    }, [comments, currentUser]);

    const handleRetry = () => {
        dispatch(fetchPosts());
        dispatch(fetchAllComments());
        dispatch(fetchUsers());
    };

    const handleDeletePost = async (id: number) => {
        const confirmed = window.confirm('Удалить эту статью? Действие нельзя отменить.');
        if (!confirmed) {
            return;
        }
        await dispatch(deletePostThunk(id));
    };

    return (
        <main className="container main-layout">
            <div className="feed-column">
                {error && (
                    <div className="alert alert--error">
                        <span>{error}</span>
                        <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={handleRetry}
                        >
                            Повторить
                        </button>
                    </div>
                )}

                {loading && posts.length === 0 ? (
                    <div className="state-box">Загружаем статьи с сервера...</div>
                ) : filteredPosts.length === 0 ? (
                    <div className="state-box">
                        <p>По выбранным условиям статей пока нет.</p>
                        {currentUser ? (
                            <Link to="/posts/create" className="btn btn--primary">
                                + Создать первую статью
                            </Link>
                        ) : (
                            <Link to="/login" className="btn btn--primary">
                                Войти, чтобы написать статью
                            </Link>
                        )}
                    </div>
                ) : (
                    <>
                        {featuredPost && (
                            <FeaturedPost
                                post={featuredPost}
                                commentsCount={getPostCommentsCount(
                                    featuredPost.id,
                                    featuredPost.comments_count
                                )}
                                currentUsername={currentUser?.username ?? null}
                                onDelete={handleDeletePost}
                            />
                        )}

                        {listPosts.length > 0 && (
                            <>
                                <div className="section-bar">
                                    <h2 className="section-bar__title">Свежие публикации</h2>
                                    <span className="section-bar__meta">
                                        Всего в ленте: {filteredPosts.length} • Сортировка: сначала
                                        новые
                                    </span>
                                </div>

                                <div className="posts-grid">
                                    {paginatedPosts.map((post) => (
                                        <PostCard
                                            key={post.id}
                                            post={post}
                                            commentsCount={getPostCommentsCount(
                                                post.id,
                                                post.comments_count
                                            )}
                                            currentUsername={currentUser?.username ?? null}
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
                authorsCount={authorsCount}
                currentUser={currentUser}
                myPostsCount={myPostsCount}
                myCommentsCount={myCommentsCount}
            />
        </main>
    );
}
