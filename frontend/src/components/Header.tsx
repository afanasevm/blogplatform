import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logoutThunk } from '../store/slices/authSlice';
import { getInitials } from '../utils/formatDate';

export function Header() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const currentUser = useAppSelector((state) => state.auth.currentUser);

    const handleLogout = async () => {
        await dispatch(logoutThunk());
        navigate('/');
    };

    return (
        <header className="masthead">
            <div className="container masthead__inner">
                <div className="masthead__left">
                    <Link to="/" className="brand">
                        <span className="brand__mark">B</span>
                        <span className="brand__text">
                            <span className="brand__title">BlogPlatform</span>
                            <span className="brand__subtitle">EDITORIAL JOURNAL</span>
                        </span>
                    </Link>

                    <nav className="nav">
                        <NavLink
                            to="/"
                            end
                            className={({ isActive }) =>
                                `nav__link ${isActive ? 'nav__link--active' : ''}`
                            }
                        >
                            Лента
                        </NavLink>
                        <NavLink
                            to="/my-posts"
                            className={({ isActive }) =>
                                `nav__link ${isActive ? 'nav__link--active' : ''}`
                            }
                        >
                            Мои статьи
                        </NavLink>
                    </nav>
                </div>

                <div className="masthead__right">
                    {currentUser ? (
                        <>
                            <Link to="/posts/create" className="btn btn--primary">
                                + Новая статья
                            </Link>

                            <Link to="/my-posts" className="user-chip">
                                <span className="avatar avatar--forest-mid">
                                    {getInitials(currentUser.username)}
                                </span>
                                <span className="user-chip__name">{currentUser.username}</span>
                            </Link>

                            <button
                                type="button"
                                className="btn btn--outline-light"
                                onClick={handleLogout}
                            >
                                Выйти
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="btn btn--outline-light">
                                Войти
                            </Link>
                            <Link to="/register" className="btn btn--primary">
                                Регистрация
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
