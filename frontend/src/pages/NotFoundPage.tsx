import { Link } from 'react-router-dom';

export function NotFoundPage() {
    return (
        <main className="container page-content">
            <div className="state-box">
                <h1 className="state-box__title">Страница не найдена (404)</h1>
                <p>Запрошенный адрес отсутствует в журнале BlogPlatform.</p>
                <Link to="/" className="btn btn--primary">
                    Вернуться на главную
                </Link>
            </div>
        </main>
    );
}
