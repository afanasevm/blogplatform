import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
    createComment,
    deleteComment,
    getAllComments,
    getCommentsByPost,
    updateComment,
} from '../../api/commentsApi';
import { patchPostCommentsCount } from '../../api/postsApi';
import { Comment, CommentPayload } from '../../types';
import { deletePostThunk } from './postsSlice';

interface CommentsState {
    items: Comment[];
    postComments: Comment[];
    loaded: boolean;
    loading: boolean;
    postCommentsLoading: boolean;
    submitting: boolean;
    error: string | null;
}

const initialState: CommentsState = {
    items: [],
    postComments: [],
    loaded: false,
    loading: false,
    postCommentsLoading: false,
    submitting: false,
    error: null,
};

export const fetchAllComments = createAsyncThunk<Comment[], void, { rejectValue: string }>(
    'comments/fetchAllComments',
    async (_, { rejectWithValue }) => {
        try {
            return await getAllComments();
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось загрузить комментарии.'
            );
        }
    }
);

export const fetchCommentsByPost = createAsyncThunk<Comment[], number, { rejectValue: string }>(
    'comments/fetchCommentsByPost',
    async (postId, { rejectWithValue }) => {
        try {
            return await getCommentsByPost(postId);
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось загрузить комментарии к статье.'
            );
        }
    }
);

export const createCommentThunk = createAsyncThunk<
    Comment,
    CommentPayload,
    { rejectValue: string }
>('comments/createComment', async (payload, { rejectWithValue }) => {
    try {
        const created = await createComment(payload);
        try {
            const postComments = await getCommentsByPost(payload.post);
            await patchPostCommentsCount(payload.post, postComments.length);
        } catch {
            // Count sync is best-effort
        }
        return created;
    } catch (err) {
        return rejectWithValue(
            err instanceof Error ? err.message : 'Не удалось добавить комментарий.'
        );
    }
});

export const updateCommentThunk = createAsyncThunk<
    Comment,
    { id: number; payload: Comment },
    { rejectValue: string }
>('comments/updateComment', async ({ id, payload }, { rejectWithValue }) => {
    try {
        return await updateComment(id, payload);
    } catch (err) {
        return rejectWithValue(
            err instanceof Error ? err.message : 'Не удалось обновить комментарий.'
        );
    }
});

export const deleteCommentThunk = createAsyncThunk<
    { id: number; postId: number },
    { id: number; postId: number },
    { rejectValue: string }
>('comments/deleteComment', async ({ id, postId }, { rejectWithValue }) => {
    try {
        await deleteComment(id);
        try {
            const postComments = await getCommentsByPost(postId);
            await patchPostCommentsCount(postId, postComments.length);
        } catch {
            // Count sync is best-effort
        }
        return { id, postId };
    } catch (err) {
        return rejectWithValue(
            err instanceof Error ? err.message : 'Не удалось удалить комментарий.'
        );
    }
});

const commentsSlice = createSlice({
    name: 'comments',
    initialState,
    reducers: {
        clearCommentsError(state) {
            state.error = null;
        },
        clearPostComments(state) {
            state.postComments = [];
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchAllComments.pending, (state) => {
                state.loading = true;
            })
            .addCase(fetchAllComments.fulfilled, (state, action) => {
                state.loading = false;
                state.loaded = true;
                state.items = action.payload;
            })
            .addCase(fetchAllComments.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload ?? 'Ошибка загрузки комментариев.';
            })
            .addCase(fetchCommentsByPost.pending, (state) => {
                state.postCommentsLoading = true;
                state.error = null;
            })
            .addCase(fetchCommentsByPost.fulfilled, (state, action) => {
                state.postCommentsLoading = false;
                state.postComments = action.payload;
            })
            .addCase(fetchCommentsByPost.rejected, (state, action) => {
                state.postCommentsLoading = false;
                state.error = action.payload ?? 'Ошибка загрузки комментариев к статье.';
            })
            .addCase(createCommentThunk.pending, (state) => {
                state.submitting = true;
                state.error = null;
            })
            .addCase(createCommentThunk.fulfilled, (state, action) => {
                state.submitting = false;
                state.postComments = [...state.postComments, action.payload];
                state.items = [action.payload, ...state.items];
            })
            .addCase(createCommentThunk.rejected, (state, action) => {
                state.submitting = false;
                state.error = action.payload ?? 'Ошибка добавления комментария.';
            })
            .addCase(updateCommentThunk.pending, (state) => {
                state.submitting = true;
                state.error = null;
            })
            .addCase(updateCommentThunk.fulfilled, (state, action) => {
                state.submitting = false;
                state.postComments = state.postComments.map((item) =>
                    item.id === action.payload.id ? action.payload : item
                );
                state.items = state.items.map((item) =>
                    item.id === action.payload.id ? action.payload : item
                );
            })
            .addCase(updateCommentThunk.rejected, (state, action) => {
                state.submitting = false;
                state.error = action.payload ?? 'Ошибка обновления комментария.';
            })
            .addCase(deleteCommentThunk.fulfilled, (state, action) => {
                state.postComments = state.postComments.filter(
                    (item) => item.id !== action.payload.id
                );
                state.items = state.items.filter((item) => item.id !== action.payload.id);
            })
            .addCase(deleteCommentThunk.rejected, (state, action) => {
                state.error = action.payload ?? 'Ошибка удаления комментария.';
            })
            .addCase(deletePostThunk.fulfilled, (state, action) => {
                state.items = state.items.filter((item) => item.post !== action.payload);
                state.postComments = state.postComments.filter(
                    (item) => item.post !== action.payload
                );
            });
    },
});

export const { clearCommentsError, clearPostComments } = commentsSlice.actions;
export default commentsSlice.reducer;
