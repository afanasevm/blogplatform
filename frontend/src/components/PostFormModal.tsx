import { FormEvent, useEffect, useState } from 'react';
import { Post, TOPICS } from '../types';

interface PostFormModalProps {
    isOpen: boolean;
    editingPost: Post | null;
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (data: { title: string; topic: string; content: string }) => Promise<void>;
}

export function PostFormModal({
    isOpen,
    editingPost,
    isSubmitting,
    onClose,
    onSubmit,
}: PostFormModalProps) {
    const [title, setTitle] = useState('');
    const [topic, setTopic] = useState<string>(TOPICS[0]);
    const [content, setContent] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (editingPost) {
            setTitle(editingPost.title);
            setTopic(editingPost.topic);
            setContent(editingPost.content);
        } else {
            setTitle('');
            setTopic(TOPICS[0]);
            setContent('');
        }
        setError('');
    }, [editingPost, isOpen]);

    if (!isOpen) {
        return null;
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !content.trim()) {
            setError('Заполните заголовок и текст статьи.');
            return;
        }
        setError('');
        await onSubmit({
            title: title.trim(),
            topic: topic.trim() || '#Backend',
            content: content.trim(),
        });
    };

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal__header">
                    <h2 className="modal__title">
                        {editingPost ? 'Редактирование статьи' : 'Новая публикация'}
                    </h2>
                    <button type="button" className="modal__close" onClick={onClose}>
                        ×
                    </button>
                </div>

                <form className="modal__form" onSubmit={handleSubmit}>
                    {error && <div className="alert alert--error">{error}</div>}

                    <label className="field">
                        <span className="field__label">Заголовок статьи (title) *</span>
                        <input
                            type="text"
                            className="input"
                            maxLength={150}
                            placeholder="Например: Как подключить React к Django REST Framework"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </label>

                    <div className="field">
                        <span className="field__label">Рубрика (topic) *</span>
                        <div className="topics-wrap">
                            {TOPICS.map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    className={`topic-btn ${topic === t ? 'topic-btn--active' : ''}`}
                                    onClick={() => setTopic(t)}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>

                    <label className="field">
                        <span className="field__label">Текст статьи (content) *</span>
                        <textarea
                            className="textarea"
                            rows={7}
                            placeholder="Напишите основной текст публикации..."
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                        />
                    </label>

                    <div className="modal__footer">
                        <button type="button" className="btn btn--secondary" onClick={onClose}>
                            Отмена
                        </button>
                        <button
                            type="submit"
                            className="btn btn--primary"
                            disabled={isSubmitting}
                        >
                            {isSubmitting
                                ? 'Сохранение...'
                                : editingPost
                                  ? 'Сохранить изменения'
                                  : 'Опубликовать статью'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
