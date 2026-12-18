import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { fetchCurrentUser, login, logout, register } from '../../api/authApi';
import { LoginPayload, RegisterPayload, User } from '../../types';

interface AuthState {
    currentUser: User | null;
    authChecked: boolean;
    submitting: boolean;
    error: string | null;
}

const initialState: AuthState = {
    currentUser: null,
    authChecked: false,
    submitting: false,
    error: null,
};

export const fetchCurrentUserThunk = createAsyncThunk<User | null, void, { rejectValue: string }>(
    'auth/fetchCurrentUser',
    async (_, { rejectWithValue }) => {
        try {
            return await fetchCurrentUser();
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось проверить текущую сессию.'
            );
        }
    }
);

export const loginThunk = createAsyncThunk<User, LoginPayload, { rejectValue: string }>(
    'auth/login',
    async (payload, { rejectWithValue }) => {
        try {
            return await login(payload);
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось выполнить вход.'
            );
        }
    }
);

export const registerThunk = createAsyncThunk<User, RegisterPayload, { rejectValue: string }>(
    'auth/register',
    async (payload, { rejectWithValue }) => {
        try {
            return await register(payload);
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось зарегистрироваться.'
            );
        }
    }
);

export const logoutThunk = createAsyncThunk<void, void, { rejectValue: string }>(
    'auth/logout',
    async (_, { rejectWithValue }) => {
        try {
            await logout();
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось выйти из аккаунта.'
            );
        }
    }
);

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        clearAuthError(state) {
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchCurrentUserThunk.fulfilled, (state, action) => {
                state.currentUser = action.payload;
                state.authChecked = true;
            })
            .addCase(fetchCurrentUserThunk.rejected, (state) => {
                state.currentUser = null;
                state.authChecked = true;
            })
            .addCase(loginThunk.pending, (state) => {
                state.submitting = true;
                state.error = null;
            })
            .addCase(loginThunk.fulfilled, (state, action) => {
                state.submitting = false;
                state.currentUser = action.payload;
                state.authChecked = true;
            })
            .addCase(loginThunk.rejected, (state, action) => {
                state.submitting = false;
                state.error = action.payload ?? 'Ошибка входа.';
            })
            .addCase(registerThunk.pending, (state) => {
                state.submitting = true;
                state.error = null;
            })
            .addCase(registerThunk.fulfilled, (state, action) => {
                state.submitting = false;
                state.currentUser = action.payload;
                state.authChecked = true;
            })
            .addCase(registerThunk.rejected, (state, action) => {
                state.submitting = false;
                state.error = action.payload ?? 'Ошибка регистрации.';
            })
            .addCase(logoutThunk.fulfilled, (state) => {
                state.currentUser = null;
                state.error = null;
            })
            .addCase(logoutThunk.rejected, (state) => {
                state.currentUser = null;
            });
    },
});

export const { clearAuthError } = authSlice.actions;
export default authSlice.reducer;
