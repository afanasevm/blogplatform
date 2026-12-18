import { FormEvent, useState } from 'react';
import { Comment } from '../types';
import { formatDateTime, getInitials } from '../utils/formatDate';

interface CommentCardProps {
    comment: Comment;
    isOwner: boolean;
    isSubmitting: boolean;
    onUpdate: (comment: Comment, text: string) => Promise<boolean>;
    onDelete: (id: number) => void;
}

export function CommentCard({
    comment,
    isOwner,
    isSubmitting,
    onUpdate,
    onDelete,
}: CommentCardProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [draftText, setDraftText] = useState(comment.text);
    const [validationError, setValidationError] = useState('');

    const handleStartEdit = () => {
        setDraftText(comment.text);
        setValidationError('');
        setIsEditing(true);
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        const trimmed = draftText.trim();
        if (!trimmed) {
            setValidationError('Комментарий не может быть пустым.');
            return;
        }
        setValidationError('');
        const ok = await onUpdate(comment, trimmed);
        if (ok) {
            setIsEditing(false);
        }
    };

    const isEdited = Boolean(
        comment.updated_at && comment.updated_at.slice(0, 19) !== comment.created_at.slice(0, 19)
    );

    return (
        <article className={`comment-card ${isOwner ? 'comment-card--owner' : ''}`}>
            <div className="comment-card__header">
                <div className="comment-card__author">
                    <span
                        className={`avatar avatar--sm ${isOwner ? 'avatar--accent' : 'avatar--forest'}`}
                    >
                        {getInitials(comment.author_username)}
                    </span>
                    <span className="comment-card__author-name">{comment.author_username}</span>
                    <span className="comment-card__date">
                        • {formatDateTime(comment.created_at)}
                        {isEdited && ' • изменено'}
                    </span>
                </div>

                {isOwner && !isEditing && (
                    <div className="comment-card__controls">
                        <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={handleStartEdit}
                        >
                            Изменить
                        </button>
                        <button
                            type="button"
                            className="btn btn--danger btn--sm"
                            onClick={() => onDelete(comment.id)}
                        >
                            Удалить
                        </button>
                    </div>
                )}
            </div>

            {isEditing ? (
                <form className="comment-card__edit-form" onSubmit={handleSave}>
                    {validationError && (
                        <div className="alert alert--error alert--compact">{validationError}</div>
                    )}
                    <textarea
                        className="textarea"
                        rows={3}
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                    />
                    <div className="comment-card__edit-actions">
                        <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={() => {
                                setIsEditing(false);
                                setValidationError('');
                            }}
                        >
                            Отмена
                        </button>
                        <button
                            type="submit"
                            className="btn btn--primary btn--sm"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Сохранение...' : 'Сохранить'}
                        </button>
                    </div>
                </form>
            ) : (
                <div className="comment-card__body">
                    {comment.text
                        .split('\n')
                        .map((line, index) => (line.trim() ? <p key={index}>{line}</p> : null))}
                </div>
            )}
        </article>
    );
}
