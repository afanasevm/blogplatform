import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthSplitCover } from '../components/AuthSplitCover';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearAuthError, loginThunk } from '../store/slices/authSlice';

export function LoginPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const users = useAppSelector((state) => state.users.items);
    const { submitting, error: serverError } = useAppSelector((state) => state.auth);

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [validationError, setValidationError] = useState('');

    useEffect(() => {
        dispatch(clearAuthError());
        return () => {
            dispatch(clearAuthError());
        };
    }, [dispatch]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const trimmedUsername = username.trim();
        if (!trimmedUsername || !password) {
            setValidationError('Введите имя пользователя и пароль.');
            return;
        }

        setValidationError('');
        const result = await dispatch(
            loginThunk({
                username: trimmedUsername,
                password,
            })
        );
        if (loginThunk.fulfilled.match(result)) {
            navigate('/');
        }
    };

    const handleQuickDemoSelect = (demoUsername: string) => {
        setUsername(demoUsername);
        setPassword('blogpass123');
        setValidationError('');
        dispatch(clearAuthError());
    };

    const displayError = validationError || serverError;

    return (
        <div className="auth-page">
            <AuthSplitCover>
                <div className="auth-cover__hero">
                    <h1 className="auth-cover__headline">
                        Платформа для
                        <br />
                        технических статей
                        <br />
                        <span>и обсуждений.</span>
                    </h1>
                    <div className="auth-cover__rule" />
                    <p className="auth-cover__lead">
                        Публикуйте разборы по Frontend, Backend и DevOps, редактируйте свои записи и
                        участвуйте в дискуссиях.
                    </p>
                </div>

                <div className="auth-cover__callout">
                    <div className="auth-cover__callout-title">Django Auth + REST API</div>
                    <p className="auth-cover__callout-text">
                        Безопасная авторизация, проверка прав автора и полный CRUD для сущностей
                        Post и Comment.
                    </p>
                </div>
            </AuthSplitCover>

            <section className="auth-main">
                <div className="auth-main__top">
                    <Link to="/" className="back-link">
                        ← Вернуться к ленте
                    </Link>
                </div>

                <div className="auth-main__center">
                    <div className="auth-card">
                        <h2 className="auth-card__title">С возвращением</h2>
                        <p className="auth-card__subtitle">
                            Введите данные аккаунта User для входа
                        </p>

                        <form className="auth-form" onSubmit={handleSubmit}>
                            {displayError && (
                                <div className="alert alert--error alert--compact">
                                    {displayError}
                                </div>
                            )}

                            <label className="field">
                                <span className="field__label">Имя пользователя (username)</span>
                                <input
                                    type="text"
                                    className="input input--lg"
                                    placeholder="mikhail_dev"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                />
                            </label>

                            <label className="field">
                                <span className="field__label">Пароль (password)</span>
                                <input
                                    type="password"
                                    className="input input--lg"
                                    placeholder="••••••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </label>

                            {users.length > 0 && (
                                <div className="demo-users">
                                    <span className="demo-users__label">
                                        Тестовые авторы (пароль: blogpass123):
                                    </span>
                                    <div className="demo-users__list">
                                        {users.slice(0, 4).map((user) => (
                                            <button
                                                key={user.id}
                                                type="button"
                                                className="topic-btn"
                                                onClick={() => handleQuickDemoSelect(user.username)}
                                            >
                                                {user.username}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <button
                                type="submit"
                                className="btn btn--primary btn--lg btn--full"
                                disabled={submitting}
                            >
                                {submitting ? 'Вход...' : 'Войти в аккаунт'}
                            </button>
                        </form>

                        <div className="auth-card__divider" />

                        <p className="auth-card__footer">
                            Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
