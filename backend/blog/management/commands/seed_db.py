from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.db import transaction

from blog.models import Comment, Post


SAMPLE_USERS = [
    {
        'username': 'mikhail_dev',
        'email': 'mikhail.dev@example.com',
        'password': 'demo_password_123',
    },
    {
        'username': 'anna_frontend',
        'email': 'anna.frontend@example.com',
        'password': 'demo_password_123',
    },
    {
        'username': 'ivan_ops',
        'email': 'ivan.ops@example.com',
        'password': 'demo_password_123',
    },
    {
        'username': 'elena_k',
        'email': 'elena.k@example.com',
        'password': 'demo_password_123',
    },
]

SAMPLE_POSTS = [
    {
        'title': 'Настройка Django REST Framework и CORS для связки с React',
        'topic': '#Backend',
        'author': 'mikhail_dev',
        'content': (
            'При разделении фронтенда на React (порт 3000) и бэкенда на Django REST Framework '
            '(порт 8000) браузер блокирует кросс-доменные запросы без явного разрешения со стороны сервера.\n\n'
            '1. Устанавливаем пакет django-cors-headers и добавляем его в INSTALLED_APPS и MIDDLEWARE.\n'
            '2. Включаем CORS_ALLOW_CREDENTIALS = True и прописываем доверенный домен фронтенда.\n'
            '3. Регистрируем PostViewSet и CommentViewSet в DefaultRouter — получаем чистый CRUD API.\n'
            '4. Для защиты операций PUT/DELETE проверяем совпадение obj.author == request.user.'
        ),
    },
    {
        'title': 'Redux Toolkit: createSlice и асинхронная работа с REST API',
        'topic': '#React',
        'author': 'anna_frontend',
        'content': (
            'Redux Toolkit убирает большую часть шаблонного кода, который раньше приходилось '
            'писать вручную при настройке actions и switch-редьюсеров.\n\n'
            'С помощью createSlice и createAsyncThunk мы объединяем состояние, редьюсеры и запросы '
            'к REST API в единый модуль, а в компонентах достаем данные через useSelector и отправляем '
            'события через useDispatch.'
        ),
    },
    {
        'title': 'Деплой Fullstack на VPS: Nginx, Gunicorn и PostgreSQL',
        'topic': '#DevOps',
        'author': 'ivan_ops',
        'content': (
            'Пошаговый разбор публикации проекта на удаленном сервере: собираем production-бандл React, '
            'раздаем статику через Nginx и проксируем все запросы на /api/ в Gunicorn.\n\n'
            'Отдельно выносим переменные окружения в .env и подключаем PostgreSQL вместо локальной SQLite.'
        ),
    },
    {
        'title': 'Как замокать REST API через json-server на этапе фронтенда',
        'topic': '#React',
        'author': 'mikhail_dev',
        'content': (
            'Чтобы не ждать готовности бэкенда, достаточно описать db.json со списками posts, comments '
            'и users и поднять json-server.\n\n'
            'Он из коробки поддерживает GET, POST, PUT и DELETE, а плоская структура эндпоинтов '
            'совпадает с тем, что позже сгенерирует DefaultRouter в Django REST Framework.'
        ),
    },
    {
        'title': 'Django ORM: связи ForeignKey, миграции и быстрая админка',
        'topic': '#Django',
        'author': 'elena_k',
        'content': (
            'Встроенная модель User из django.contrib.auth.models закрывает базовые задачи аутентификации '
            'без написания лишнего кода.\n\n'
            'Достаточно связать модели Post и Comment с User через ForeignKey(User, on_delete=models.CASCADE), '
            'прогнать makemigrations + migrate и зарегистрировать модели в admin.py.'
        ),
    },
]

SAMPLE_COMMENTS = [
    {
        'post_title': 'Настройка Django REST Framework и CORS для связки с React',
        'author': 'anna_frontend',
        'text': 'Отличный материал! Удобно, что на этапе мок-сервера мы сразу используем плоские маршруты.',
    },
    {
        'post_title': 'Настройка Django REST Framework и CORS для связки с React',
        'author': 'mikhail_dev',
        'text': 'Спасибо! Да, переезд с json-server на Django REST Framework потом проходит без переписывания запросов.',
    },
    {
        'post_title': 'Redux Toolkit: createSlice и асинхронная работа с REST API',
        'author': 'mikhail_dev',
        'text': 'Отличный пример с createSlice, добавил к себе для хранения списка статей и комментариев.',
    },
]


class Command(BaseCommand):
    """Populate database with sample Users, Posts, and Comments idempotently."""

    help = 'Seed database with sample users, posts, and comments for local development.'

    @transaction.atomic
    def handle(self, *args, **options) -> None:
        users_map: dict[str, User] = {}
        for item in SAMPLE_USERS:
            user, created = User.objects.get_or_create(
                username=item['username'],
                defaults={'email': item['email']},
            )
            if created:
                user.set_password(item['password'])
                user.save()
            users_map[item['username']] = user

        posts_map: dict[str, Post] = {}
        for item in SAMPLE_POSTS:
            post, _ = Post.objects.get_or_create(
                title=item['title'],
                defaults={
                    'topic': item['topic'],
                    'content': item['content'],
                    'author': users_map[item['author']],
                },
            )
            posts_map[item['title']] = post

        for item in SAMPLE_COMMENTS:
            Comment.objects.get_or_create(
                post=posts_map[item['post_title']],
                author=users_map[item['author']],
                text=item['text'],
            )

        self.stdout.write(
            self.style.SUCCESS(
                f'Seed complete: {User.objects.count()} users, '
                f'{Post.objects.count()} posts, {Comment.objects.count()} comments.'
            )
        )
