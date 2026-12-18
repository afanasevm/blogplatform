import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { createPost, deletePost, getPostById, getPosts, updatePost } from '../../api/postsApi';
import { PaginatedResponse, Post, PostPayload } from '../../types';
import { logoutThunk } from './authSlice';
import { createCommentThunk, deleteCommentThunk } from './commentsSlice';

interface FetchHomeFeedArgs {
    page: number;
    pageSize: number;
    topic: string;
    search: string;
}

interface FetchHomeFeedResult {
    featuredPost: Post | null;
    feedPosts: Post[];
    feedTotalCount: number;
    listTotalCount: number;
}

interface PostsState {
    featuredPost: Post | null;
    feedPosts: Post[];
    feedTotalCount: number;
    listTotalCount: number;
    myPosts: Post[];
    myPostsTotalCount: number;
    currentPost: Post | null;
    loading: boolean;
    myPostsLoading: boolean;
    detailLoading: boolean;
    submitting: boolean;
    error: string | null;
    detailError: string | null;
}

const initialState: PostsState = {
    featuredPost: null,
    feedPosts: [],
    feedTotalCount: 0,
    listTotalCount: 0,
    myPosts: [],
    myPostsTotalCount: 0,
    currentPost: null,
    loading: false,
    myPostsLoading: false,
    detailLoading: false,
    submitting: false,
    error: null,
    detailError: null,
};

function updatePostCommentDelta(state: PostsState, postId: number, delta: number): void {
    const apply = (post: Post | null): Post | null => {
        if (!post || post.id !== postId) {
            return post;
        }
        return { ...post, comments_count: Math.max(0, post.comments_count + delta) };
    };
    state.featuredPost = apply(state.featuredPost);
    state.currentPost = apply(state.currentPost);
    state.feedPosts = state.feedPosts.map((post) => apply(post) as Post);
    state.myPosts = state.myPosts.map((post) => apply(post) as Post);
}

export const fetchHomeFeed = createAsyncThunk<
    FetchHomeFeedResult,
    FetchHomeFeedArgs,
    { rejectValue: string }
>('posts/fetchHomeFeed', async ({ page, pageSize, topic, search }, { rejectWithValue }) => {
    try {
        const firstPage = await getPosts({ page: 1, pageSize: 1, topic, search });
        const featuredPost = firstPage.results[0] ?? null;
        if (!featuredPost || firstPage.count <= 1) {
            return {
                featuredPost,
                feedPosts: [],
                feedTotalCount: firstPage.count,
                listTotalCount: 0,
            };
        }

        const listPage = await getPosts({
            page,
            pageSize,
            topic,
            search,
            exclude: featuredPost.id,
        });
        return {
            featuredPost,
            feedPosts: listPage.results,
            feedTotalCount: firstPage.count,
            listTotalCount: listPage.count,
        };
    } catch (err) {
        const message =
            err instanceof Error ? err.message : 'Не удалось загрузить статьи с сервера Django.';
        return rejectWithValue(
            `${message}. Убедитесь, что запущен backend-сервер: python manage.py runserver 8000.`
        );
    }
});

export const fetchMyPosts = createAsyncThunk<
    PaginatedResponse<Post>,
    number,
    { rejectValue: string }
>('posts/fetchMyPosts', async (authorId, { rejectWithValue }) => {
    try {
        return await getPosts({ author: authorId, pageSize: 100 });
    } catch (err) {
        return rejectWithValue(
            err instanceof Error ? err.message : 'Не удалось загрузить ваши публикации.'
        );
    }
});

export const fetchMyPostsCount = createAsyncThunk<number, number, { rejectValue: string }>(
    'posts/fetchMyPostsCount',
    async (authorId, { rejectWithValue }) => {
        try {
            const res = await getPosts({ author: authorId, pageSize: 1 });
            return res.count;
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось получить число ваших статей.'
            );
        }
    }
);

export const fetchPostById = createAsyncThunk<Post, number, { rejectValue: string }>(
    'posts/fetchPostById',
    async (id, { rejectWithValue }) => {
        try {
            return await getPostById(id);
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось загрузить статью.'
            );
        }
    }
);

export const createPostThunk = createAsyncThunk<Post, PostPayload, { rejectValue: string }>(
    'posts/createPost',
    async (payload, { rejectWithValue }) => {
        try {
            return await createPost(payload);
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось создать статью.'
            );
        }
    }
);

export const updatePostThunk = createAsyncThunk<
    Post,
    { id: number; payload: PostPayload },
    { rejectValue: string }
>('posts/updatePost', async ({ id, payload }, { rejectWithValue }) => {
    try {
        return await updatePost(id, payload);
    } catch (err) {
        return rejectWithValue(err instanceof Error ? err.message : 'Не удалось обновить статью.');
    }
});

