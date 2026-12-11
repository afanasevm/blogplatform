import { CURRENT_USER } from '../types';

interface HeaderProps {
    onlyMine: boolean;
    onToggleOnlyMine: (onlyMine: boolean) => void;
    onOpenCreate: () => void;
}

export function Header({ onlyMine, onToggleOnlyMine, onOpenCreate }: HeaderProps) {
    return (
        <header className="masthead">
            <div className="container masthead__inner">
                <div className="masthead__left">
                    <button
                        type="button"
                        className="brand"
                        onClick={() => onToggleOnlyMine(false)}
                    >
                        <span className="brand__mark">B</span>
                        <span className="brand__text">
                            <span className="brand__title">BlogPlatform</span>
                            <span className="brand__subtitle">EDITORIAL JOURNAL</span>
                        </span>
                    </button>

                    <nav className="nav">
                        <button
                            type="button"
                            className={`nav__link ${!onlyMine ? 'nav__link--active' : ''}`}
                            onClick={() => onToggleOnlyMine(false)}
                        >
                            Лента
                        </button>
                        <button
                            type="button"
                            className={`nav__link ${onlyMine ? 'nav__link--active' : ''}`}
                            onClick={() => onToggleOnlyMine(true)}
                        >
                            Мои статьи
                        </button>
                    </nav>
                </div>

                <div className="masthead__right">
                    <button
                        type="button"
                        className="btn btn--primary"
                        onClick={onOpenCreate}
                    >
                        + Новая статья
                    </button>

                    <div className="user-chip">
                        <span className="avatar avatar--forest-mid">{CURRENT_USER.initials}</span>
                        <span className="user-chip__name">{CURRENT_USER.username}</span>
                    </div>
                </div>
            </div>
        </header>
    );
}
