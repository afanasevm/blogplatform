import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import commentsReducer from './slices/commentsSlice';
import postsReducer from './slices/postsSlice';
import usersReducer from './slices/usersSlice';

export const store = configureStore({
    reducer: {
        auth: authReducer,
        posts: postsReducer,
        comments: commentsReducer,
        users: usersReducer,
    },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
