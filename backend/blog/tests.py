from django.contrib.auth.models import User
from django.test import TestCase

from .models import Comment, Post


class BlogModelsTests(TestCase):
    """Unit tests for User, Post, and Comment ORM models and relationships."""

    def setUp(self) -> None:
        self.user_one = User.objects.create_user(
            username='mikhail_dev',
            email='mikhail.dev@example.com',
            password='secure_password_1',
        )
        self.user_two = User.objects.create_user(
            username='anna_frontend',
            email='anna.frontend@example.com',
            password='secure_password_2',
        )
        self.post_one = Post.objects.create(
            title='Настройка Django ORM',
            topic='#Django',
            content='Связи ForeignKey и миграции.',
            author=self.user_one,
        )
        self.post_two = Post.objects.create(
            title='Redux Toolkit в проекте',
            topic='#React',
            content='Хранение состояния приложения.',
            author=self.user_two,
        )
        self.comment_one = Comment.objects.create(
            post=self.post_one,
            author=self.user_two,
            text='Полезный материал!',
        )

    def test_model_field_limits_and_timestamps(self) -> None:
        self.assertEqual(Post._meta.get_field('title').max_length, 150)
        self.assertEqual(Post._meta.get_field('topic').max_length, 100)
        self.assertIsNotNone(self.post_one.created_at)
        self.assertIsNotNone(self.post_one.updated_at)
        self.assertIsNotNone(self.comment_one.created_at)
        self.assertIsNotNone(self.comment_one.updated_at)

    def test_model_str_and_ordering(self) -> None:
        self.assertEqual(str(self.post_one), 'Настройка Django ORM')
        self.assertEqual(
            str(self.comment_one),
            f'Комментарий #{self.comment_one.pk} от anna_frontend',
        )
        posts = list(Post.objects.all())
        self.assertEqual(posts, [self.post_two, self.post_one])

    def test_cascade_delete_post_removes_comments(self) -> None:
        self.post_one.delete()
        self.assertFalse(Comment.objects.filter(id=self.comment_one.id).exists())

    def test_cascade_delete_user_removes_posts_and_comments(self) -> None:
        self.user_two.delete()
        self.assertFalse(Post.objects.filter(id=self.post_two.id).exists())
        self.assertFalse(Comment.objects.filter(id=self.comment_one.id).exists())
