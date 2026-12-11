import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { getUsers } from '../../api/usersApi';
import { User } from '../../types';

interface UsersState {
    items: User[];
    loading: boolean;
    error: string | null;
}

const initialState: UsersState = {
    items: [],
    loading: false,
    error: null,
};

export const fetchUsers = createAsyncThunk<User[], void, { rejectValue: string }>(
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

const usersSlice = createSlice({
    name: 'users',
    initialState,
    reducers: {
        upsertLocalUser(state, action: PayloadAction<User>) {
            const exists = state.items.some(
                (user) => user.username.toLowerCase() === action.payload.username.toLowerCase()
            );
            if (!exists) {
                state.items.push(action.payload);
            }
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchUsers.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchUsers.fulfilled, (state, action) => {
                state.loading = false;
                state.items = action.payload;
            })
            .addCase(fetchUsers.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload ?? 'Ошибка загрузки пользователей.';
            });
    },
});

export const { upsertLocalUser } = usersSlice.actions;
export default usersSlice.reducer;
