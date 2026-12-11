import { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface AuthSplitCoverProps {
    children: ReactNode;
}

export function AuthSplitCover({ children }: AuthSplitCoverProps) {
    return (
        <aside className="auth-cover">
            <Link to="/" className="brand brand--lg">
                <span className="brand__mark brand__mark--lg">B</span>
                <span className="brand__text">
                    <span className="brand__title brand__title--lg">BlogPlatform</span>
                    <span className="brand__subtitle brand__subtitle--lg">EDITORIAL JOURNAL</span>
                </span>
            </Link>

            <div className="auth-cover__content">{children}</div>
        </aside>
    );
}
