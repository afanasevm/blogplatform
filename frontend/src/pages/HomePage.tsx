import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FeaturedPost } from '../components/FeaturedPost';
import { PostCard } from '../components/PostCard';
import { Sidebar } from '../components/Sidebar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { deletePostThunk, fetchHomeFeed, fetchMyPostsCount } from '../store/slices/postsSlice';
import { fetchUsers } from '../store/slices/usersSlice';

const PAGE_SIZE = 4;

export function HomePage() {
    const dispatch = useAppDispatch();
    const {
        featuredPost,
        feedPosts,
        feedTotalCount,
        listTotalCount,
        myPostsTotalCount,
        loading,
        error,
    } = useAppSelector((state) => state.posts);
    const myCommentsTotalCount = useAppSelector((state) => state.comments.myCommentsTotalCount);
    const { items: users, totalCount: usersTotalCount } = useAppSelector((state) => state.users);
    const currentUser = useAppSelector((state) => state.auth.currentUser);

    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedTopic, setSelectedTopic] = useState('ALL');
    const [page, setPage] = useState(1);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(searchQuery.trim());
        }, 250);
        return () => window.clearTimeout(timer);
    }, [searchQuery]);

    useEffect(() => {
        setPage(1);
    }, [debouncedSearch, selectedTopic]);

    useEffect(() => {
        dispatch(
            fetchHomeFeed({
                page,
                pageSize: PAGE_SIZE,
                topic: selectedTopic,
                search: debouncedSearch,
            })
        );
    }, [dispatch, page, selectedTopic, debouncedSearch]);

    const totalPages = Math.max(1, Math.ceil(listTotalCount / PAGE_SIZE));

    useEffect(() => {
        if (!loading && page > totalPages) {
            setPage(totalPages);
        }
    }, [loading, page, totalPages]);

    const authorsCount = useMemo(() => {
        if (usersTotalCount > 0) {
            return usersTotalCount;
        }
        return users.length;
    }, [usersTotalCount, users.length]);

    const handleRetry = () => {
        dispatch(
            fetchHomeFeed({
                page,
                pageSize: PAGE_SIZE,
                topic: selectedTopic,
                search: debouncedSearch,
            })
        );
        dispatch(fetchUsers());
    };

    const handleDeletePost = async (id: number) => {
        const confirmed = window.confirm('Удалить эту статью? Действие нельзя отменить.');
        if (!confirmed) {
            return;
        }
        const result = await dispatch(deletePostThunk(id));
        if (deletePostThunk.fulfilled.match(result)) {
            const nextPage = feedPosts.length === 1 && page > 1 ? page - 1 : page;
            if (nextPage !== page) {
                setPage(nextPage);
            } else {
                dispatch(
                    fetchHomeFeed({
                        page,
                        pageSize: PAGE_SIZE,
                        topic: selectedTopic,
                        search: debouncedSearch,
                    })
                );
            }
            if (currentUser) {
                dispatch(fetchMyPostsCount(currentUser.id));
            }
        }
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

                {loading && !featuredPost ? (
                    <div className="state-box">Загружаем статьи с сервера...</div>
                ) : !featuredPost ? (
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
                        <FeaturedPost
                            post={featuredPost}
                            currentUserId={currentUser?.id ?? null}
                            onDelete={handleDeletePost}
                        />

                        {feedPosts.length > 0 && (
                            <>
                                <div className="section-bar">
                                    <h2 className="section-bar__title">Свежие публикации</h2>
                                    <span className="section-bar__meta">
                                        Всего в ленте: {feedTotalCount} • Сортировка: сначала новые
                                    </span>
                                </div>

                                <div className="posts-grid">
                                    {feedPosts.map((post) => (
                                        <PostCard
                                            key={post.id}
                                            post={post}
                                            currentUserId={currentUser?.id ?? null}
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
                totalCount={feedTotalCount}
                authorsCount={authorsCount}
                currentUser={currentUser}
                myPostsCount={myPostsTotalCount}
                myCommentsCount={myCommentsTotalCount}
            />
        </main>
    );
}
