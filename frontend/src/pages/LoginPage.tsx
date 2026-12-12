import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthSplitCover } from '../components/AuthSplitCover';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loginSuccess } from '../store/slices/authSlice';

export function LoginPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const users = useAppSelector((state) => state.users.items);

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        const trimmedUsername = username.trim();
        if (!trimmedUsername || !password.trim()) {
            setError('Введите имя пользователя и пароль.');
            return;
        }

        setError('');
        const existingUser = users.find(
            (user) => user.username.toLowerCase() === trimmedUsername.toLowerCase()
        );

        dispatch(
            loginSuccess(
                existingUser ?? {
                    id: Date.now(),
                    username: trimmedUsername,
                    email: `${trimmedUsername}@example.com`,
                    date_joined: new Date().toISOString(),
                }
            )
        );
        navigate('/');
    };

    const handleQuickDemoSelect = (demoUsername: string) => {
        setUsername(demoUsername);
        setPassword('demo12345');
        setError('');
    };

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
                            {error && (
                                <div className="alert alert--error alert--compact">{error}</div>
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
                                    <span className="demo-users__label">Быстрый выбор автора:</span>
                                    <div className="demo-users__list">
                                        {users.map((user) => (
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

                            <button type="submit" className="btn btn--primary btn--lg btn--full">
                                Войти в аккаунт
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
