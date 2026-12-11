import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { MainLayout } from './components/MainLayout';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MyPostsPage } from './pages/MyPostsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PostDetailPage } from './pages/PostDetailPage';
import { PostEditorPage } from './pages/PostEditorPage';
import { RegisterPage } from './pages/RegisterPage';
import { useAppDispatch } from './store/hooks';
import { fetchAllComments } from './store/slices/commentsSlice';
import { fetchPosts } from './store/slices/postsSlice';
import { fetchUsers } from './store/slices/usersSlice';

export function App() {
    const dispatch = useAppDispatch();

    useEffect(() => {
        dispatch(fetchUsers());
        dispatch(fetchPosts());
        dispatch(fetchAllComments());
    }, [dispatch]);

    return (
        <Routes>
            <Route element={<MainLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/posts/create" element={<PostEditorPage />} />
                <Route path="/posts/:id/edit" element={<PostEditorPage />} />
                <Route path="/posts/:id" element={<PostDetailPage />} />
                <Route path="/my-posts" element={<MyPostsPage />} />
                <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
        </Routes>
    );
}

export default App;
