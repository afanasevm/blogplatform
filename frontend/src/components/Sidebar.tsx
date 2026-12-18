import { Link } from 'react-router-dom';
import { TOPICS, User } from '../types';
import { getInitials } from '../utils/formatDate';

interface SidebarProps {
    searchQuery: string;
    onSearchChange: (value: string) => void;
    selectedTopic: string;
    onTopicChange: (topic: string) => void;
    totalCount: number;
    authorsCount: number;
    currentUser: User | null;
    myPostsCount: number;
    myCommentsCount: number;
}

export function Sidebar({
    searchQuery,
    onSearchChange,
    selectedTopic,
    onTopicChange,
    totalCount,
    authorsCount,
    currentUser,
    myPostsCount,
    myCommentsCount,
}: SidebarProps) {
    const filterLabel = selectedTopic === 'ALL' ? 'все статьи' : selectedTopic;

    return (
        <aside className="sidebar">
            <section className="side-card">
                <h3 className="side-card__title">Поиск по журналу</h3>
                <input
                    type="text"
                    className="input"
                    placeholder="Заголовок, тема или автор..."
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                />
                <p className="side-card__hint">Найдено публикаций: {totalCount}</p>
            </section>

            <section className="side-card">
                <h3 className="side-card__title">Рубрики (topic)</h3>
                <div className="topics-wrap">
                    <button
                        type="button"
                        className={`topic-btn ${selectedTopic === 'ALL' ? 'topic-btn--active' : ''}`}
                        onClick={() => onTopicChange('ALL')}
                    >
                        Все рубрики
                    </button>
                    {TOPICS.map((topic) => (
                        <button
                            key={topic}
                            type="button"
                            className={`topic-btn ${selectedTopic === topic ? 'topic-btn--active' : ''}`}
                            onClick={() => onTopicChange(topic)}
                        >
                            {topic}
                        </button>
                    ))}
                </div>
                <div className="side-card__meta-list">
                    <p className="side-card__hint">
                        Активный фильтр: {filterLabel} ({totalCount})
                    </p>
                    <p className="side-card__subhint">Всего авторов в журнале: {authorsCount}</p>
                </div>
            </section>

            {currentUser ? (
                <section className="side-card side-card--profile">
                    <div className="profile-header profile-header--tinted">
                        <span className="avatar avatar--lg avatar--forest">
                            {getInitials(currentUser.username)}
                        </span>
                        <div>
                            <div className="profile-header__name">{currentUser.username}</div>
                            {currentUser.email && (
                                <div className="profile-header__email">{currentUser.email}</div>
                            )}
                        </div>
                    </div>
                    <div className="profile-stats">
                        Ваших статей: {myPostsCount} • Комментариев: {myCommentsCount}
                    </div>
                    <div className="profile-actions">
                        <Link to="/posts/create" className="btn btn--primary btn--full">
                            + Написать новую статью
                        </Link>
                        <Link to="/my-posts" className="btn btn--secondary btn--full">
                            Открыть мои публикации
                        </Link>
                    </div>
                </section>
            ) : (
                <section className="side-card">
                    <h3 className="side-card__title">Профиль автора</h3>
                    <p className="side-card__guest-text">
                        Вы просматриваете журнал как гость. Войдите, чтобы публиковать статьи и
                        комментарии.
                    </p>
                    <div className="profile-actions">
                        <Link to="/login" className="btn btn--primary btn--full">
                            Войти в аккаунт
                        </Link>
                        <Link to="/register" className="btn btn--secondary btn--full">
                            Зарегистрироваться
                        </Link>
                    </div>
                </section>
            )}

            <section className="side-card side-card--note">
                <h3 className="side-card__title side-card__title--accent">Права доступа (CRUD)</h3>
                <ul className="note-list">
                    <li>Читать ленту могут все гости</li>
                    <li>Публиковать — после входа в аккаунт</li>
                    <li>Править / удалять — только автор</li>
                </ul>
                <p className="note-sub">проверка author == request.user</p>
            </section>
        </aside>
    );
}
