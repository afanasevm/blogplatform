from datetime import datetime, timezone

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.db import transaction

from blog.models import Comment, Post

DEMO_PASSWORD = 'blogpass123'

SAMPLE_USERS = [
    {
        'username': 'mikhail_dev',
        'email': 'mikhail.dev@example.com',
        'date_joined': datetime(2026, 9, 14, 10, 0, tzinfo=timezone.utc),
    },
    {
        'username': 'anna_frontend',
        'email': 'anna.frontend@example.com',
        'date_joined': datetime(2026, 9, 20, 12, 30, tzinfo=timezone.utc),
    },
    {
        'username': 'ivan_ops',
        'email': 'ivan.ops@example.com',
        'date_joined': datetime(2026, 10, 3, 9, 15, tzinfo=timezone.utc),
    },
    {
        'username': 'elena_k',
        'email': 'elena.k@example.com',
        'date_joined': datetime(2026, 10, 12, 16, 45, tzinfo=timezone.utc),
    },
]

SAMPLE_POSTS = [
    {
        'title': 'Настройка Django REST Framework и CORS для связки с React',
        'topic': '#Backend',
        'author': 'mikhail_dev',
        'created_at': datetime(2026, 12, 7, 21, 15, tzinfo=timezone.utc),
        'updated_at': datetime(2026, 12, 7, 22, 2, tzinfo=timezone.utc),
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
        'created_at': datetime(2026, 12, 6, 14, 30, tzinfo=timezone.utc),
        'updated_at': datetime(2026, 12, 6, 14, 30, tzinfo=timezone.utc),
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
        'created_at': datetime(2026, 12, 5, 19, 5, tzinfo=timezone.utc),
        'updated_at': datetime(2026, 12, 5, 19, 5, tzinfo=timezone.utc),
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
        'created_at': datetime(2026, 12, 2, 16, 20, tzinfo=timezone.utc),
        'updated_at': datetime(2026, 12, 2, 16, 20, tzinfo=timezone.utc),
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
        'created_at': datetime(2026, 12, 1, 11, 45, tzinfo=timezone.utc),
        'updated_at': datetime(2026, 12, 1, 11, 45, tzinfo=timezone.utc),
        'content': (
            'Встроенная модель User из django.contrib.auth.models закрывает базовые задачи аутентификации '
            'без написания лишнего кода.\n\n'
            'Достаточно связать модели Post и Comment с User через ForeignKey(User, on_delete=models.CASCADE), '
            'прогнать makemigrations + migrate и зарегистрировать модели в admin.py.'
        ),
    },
    {
        'title': 'Типизация Redux Toolkit и API-клиентов на TypeScript',
        'topic': '#TypeScript',
        'author': 'anna_frontend',
        'created_at': datetime(2026, 11, 28, 15, 10, tzinfo=timezone.utc),
        'updated_at': datetime(2026, 11, 28, 15, 10, tzinfo=timezone.utc),
        'content': (
            'Строгая типизация интерфейсов User, Post и Comment защищает фронтенд от рассинхронизации '
            'с API на этапе компиляции.\n\n'
            'Выносим RootState и AppDispatch в отдельный модуль хуков и описываем отдельные типы для '
            'payload создания и редактирования записей.'
        ),
    },
    {
        'title': 'Права доступа в DRF: IsAuthenticated и проверка авторства',
        'topic': '#Django',
        'author': 'elena_k',
        'created_at': datetime(2026, 11, 25, 10, 0, tzinfo=timezone.utc),
        'updated_at': datetime(2026, 11, 25, 10, 0, tzinfo=timezone.utc),
        'content': (
            'Для публичного блога важно разделить права на чтение и изменение данных: GET-запросы '
            'открыты всем посетителям, создание записей доступно после авторизации, а редактирование '
            'и удаление — только владельцу записи.\n\n'
            'В Django REST Framework это удобно вынести в кастомный класс пермишена IsAuthorOrReadOnly.'
        ),
    },
]

