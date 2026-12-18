import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getUsers } from '../../api/usersApi';
import { PaginatedResponse, User } from '../../types';
import { loginThunk, registerThunk } from './authSlice';

interface UsersState {
    items: User[];
    totalCount: number;
    loading: boolean;
    error: string | null;
}

const initialState: UsersState = {
    items: [],
    totalCount: 0,
    loading: false,
    error: null,
};

export const fetchUsers = createAsyncThunk<PaginatedResponse<User>, void, { rejectValue: string }>(
    'users/fetchUsers',
    async (_, { rejectWithValue }) => {
        try {
            return await getUsers();
        } catch (err) {
            return rejectWithValue(
                err instanceof Error ? err.message : 'Не удалось загрузить список пользователей.'
            );
        }
    }
);

function addUserIfMissing(state: UsersState, user: User): void {
    const exists = state.items.some((item) => item.id === user.id);
    if (!exists) {
        state.items.push(user);
        state.totalCount = Math.max(state.totalCount + 1, state.items.length);
    }
}

const usersSlice = createSlice({
    name: 'users',
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchUsers.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchUsers.fulfilled, (state, action) => {
                state.loading = false;
                state.items = action.payload.results;
                state.totalCount = action.payload.count;
            })
            .addCase(fetchUsers.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload ?? 'Ошибка загрузки пользователей.';
            })
            .addCase(registerThunk.fulfilled, (state, action) => {
                addUserIfMissing(state, action.payload);
            })
            .addCase(loginThunk.fulfilled, (state, action) => {
                addUserIfMissing(state, action.payload);
            });
    },
});

export default usersSlice.reducer;
