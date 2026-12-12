import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { deleteComment, getCommentsByPost } from '../../api/commentsApi';
import { createPost, deletePost, getPostById, getPosts, updatePost } from '../../api/postsApi';
import { Post, PostPayload } from '../../types';

interface PostsState {
    items: Post[];
    currentPost: Post | null;
    loading: boolean;
    detailLoading: boolean;
    submitting: boolean;
    error: string | null;
    detailError: string | null;
}

const initialState: PostsState = {
    items: [],
    currentPost: null,
    loading: false,
    detailLoading: false,
    submitting: false,
    error: null,
    detailError: null,
};

export const fetchPosts = createAsyncThunk<Post[], void, { rejectValue: string }>(
    'posts/fetchPosts',
    async (_, { rejectWithValue }) => {
        try {
            return await getPosts();
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Не удалось загрузить статьи с тестового сервера.';
            return rejectWithValue(
                `${message}. Убедитесь, что запущен mock-сервер: npm run server (порт 3001).`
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
    { id: number; payload: Post },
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
            try {
                const postComments = await getCommentsByPost(id);
                await Promise.allSettled(postComments.map((comment) => deleteComment(comment.id)));
            } catch {
                // Continue deleting the post even if comment cleanup fails
            }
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
            .addCase(fetchPosts.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchPosts.fulfilled, (state, action) => {
                state.loading = false;
                state.items = action.payload;
            })
            .addCase(fetchPosts.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload ?? 'Ошибка загрузки статей.';
            })
            .addCase(fetchPostById.pending, (state) => {
                state.detailLoading = true;
                state.detailError = null;
            })
            .addCase(fetchPostById.fulfilled, (state, action) => {
                state.detailLoading = false;
                state.currentPost = action.payload;
                const index = state.items.findIndex((item) => item.id === action.payload.id);
                if (index >= 0) {
                    state.items[index] = action.payload;
                }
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
                state.items = [action.payload, ...state.items];
                state.currentPost = action.payload;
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
                state.items = state.items.map((item) =>
                    item.id === action.payload.id ? action.payload : item
                );
                if (state.currentPost?.id === action.payload.id) {
                    state.currentPost = action.payload;
                }
            })
            .addCase(updatePostThunk.rejected, (state, action) => {
                state.submitting = false;
                state.error = action.payload ?? 'Ошибка обновления статьи.';
            })
            .addCase(deletePostThunk.pending, (state) => {
                state.error = null;
            })
            .addCase(deletePostThunk.fulfilled, (state, action) => {
                state.items = state.items.filter((item) => item.id !== action.payload);
                if (state.currentPost?.id === action.payload) {
                    state.currentPost = null;
                }
            })
            .addCase(deletePostThunk.rejected, (state, action) => {
                state.error = action.payload ?? 'Ошибка удаления статьи.';
            });
    },
});

export const { clearPostsError, clearCurrentPost } = postsSlice.actions;
export default postsSlice.reducer;
