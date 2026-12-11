import { CURRENT_USER, TOPICS } from '../types';

interface SidebarProps {
    searchQuery: string;
    onSearchChange: (value: string) => void;
    selectedTopic: string;
    onTopicChange: (topic: string) => void;
    totalCount: number;
    myPostsCount: number;
    onlyMine: boolean;
    onToggleOnlyMine: (onlyMine: boolean) => void;
    onOpenCreate: () => void;
}

export function Sidebar({
    searchQuery,
    onSearchChange,
    selectedTopic,
    onTopicChange,
    totalCount,
    myPostsCount,
    onlyMine,
    onToggleOnlyMine,
    onOpenCreate,
}: SidebarProps) {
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
            </section>

            <section className="side-card side-card--profile">
                <div className="profile-header">
                    <span className="avatar avatar--lg avatar--forest">{CURRENT_USER.initials}</span>
                    <div>
                        <div className="profile-header__name">{CURRENT_USER.username}</div>
                        <div className="profile-header__email">{CURRENT_USER.email}</div>
                    </div>
                </div>
                <div className="profile-stats">Ваших статей: {myPostsCount}</div>
                <div className="profile-actions">
                    <button
                        type="button"
                        className="btn btn--primary btn--full"
                        onClick={onOpenCreate}
                    >
                        + Написать новую статью
                    </button>
                    <button
                        type="button"
                        className="btn btn--secondary btn--full"
                        onClick={() => onToggleOnlyMine(!onlyMine)}
                    >
                        {onlyMine ? 'Показать всю ленту' : 'Открыть мои публикации'}
                    </button>
                </div>
            </section>

            <section className="side-card side-card--note">
                <h3 className="side-card__title side-card__title--accent">CRUD с mock-сервером</h3>
                <ul className="note-list">
                    <li>GET — загрузка ленты с json-server</li>
                    <li>POST — публикация новой статьи</li>
                    <li>PUT — редактирование своих записей</li>
                    <li>DELETE — удаление своих записей</li>
                </ul>
            </section>
        </aside>
    );
}