SAMPLE_COMMENTS = [
    {
        'post_title': 'Настройка Django REST Framework и CORS для связки с React',
        'author': 'anna_frontend',
        'text': 'Отличный материал! Удобно, что на этапе мок-сервера мы сразу используем плоский маршрут /api/comments/?post={id} — потом ничего не нужно ломать.',
        'created_at': datetime(2026, 12, 7, 21, 40, tzinfo=timezone.utc),
    },
    {
        'post_title': 'Настройка Django REST Framework и CORS для связки с React',
        'author': 'mikhail_dev',
        'text': 'Спасибо! Да, переезд с json-server на Django REST Framework проходит без переписывания логики запросов.',
        'created_at': datetime(2026, 12, 7, 22, 5, tzinfo=timezone.utc),
    },
    {
        'post_title': 'Redux Toolkit: createSlice и асинхронная работа с REST API',
        'author': 'mikhail_dev',
        'text': 'Отличный пример с createSlice, добавил к себе для хранения списка статей, комментариев и текущего User.',
        'created_at': datetime(2026, 12, 6, 16, 10, tzinfo=timezone.utc),
    },
    {
        'post_title': 'Redux Toolkit: createSlice и асинхронная работа с REST API',
        'author': 'elena_k',
        'text': 'Очень выручает разделение слайсов по сущностям — код компонентов сразу становится компактнее.',
        'created_at': datetime(2026, 12, 6, 18, 25, tzinfo=timezone.utc),
    },
    {
        'post_title': 'Деплой Fullstack на VPS: Nginx, Gunicorn и PostgreSQL',
        'author': 'mikhail_dev',
        'text': 'Проверил такую же конфигурацию Nginx + Gunicorn на тестовом сервере, статика и /api/ работают стабильно.',
        'created_at': datetime(2026, 12, 5, 20, 15, tzinfo=timezone.utc),
    },
    {
        'post_title': 'Деплой Fullstack на VPS: Nginx, Gunicorn и PostgreSQL',
        'author': 'anna_frontend',
        'text': 'Полезно, что отдельно отмечен вопрос CORS и проксирования через единый домен.',
        'created_at': datetime(2026, 12, 5, 21, 0, tzinfo=timezone.utc),
    },
    {
        'post_title': 'Как замокать REST API через json-server на этапе фронтенда',
        'author': 'ivan_ops',
        'text': 'Наличие json-server сильно ускоряет параллельную разработку фронтенда и бэкенда.',
        'created_at': datetime(2026, 12, 3, 9, 40, tzinfo=timezone.utc),
    },
    {
        'post_title': 'Django ORM: связи ForeignKey, миграции и быстрая админка',
        'author': 'anna_frontend',
        'text': 'Каскадное удаление комментариев при удалении статьи через on_delete=models.CASCADE — очень удобная база.',
        'created_at': datetime(2026, 12, 1, 14, 20, tzinfo=timezone.utc),
    },
    {
        'post_title': 'Типизация Redux Toolkit и API-клиентов на TypeScript',
        'author': 'mikhail_dev',
        'text': 'Типизированные хуки useAppDispatch и useAppSelector действительно спасают от ошибок в компонентах.',
        'created_at': datetime(2026, 11, 29, 11, 5, tzinfo=timezone.utc),
    },
    {
        'post_title': 'Права доступа в DRF: IsAuthenticated и проверка авторства',
        'author': 'ivan_ops',
        'text': 'Важно еще и на фронтенде скрывать кнопки редактирования и удаления, если пользователь не является автором.',
        'created_at': datetime(2026, 11, 26, 13, 15, tzinfo=timezone.utc),
    },
]


class Command(BaseCommand):
    """Populate database with sample Users, Posts, and Comments idempotently."""

    help = 'Seed database with sample users, posts, and comments for local development.'

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            '--if-empty',
            action='store_true',
            help='Skip seeding if the database already contains users or posts.',
        )

    @transaction.atomic
    def handle(self, *args, **options) -> None:
        if options.get('if_empty') and (User.objects.exists() or Post.objects.exists()):
            self.stdout.write('Database already populated; skipping seed.')
            return
        users_map: dict[str, User] = {}
        for item in SAMPLE_USERS:
            user, created = User.objects.get_or_create(
                username=item['username'],
                defaults={'email': item['email'], 'date_joined': item['date_joined']},
            )
            if created:
                user.set_password(DEMO_PASSWORD)
                user.save()
                User.objects.filter(pk=user.pk).update(date_joined=item['date_joined'])
            elif not user.check_password(DEMO_PASSWORD):
                user.set_password(DEMO_PASSWORD)
                user.save(update_fields=['password'])
            users_map[item['username']] = user

        posts_map: dict[str, Post] = {}
        for item in SAMPLE_POSTS:
            post, created = Post.objects.get_or_create(
                title=item['title'],
                defaults={
                    'topic': item['topic'],
                    'content': item['content'],
                    'author': users_map[item['author']],
                },
            )
            if created:
                Post.objects.filter(pk=post.pk).update(
                    created_at=item['created_at'],
                    updated_at=item['updated_at'],
                )
            posts_map[item['title']] = post

        for item in SAMPLE_COMMENTS:
            comment, created = Comment.objects.get_or_create(
                post=posts_map[item['post_title']],
                author=users_map[item['author']],
                text=item['text'],
            )
            if created:
                Comment.objects.filter(pk=comment.pk).update(
                    created_at=item['created_at'],
                    updated_at=item['created_at'],
                )

        self.stdout.write(
            self.style.SUCCESS(
                f'Seed complete: {User.objects.count()} users, '
                f'{Post.objects.count()} posts, {Comment.objects.count()} comments '
                f'(demo password: {DEMO_PASSWORD}).'
            )
        )
