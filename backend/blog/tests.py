from django.contrib.auth.models import User
from django.test import TestCase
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
    """Integration tests for User, Post, and Comment REST API endpoints."""

    def test_posts_list_pagination_and_fields(self) -> None:
        response = self.client.get('/api/posts/?page=1&page_size=1')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['count'], 2)
        self.assertEqual(len(response.data['results']), 1)
        self.assertIsNotNone(response.data['next'])
        self.assertEqual(response.data['results'][0]['id'], self.post_two.id)
        self.assertEqual(response.data['results'][0]['author_username'], 'anna_frontend')

    def test_posts_filtering_by_topic_author_and_search(self) -> None:
        by_topic = self.client.get('/api/posts/', {'topic': '#Backend'})
        self.assertEqual(by_topic.status_code, status.HTTP_200_OK)
        self.assertEqual(by_topic.data['count'], 1)
        self.assertEqual(by_topic.data['results'][0]['id'], self.post_one.id)

        by_author_id = self.client.get('/api/posts/', {'author': self.user_two.id})
        self.assertEqual(by_author_id.data['count'], 1)
        self.assertEqual(by_author_id.data['results'][0]['id'], self.post_two.id)

        by_author_name = self.client.get('/api/posts/', {'author': 'mikhail_dev'})
        self.assertEqual(by_author_name.data['count'], 1)
        self.assertEqual(by_author_name.data['results'][0]['id'], self.post_one.id)

        by_search = self.client.get('/api/posts/', {'search': 'createAsyncThunk'})
        self.assertEqual(by_search.data['count'], 1)
        self.assertEqual(by_search.data['results'][0]['id'], self.post_two.id)

    def test_posts_create_update_delete_and_cascade(self) -> None:
        create_res = self.client.post(
            '/api/posts/',
            {
                'title': 'Новая статья про DRF',
                'topic': '#Django',
                'content': 'Тестируем CRUD без авторизации.',
                'author': self.user_one.id,
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        created_id = create_res.data['id']
        self.assertEqual(create_res.data['comments_count'], 0)

        update_res = self.client.put(
            f'/api/posts/{created_id}/',
            {
                'title': 'Обновленная статья про DRF',
                'topic': '#Backend',
                'content': 'Обновленное содержимое.',
                'author': self.user_one.id,
            },
            format='json',
        )
        self.assertEqual(update_res.status_code, status.HTTP_200_OK)
        self.assertEqual(update_res.data['title'], 'Обновленная статья про DRF')

        delete_res = self.client.delete(f'/api/posts/{self.post_one.id}/')
        self.assertEqual(delete_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Post.objects.filter(id=self.post_one.id).exists())
        self.assertFalse(Comment.objects.filter(id=self.comment_one.id).exists())

    def test_post_validation_rejects_blank_fields(self) -> None:
        response = self.client.post(
            '/api/posts/',
            {
                'title': '   ',
                'topic': '#Backend',
                'content': 'Текст статьи',
                'author': self.user_one.id,
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('title', response.data)

    def test_comments_filter_and_crud(self) -> None:
        list_res = self.client.get('/api/comments/', {'post': self.post_one.id})
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data['count'], 1)
        self.assertEqual(list_res.data['results'][0]['id'], self.comment_one.id)

        invalid_filter_res = self.client.get('/api/comments/', {'post': 'not-a-number'})
        self.assertEqual(invalid_filter_res.status_code, status.HTTP_200_OK)
        self.assertEqual(invalid_filter_res.data['count'], 0)

        create_res = self.client.post(
            '/api/comments/',
            {
                'post': self.post_two.id,
                'author': self.user_one.id,
                'text': 'Полезный разбор Redux.',
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        comment_id = create_res.data['id']

        put_res = self.client.put(
            f'/api/comments/{comment_id}/',
            {
                'post': self.post_two.id,
                'author': self.user_one.id,
                'text': 'Обновленный комментарий.',
            },
            format='json',
        )
        self.assertEqual(put_res.status_code, status.HTTP_200_OK)
        self.assertEqual(put_res.data['text'], 'Обновленный комментарий.')

        delete_res = self.client.delete(f'/api/comments/{comment_id}/')
        self.assertEqual(delete_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Comment.objects.filter(id=comment_id).exists())

    def test_users_crud_and_password_security(self) -> None:
        list_res = self.client.get('/api/users/', {'username': 'mikhail_dev'})
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data['count'], 1)
        self.assertNotIn('password', list_res.data['results'][0])

        create_res = self.client.post(
            '/api/users/',
            {
                'username': 'new_author',
                'email': 'new.author@example.com',
                'password': 'strong_password_123',
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        self.assertNotIn('password', create_res.data)
        new_user = User.objects.get(id=create_res.data['id'])
        self.assertTrue(new_user.check_password('strong_password_123'))

        patch_res = self.client.patch(
            f'/api/users/{new_user.id}/',
            {'email': 'updated.author@example.com'},
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data['email'], 'updated.author@example.com')

    def test_cors_headers_for_frontend_origin(self) -> None:
        response = self.client.get('/api/posts/', HTTP_ORIGIN='http://localhost:3000')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response['Access-Control-Allow-Origin'], 'http://localhost:3000')
        self.assertEqual(response['Access-Control-Allow-Credentials'], 'true')