export const deletePostThunk = createAsyncThunk<number, number, { rejectValue: string }>(
    'posts/deletePost',
    async (id, { rejectWithValue }) => {
        try {
            await deletePost(id);
            return id;
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось удалить статью.'
            );
        }
    }
);

const postsSlice = createSlice({
    name: 'posts',
    initialState,
    reducers: {
        clearPostsError(state) {
            state.error = null;
        },
        clearCurrentPost(state) {
            state.currentPost = null;
            state.detailError = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchHomeFeed.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchHomeFeed.fulfilled, (state, action) => {
                state.loading = false;
                state.featuredPost = action.payload.featuredPost;
                state.feedPosts = action.payload.feedPosts;
                state.feedTotalCount = action.payload.feedTotalCount;
                state.listTotalCount = action.payload.listTotalCount;
            })
            .addCase(fetchHomeFeed.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload ?? 'Ошибка загрузки статей.';
            })
            .addCase(fetchMyPosts.pending, (state) => {
                state.myPostsLoading = true;
                state.error = null;
            })
            .addCase(fetchMyPosts.fulfilled, (state, action) => {
                state.myPostsLoading = false;
                state.myPosts = action.payload.results;
                state.myPostsTotalCount = action.payload.count;
            })
            .addCase(fetchMyPosts.rejected, (state, action) => {
                state.myPostsLoading = false;
                state.error = action.payload ?? 'Ошибка загрузки публикаций автора.';
            })
            .addCase(fetchMyPostsCount.fulfilled, (state, action) => {
                state.myPostsTotalCount = action.payload;
            })
            .addCase(fetchPostById.pending, (state) => {
                state.detailLoading = true;
                state.detailError = null;
            })
            .addCase(fetchPostById.fulfilled, (state, action) => {
                state.detailLoading = false;
                state.currentPost = action.payload;
            })
            .addCase(fetchPostById.rejected, (state, action) => {
                state.detailLoading = false;
                state.currentPost = null;
                state.detailError = action.payload ?? 'Статья не найдена.';
            })
            .addCase(createPostThunk.pending, (state) => {
                state.submitting = true;
                state.error = null;
            })
            .addCase(createPostThunk.fulfilled, (state, action) => {
                state.submitting = false;
                state.currentPost = action.payload;
                state.myPosts = [action.payload, ...state.myPosts];
                state.myPostsTotalCount += 1;
            })
            .addCase(createPostThunk.rejected, (state, action) => {
                state.submitting = false;
                state.error = action.payload ?? 'Ошибка создания статьи.';
            })
            .addCase(updatePostThunk.pending, (state) => {
                state.submitting = true;
                state.error = null;
            })
            .addCase(updatePostThunk.fulfilled, (state, action) => {
                state.submitting = false;
                if (state.currentPost?.id === action.payload.id) {
                    state.currentPost = action.payload;
                }
                if (state.featuredPost?.id === action.payload.id) {
                    state.featuredPost = action.payload;
                }
                state.feedPosts = state.feedPosts.map((post) =>
                    post.id === action.payload.id ? action.payload : post
                );
                state.myPosts = state.myPosts.map((post) =>
                    post.id === action.payload.id ? action.payload : post
                );
            })
            .addCase(updatePostThunk.rejected, (state, action) => {
                state.submitting = false;
                state.error = action.payload ?? 'Ошибка обновления статьи.';
            })
            .addCase(deletePostThunk.pending, (state) => {
                state.error = null;
            })
            .addCase(deletePostThunk.fulfilled, (state, action) => {
                const deletedId = action.payload;
                const wasMine = state.myPosts.some((post) => post.id === deletedId);
                state.myPosts = state.myPosts.filter((post) => post.id !== deletedId);
                if (wasMine) {
                    state.myPostsTotalCount = Math.max(0, state.myPostsTotalCount - 1);
                }
                if (state.currentPost?.id === deletedId) {
                    state.currentPost = null;
                }
                state.feedPosts = state.feedPosts.filter((post) => post.id !== deletedId);
                if (state.featuredPost?.id === deletedId) {
                    state.featuredPost = null;
                }
            })
            .addCase(deletePostThunk.rejected, (state, action) => {
                state.error = action.payload ?? 'Ошибка удаления статьи.';
            })
            .addCase(createCommentThunk.fulfilled, (state, action) => {
                updatePostCommentDelta(state, action.payload.post, 1);
            })
            .addCase(deleteCommentThunk.fulfilled, (state, action) => {
                updatePostCommentDelta(state, action.payload.postId, -1);
            })
            .addCase(logoutThunk.fulfilled, (state) => {
                state.myPosts = [];
                state.myPostsTotalCount = 0;
            });
    },
});

export const { clearPostsError, clearCurrentPost } = postsSlice.actions;
export default postsSlice.reducer;
