import { CURRENT_USER, Post } from '../types';
import { formatDate, getInitials } from '../utils/formatDate';

interface ReadPostModalProps {
    post: Post | null;
    onClose: () => void;
    onEdit: (post: Post) => void;
    onDelete: (id: number) => void;
}

export function ReadPostModal({ post, onClose, onEdit, onDelete }: ReadPostModalProps) {
    if (!post) {
        return null;
    }

    const isOwner = post.author === CURRENT_USER.username;

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal modal--wide" onClick={(e) => e.stopPropagation()}>
                <div className="modal__header">
                    <span className="pill pill--forest">{post.topic}</span>
                    <button type="button" className="modal__close" onClick={onClose}>
                        ×
                    </button>
                </div>

                <div className="read-modal__body">
                    <h2 className="read-modal__title">{post.title}</h2>
                    <div className="read-modal__meta">
                        <span className="avatar avatar--sm avatar--forest">
                            {getInitials(post.author)}
                        </span>
                        <span>
                            <strong>{post.author}</strong> • Опубликовано {formatDate(post.created_at)}
                            {post.updated_at !== post.created_at &&
                                ` • Обновлено ${formatDate(post.updated_at)}`}
                        </span>
                    </div>

                    <div className="read-modal__content">
                        {post.content.split('\n').map((paragraph, idx) =>
                            paragraph.trim() ? <p key={idx}>{paragraph}</p> : null
                        )}
                    </div>
                </div>

                <div className="modal__footer">
                    {isOwner ? (
                        <div className="read-modal__owner-btns">
                            <button
                                type="button"
                                className="btn btn--secondary"
                                onClick={() => {
                                    onClose();
                                    onEdit(post);
                                }}
                            >
                                Редактировать
                            </button>
                            <button
                                type="button"
                                className="btn btn--danger"
                                onClick={() => {
                                    onClose();
                                    onDelete(post.id);
                                }}
                            >
                                Удалить
                            </button>
                        </div>
                    ) : (
                        <span />
                    )}
                    <button type="button" className="btn btn--forest" onClick={onClose}>
                        Закрыть
                    </button>
                </div>
            </div>
        </div>
    );
}
