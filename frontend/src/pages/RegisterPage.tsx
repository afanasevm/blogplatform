import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthSplitCover } from '../components/AuthSplitCover';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearAuthError, registerThunk } from '../store/slices/authSlice';

export function RegisterPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { submitting, error: serverError } = useAppSelector((state) => state.auth);

    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirm, setPasswordConfirm] = useState('');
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
        const trimmedEmail = email.trim();

        if (!trimmedUsername || !trimmedEmail || !password || !passwordConfirm) {
            setValidationError('Заполните все обязательные поля.');
            return;
        }
        if (!trimmedEmail.includes('@')) {
            setValidationError('Введите корректный адрес электронной почты.');
            return;
        }
        if (password.length < 8) {
            setValidationError('Пароль должен содержать минимум 8 символов.');
            return;
        }
        if (password !== passwordConfirm) {
            setValidationError('Пароли не совпадают.');
            return;
        }

        setValidationError('');
        const result = await dispatch(
            registerThunk({
                username: trimmedUsername,
                email: trimmedEmail,
                password,
                password_confirm: passwordConfirm,
            })
        );
        if (registerThunk.fulfilled.match(result)) {
            navigate('/');
        }
    };

    const displayError = validationError || serverError;

    return (
        <div className="auth-page">
            <AuthSplitCover>
                <div className="auth-cover__hero">
                    <h1 className="auth-cover__headline">
                        Станьте автором
                        <br />
                        <span>журнала за минуту.</span>
                    </h1>
                    <div className="auth-cover__rule" />

                    <ul className="auth-steps">
                        <li className="auth-steps__item">
                            <span className="auth-steps__num">01</span>
                            <span>Создайте профиль User (username + email)</span>
                        </li>
                        <li className="auth-steps__item">
                            <span className="auth-steps__num">02</span>
                            <span>Публикуйте статьи в нужной рубрике (Post)</span>
                        </li>
                        <li className="auth-steps__item">
                            <span className="auth-steps__num">03</span>
                            <span>Управляйте постами и обсуждайте их (Comment)</span>
                        </li>
                    </ul>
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
                        <h2 className="auth-card__title">Регистрация</h2>
                        <p className="auth-card__subtitle">
                            Заполните данные для создания профиля User
                        </p>

                        <form className="auth-form" onSubmit={handleSubmit}>
                            {displayError && (
                                <div className="alert alert--error alert--compact">
                                    {displayError}
                                </div>
                            )}

                            <label className="field">
                                <span className="field__label">Имя пользователя (username) *</span>
                                <input
                                    type="text"
                                    className="input"
                                    placeholder="Придумайте уникальный логин"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                />
                            </label>

                            <label className="field">
                                <span className="field__label">Электронная почта (email) *</span>
                                <input
                                    type="email"
                                    className="input"
                                    placeholder="name@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </label>

                            <label className="field">
                                <span className="field__label">Пароль (password) *</span>
                                <input
                                    type="password"
                                    className="input"
                                    placeholder="Минимум 8 символов"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </label>

                            <label className="field">
                                <span className="field__label">Подтверждение пароля *</span>
                                <input
                                    type="password"
                                    className="input"
                                    placeholder="Повторите пароль"
                                    value={passwordConfirm}
                                    onChange={(e) => setPasswordConfirm(e.target.value)}
                                />
                            </label>

                            <button
                                type="submit"
                                className="btn btn--primary btn--lg btn--full"
                                disabled={submitting}
                            >
                                {submitting ? 'Регистрация...' : 'Создать аккаунт'}
                            </button>
                        </form>

                        <div className="auth-card__divider" />

                        <p className="auth-card__footer">
                            Уже есть аккаунт? <Link to="/login">Войти</Link>
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
