import tempfile
from pathlib import Path

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Comment, Post


class _BlogFixtureMixin:
    """Shared sample Users, Posts, and Comment fixture for model and API tests."""

    def setUp(self) -> None:
        super().setUp()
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
            title='Настройка Django REST Framework',
            topic='#Backend',
            content='Подключаем ModelViewSet и DefaultRouter.',
            author=self.user_one,
        )
        self.post_two = Post.objects.create(
            title='Redux Toolkit и REST API',
            topic='#React',
            content='Используем createSlice и createAsyncThunk.',
            author=self.user_two,
        )
        self.comment_one = Comment.objects.create(
            post=self.post_one,
            author=self.user_two,
            text='Отличная статья!',
        )


class BlogModelsTests(_BlogFixtureMixin, TestCase):
    """Unit tests for User, Post, and Comment ORM models and relationships."""

    def test_model_field_limits_and_timestamps(self) -> None:
        self.assertEqual(Post._meta.get_field('title').max_length, 150)
        self.assertEqual(Post._meta.get_field('topic').max_length, 100)
        self.assertIsNotNone(self.post_one.created_at)
        self.assertIsNotNone(self.post_one.updated_at)
        self.assertIsNotNone(self.comment_one.created_at)
        self.assertIsNotNone(self.comment_one.updated_at)

    def test_model_str_and_ordering(self) -> None:
        self.assertEqual(str(self.post_one), 'Настройка Django REST Framework')
        self.assertEqual(
            str(self.comment_one),
            f'Комментарий #{self.comment_one.pk} от anna_frontend',
        )
        self.assertEqual(list(Post.objects.all()), [self.post_two, self.post_one])

    def test_cascade_delete_post_removes_comments(self) -> None:
        self.post_one.delete()
        self.assertFalse(Comment.objects.filter(id=self.comment_one.id).exists())

    def test_cascade_delete_user_removes_posts_and_comments(self) -> None:
        self.user_two.delete()
        self.assertFalse(Post.objects.filter(id=self.post_two.id).exists())
        self.assertFalse(Comment.objects.filter(id=self.comment_one.id).exists())


