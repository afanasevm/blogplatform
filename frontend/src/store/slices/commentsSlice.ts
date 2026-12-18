import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { createComment, deleteComment, getComments, updateComment } from '../../api/commentsApi';
import { Comment, CommentPayload, PaginatedResponse } from '../../types';
import { logoutThunk } from './authSlice';

interface CommentsState {
    postComments: Comment[];
    myComments: Comment[];
    myCommentsTotalCount: number;
    postCommentsLoading: boolean;
    myCommentsLoading: boolean;
    submitting: boolean;
    error: string | null;
}

const initialState: CommentsState = {
    postComments: [],
    myComments: [],
    myCommentsTotalCount: 0,
    postCommentsLoading: false,
    myCommentsLoading: false,
    submitting: false,
    error: null,
};

export const fetchCommentsByPost = createAsyncThunk<
    PaginatedResponse<Comment>,
    number,
    { rejectValue: string }
>('comments/fetchCommentsByPost', async (postId, { rejectWithValue }) => {
    try {
        return await getComments({ post: postId, pageSize: 100 });
    } catch (err) {
        return rejectWithValue(
            err instanceof Error ? err.message : 'Не удалось загрузить комментарии к статье.'
        );
    }
});

export const fetchMyComments = createAsyncThunk<
    PaginatedResponse<Comment>,
    number,
    { rejectValue: string }
>('comments/fetchMyComments', async (authorId, { rejectWithValue }) => {
    try {
        return await getComments({ author: authorId, ordering: '-created_at', pageSize: 100 });
    } catch (err) {
        return rejectWithValue(
            err instanceof Error ? err.message : 'Не удалось загрузить ваши комментарии.'
        );
    }
});

export const fetchMyCommentsCount = createAsyncThunk<number, number, { rejectValue: string }>(
    'comments/fetchMyCommentsCount',
    async (authorId, { rejectWithValue }) => {
        try {
            const res = await getComments({ author: authorId, pageSize: 1 });
            return res.count;
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось получить статистику комментариев.'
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
        return await createComment(payload);
    } catch (err) {
        return rejectWithValue(
            err instanceof Error ? err.message : 'Не удалось добавить комментарий.'
        );
    }
});

export const updateCommentThunk = createAsyncThunk<
    Comment,
    { id: number; payload: CommentPayload },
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
            .addCase(fetchCommentsByPost.pending, (state) => {
                state.postCommentsLoading = true;
                state.error = null;
            })
            .addCase(fetchCommentsByPost.fulfilled, (state, action) => {
                state.postCommentsLoading = false;
                state.postComments = action.payload.results;
            })
            .addCase(fetchCommentsByPost.rejected, (state, action) => {
                state.postCommentsLoading = false;
                state.error = action.payload ?? 'Ошибка загрузки комментариев к статье.';
            })
            .addCase(fetchMyComments.pending, (state) => {
                state.myCommentsLoading = true;
            })
            .addCase(fetchMyComments.fulfilled, (state, action) => {
                state.myCommentsLoading = false;
                state.myComments = action.payload.results;
                state.myCommentsTotalCount = action.payload.count;
            })
            .addCase(fetchMyComments.rejected, (state, action) => {
                state.myCommentsLoading = false;
                state.error = action.payload ?? 'Ошибка загрузки ваших комментариев.';
            })
            .addCase(fetchMyCommentsCount.fulfilled, (state, action) => {
                state.myCommentsTotalCount = action.payload;
            })
            .addCase(createCommentThunk.pending, (state) => {
                state.submitting = true;
                state.error = null;
            })
            .addCase(createCommentThunk.fulfilled, (state, action) => {
                state.submitting = false;
                state.postComments = [...state.postComments, action.payload];
                state.myComments = [action.payload, ...state.myComments];
                state.myCommentsTotalCount += 1;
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
                state.myComments = state.myComments.map((item) =>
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
                const removedMine = state.myComments.some((item) => item.id === action.payload.id);
                state.myComments = state.myComments.filter((item) => item.id !== action.payload.id);
                if (removedMine || state.myCommentsTotalCount > 0) {
                    state.myCommentsTotalCount = Math.max(0, state.myCommentsTotalCount - 1);
                }
            })
            .addCase(deleteCommentThunk.rejected, (state, action) => {
                state.error = action.payload ?? 'Ошибка удаления комментария.';
            })
            .addCase(logoutThunk.fulfilled, (state) => {
                state.myComments = [];
                state.myCommentsTotalCount = 0;
            });
    },
});

export const { clearCommentsError, clearPostComments } = commentsSlice.actions;
export default commentsSlice.reducer;
