import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { DEFAULT_USER, User } from '../../types';
import { fetchUsers } from './usersSlice';

const AUTH_USER_STORAGE_KEY = 'blogplatform_auth_user';
const AUTH_LOGGED_OUT_KEY = 'blogplatform_logged_out';

function loadInitialUser(): User | null {
    try {
        if (localStorage.getItem(AUTH_LOGGED_OUT_KEY) === 'true') {
            return null;
        }
        const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw) as Partial<User>;
            if (parsed.username && parsed.email && parsed.date_joined) {
                return {
                    id: typeof parsed.id === 'number' ? parsed.id : DEFAULT_USER.id,
                    username: parsed.username,
                    email: parsed.email,
                    date_joined: parsed.date_joined,
                };
            }
        }
    } catch {
        // Ignore storage errors and fall back to default demo user
    }
    return DEFAULT_USER;
}

function persistUser(user: User | null): void {
    try {
        if (user) {
            localStorage.removeItem(AUTH_LOGGED_OUT_KEY);
            localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
        } else {
            localStorage.setItem(AUTH_LOGGED_OUT_KEY, 'true');
            localStorage.removeItem(AUTH_USER_STORAGE_KEY);
        }
    } catch {
        // Ignore storage errors in restricted environments
    }
}

interface AuthState {
    currentUser: User | null;
}

const initialState: AuthState = {
    currentUser: loadInitialUser(),
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        loginSuccess(state, action: PayloadAction<User>) {
            state.currentUser = action.payload;
            persistUser(action.payload);
        },
        logout(state) {
            state.currentUser = null;
            persistUser(null);
        },
    },
    extraReducers: (builder) => {
        builder.addCase(fetchUsers.fulfilled, (state, action) => {
            if (!state.currentUser) {
                return;
            }
            const matched = action.payload.find(
                (user) => user.username.toLowerCase() === state.currentUser?.username.toLowerCase()
            );
            if (matched) {
                state.currentUser = matched;
                persistUser(matched);
            }
        });
    },
});

export const { loginSuccess, logout } = authSlice.actions;
export default authSlice.reducer;