class BlogAPITests(_BlogFixtureMixin, APITestCase):
    """Integration tests for Auth, Permissions, Users, Posts, and Comments API."""

    def test_auth_register_login_me_and_logout_flow(self) -> None:
        mismatch_res = self.client.post(
            '/api/auth/register/',
            {
                'username': 'new_author',
                'email': 'new@example.com',
                'password': 'strong_password_123',
                'password_confirm': 'different_password',
            },
            format='json',
        )
        self.assertEqual(mismatch_res.status_code, status.HTTP_400_BAD_REQUEST)

        reg_res = self.client.post(
            '/api/auth/register/',
            {
                'username': 'new_author',
                'email': 'new@example.com',
                'password': 'strong_password_123',
                'password_confirm': 'strong_password_123',
            },
            format='json',
        )
        self.assertEqual(reg_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reg_res.data['username'], 'new_author')

        me_res = self.client.get('/api/auth/me/')
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['email'], 'new@example.com')

        logout_res = self.client.post('/api/auth/logout/')
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        me_after_logout = self.client.get('/api/auth/me/')
        self.assertEqual(me_after_logout.status_code, status.HTTP_403_FORBIDDEN)

        bad_login = self.client.post(
            '/api/auth/login/',
            {'username': 'mikhail_dev', 'password': 'wrong_password'},
            format='json',
        )
        self.assertEqual(bad_login.status_code, status.HTTP_400_BAD_REQUEST)

        ok_login = self.client.post(
            '/api/auth/login/',
            {'username': 'mikhail_dev', 'password': 'secure_password_1'},
            format='json',
        )
        self.assertEqual(ok_login.status_code, status.HTTP_200_OK)
        self.assertEqual(ok_login.data['username'], 'mikhail_dev')

    def test_guest_cannot_write_posts_or_comments(self) -> None:
        self.assertEqual(self.client.get('/api/posts/').status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get('/api/comments/').status_code, status.HTTP_200_OK)

        post_res = self.client.post(
            '/api/posts/',
            {'title': 'Гость', 'topic': '#Backend', 'content': 'Нельзя'},
            format='json',
        )
        self.assertEqual(post_res.status_code, status.HTTP_403_FORBIDDEN)

        comment_res = self.client.post(
            '/api/comments/',
            {'post': self.post_one.id, 'text': 'Нельзя'},
            format='json',
        )
        self.assertEqual(comment_res.status_code, status.HTTP_403_FORBIDDEN)

        self.assertEqual(
            self.client.delete(f'/api/posts/{self.post_one.id}/').status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_only_author_can_edit_or_delete_posts_and_comments(self) -> None:
        self.client.force_authenticate(user=self.user_one)

        # Even if another author ID is passed, server assigns request.user
        create_res = self.client.post(
            '/api/posts/',
            {
                'title': 'Новая статья про авторизацию',
                'topic': '#Django',
                'content': 'Тестируем IsAuthorOrReadOnly.',
                'author': self.user_two.id,
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        created_id = create_res.data['id']
        self.assertEqual(create_res.data['author'], self.user_one.id)
        self.assertEqual(create_res.data['author_username'], 'mikhail_dev')

        # user_one cannot modify user_two's post or comment
        forbidden_post_edit = self.client.put(
            f'/api/posts/{self.post_two.id}/',
            {'title': 'Чужой пост', 'topic': '#React', 'content': 'Запрещено'},
            format='json',
        )
        self.assertEqual(forbidden_post_edit.status_code, status.HTTP_403_FORBIDDEN)

        forbidden_comment_delete = self.client.delete(f'/api/comments/{self.comment_one.id}/')
        self.assertEqual(forbidden_comment_delete.status_code, status.HTTP_403_FORBIDDEN)

        # user_one can edit and delete their own post
        own_update = self.client.put(
            f'/api/posts/{created_id}/',
            {
                'title': 'Обновленная статья',
                'topic': '#Backend',
                'content': 'Обновленный текст.',
            },
            format='json',
        )
        self.assertEqual(own_update.status_code, status.HTTP_200_OK)
        self.assertEqual(own_update.data['title'], 'Обновленная статья')

        own_delete = self.client.delete(f'/api/posts/{created_id}/')
        self.assertEqual(own_delete.status_code, status.HTTP_204_NO_CONTENT)

    def test_posts_filtering_exclude_and_pagination(self) -> None:
        list_res = self.client.get('/api/posts/?page=1&page_size=1')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data['count'], 2)
        self.assertEqual(list_res.data['results'][0]['id'], self.post_two.id)

        excluded_res = self.client.get('/api/posts/', {'exclude': self.post_two.id})
        self.assertEqual(excluded_res.data['count'], 1)
        self.assertEqual(excluded_res.data['results'][0]['id'], self.post_one.id)

        by_topic = self.client.get('/api/posts/', {'topic': '#Backend'})
        self.assertEqual(by_topic.data['count'], 1)
        self.assertEqual(by_topic.data['results'][0]['id'], self.post_one.id)

        by_author_name = self.client.get('/api/posts/', {'author': 'mikhail_dev'})
        self.assertEqual(by_author_name.data['count'], 1)
        self.assertEqual(by_author_name.data['results'][0]['id'], self.post_one.id)

        by_search = self.client.get('/api/posts/', {'search': 'createAsyncThunk'})
        self.assertEqual(by_search.data['count'], 1)
        self.assertEqual(by_search.data['results'][0]['id'], self.post_two.id)

    def test_comments_crud_and_permissions(self) -> None:
        self.client.force_authenticate(user=self.user_one)

        create_res = self.client.post(
            '/api/comments/',
            {'post': self.post_two.id, 'text': 'Полезный разбор Redux.'},
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(create_res.data['author'], self.user_one.id)
        comment_id = create_res.data['id']

        put_res = self.client.put(
            f'/api/comments/{comment_id}/',
            {'post': self.post_two.id, 'text': 'Обновленный комментарий.'},
            format='json',
        )
        self.assertEqual(put_res.status_code, status.HTTP_200_OK)
        self.assertEqual(put_res.data['text'], 'Обновленный комментарий.')

        list_desc = self.client.get('/api/comments/', {'ordering': '-created_at'})
        self.assertEqual(list_desc.status_code, status.HTTP_200_OK)
        self.assertEqual(list_desc.data['results'][0]['id'], comment_id)

        delete_res = self.client.delete(f'/api/comments/{comment_id}/')
        self.assertEqual(delete_res.status_code, status.HTTP_204_NO_CONTENT)

    def test_public_users_endpoint_is_readonly_and_private(self) -> None:
        list_res = self.client.get('/api/users/', {'username': 'mikhail_dev'})
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data['count'], 1)
        self.assertNotIn('password', list_res.data['results'][0])
        self.assertNotIn('email', list_res.data['results'][0])

        create_res = self.client.post(
            '/api/users/',
            {'username': 'hack', 'email': 'h@example.com', 'password': 'password123'},
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

    def test_cors_and_csrf_endpoints(self) -> None:
        csrf_res = self.client.get('/api/auth/csrf/')
        self.assertEqual(csrf_res.status_code, status.HTTP_200_OK)
        self.assertIn('csrfToken', csrf_res.data)
        self.assertIn('csrftoken', csrf_res.cookies)

        cors_res = self.client.get('/api/posts/', HTTP_ORIGIN='http://localhost:3000')
        self.assertEqual(cors_res.status_code, status.HTTP_200_OK)
        self.assertEqual(cors_res['Access-Control-Allow-Origin'], 'http://localhost:3000')
        self.assertEqual(cors_res['Access-Control-Allow-Credentials'], 'true')

    def test_spa_fallback_serves_index_or_503_and_sets_csrf(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir:
            index_file = Path(tmp_dir) / 'index.html'
            index_file.write_text('<html><body>BlogPlatform SPA</body></html>', encoding='utf-8')

            with override_settings(FRONTEND_DIST_DIR=Path(tmp_dir)):
                root_res = self.client.get('/')
                self.assertEqual(root_res.status_code, status.HTTP_200_OK)
                self.assertIn('BlogPlatform SPA', root_res.content.decode('utf-8'))
                self.assertIn('csrftoken', root_res.cookies)

                route_res = self.client.get('/posts/1')
                self.assertEqual(route_res.status_code, status.HTTP_200_OK)
                self.assertIn('BlogPlatform SPA', route_res.content.decode('utf-8'))

                asset_res = self.client.get('/assets/missing.js')
                self.assertEqual(asset_res.status_code, status.HTTP_404_NOT_FOUND)

            missing_dir = Path(tmp_dir) / 'nonexistent'
            with override_settings(FRONTEND_DIST_DIR=missing_dir):
                unavailable_res = self.client.get('/')
                self.assertEqual(unavailable_res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_seed_db_if_empty_flag(self) -> None:
        initial_posts = Post.objects.count()
        call_command('seed_db', if_empty=True)
        self.assertEqual(Post.objects.count(), initial_posts)

        Comment.objects.all().delete()
        Post.objects.all().delete()
        User.objects.all().delete()
        call_command('seed_db', if_empty=True)
        self.assertEqual(User.objects.count(), 4)
        self.assertEqual(Post.objects.count(), 7)
        self.assertEqual(Comment.objects.count(), 10)
