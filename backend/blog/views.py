from pathlib import Path

from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.db.models import Count, Q, QuerySet
from django.http import HttpResponse
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.generic import View
from rest_framework import permissions, status, viewsets
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Comment, Post
from .permissions import IsAuthorOrReadOnly
from .serializers import (
    CommentSerializer,
    LoginSerializer,
    PostSerializer,
    PublicUserSerializer,
    RegisterSerializer,
    UserSerializer,
)


def _filter_by_author(queryset: QuerySet, author_param: str | None) -> QuerySet:
    """Filter queryset by numeric author ID or case-insensitive username."""
    if not author_param:
        return queryset
    if author_param.isdigit():
        return queryset.filter(author_id=int(author_param))
    return queryset.filter(author__username__iexact=author_param)


@method_decorator(ensure_csrf_cookie, name='dispatch')
class CsrfCookieView(APIView):
    """Issue a CSRF cookie for cross-origin SPA clients."""

    permission_classes = [permissions.AllowAny]

    def get(self, request: Request) -> Response:
        return Response({'csrfToken': get_token(request)})


class RegisterView(APIView):
    """Register a new user and start an authenticated session."""

    permission_classes = [permissions.AllowAny]

    def post(self, request: Request) -> Response:
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        login(request, user)
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """Authenticate user credentials and create a session cookie."""

    permission_classes = [permissions.AllowAny]

    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(
            request,
            username=serializer.validated_data['username'],
            password=serializer.validated_data['password'],
        )
        if user is None:
            return Response(
                {'detail': 'Неверное имя пользователя или пароль.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        login(request, user)
        return Response(UserSerializer(user).data)


class LogoutView(APIView):
    """Log out the currently authenticated user."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request: Request) -> Response:
        logout(request)
        return Response({'detail': 'Выход выполнен.'})


@method_decorator(ensure_csrf_cookie, name='dispatch')
class MeView(APIView):
    """Return profile data for the currently authenticated user."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request: Request) -> Response:
        return Response(UserSerializer(request.user).data)


class UserViewSet(viewsets.ReadOnlyModelViewSet):
    """Public read-only API endpoints for listing and inspecting blog authors."""

    permission_classes = [permissions.AllowAny]
    serializer_class = PublicUserSerializer

    def get_queryset(self) -> QuerySet[User]:
        queryset = User.objects.all().order_by('id')
        username = self.request.query_params.get('username')
        if username:
            queryset = queryset.filter(username__iexact=username)
        return queryset


class PostViewSet(viewsets.ModelViewSet):
    """CRUD API endpoints for Post articles with permissions and filtering."""

    permission_classes = [IsAuthorOrReadOnly]
    serializer_class = PostSerializer

    def perform_create(self, serializer: PostSerializer) -> None:
        serializer.save(author=self.request.user)

    def get_queryset(self) -> QuerySet[Post]:
        queryset = (
            Post.objects.select_related('author')
            .annotate(comments_total=Count('comments'))
            .order_by('-created_at')
        )

        exclude_id = self.request.query_params.get('exclude')
        if exclude_id and exclude_id.isdigit():
            queryset = queryset.exclude(id=int(exclude_id))

        topic = self.request.query_params.get('topic')
        if topic:
            queryset = queryset.filter(topic__iexact=topic)

        queryset = _filter_by_author(queryset, self.request.query_params.get('author'))

        search = self.request.query_params.get('search')
        if search:
            term = search.strip()
            if term:
                queryset = queryset.filter(
                    Q(title__icontains=term)
                    | Q(content__icontains=term)
                    | Q(topic__icontains=term)
                    | Q(author__username__icontains=term)
                )

        return queryset


class CommentViewSet(viewsets.ModelViewSet):
    """CRUD API endpoints for Comment records with permissions and filtering."""

    permission_classes = [IsAuthorOrReadOnly]
    serializer_class = CommentSerializer

    def perform_create(self, serializer: CommentSerializer) -> None:
        serializer.save(author=self.request.user)

    def get_queryset(self) -> QuerySet[Comment]:
        ordering = self.request.query_params.get('ordering')
        order_field = '-created_at' if ordering == '-created_at' else 'created_at'
        queryset = Comment.objects.select_related('author', 'post').order_by(order_field)

        post_id = self.request.query_params.get('post')
        if post_id is not None and post_id != '':
            if not post_id.isdigit():
                return queryset.none()
            queryset = queryset.filter(post_id=int(post_id))

        return _filter_by_author(queryset, self.request.query_params.get('author'))


@method_decorator(ensure_csrf_cookie, name='dispatch')
class FrontendAppView(View):
    """Serve the built React SPA index.html for client-side routes."""

    def get(self, request, *args, **kwargs) -> HttpResponse:
        index_path = Path(settings.FRONTEND_DIST_DIR) / 'index.html'
        if not index_path.is_file():
            return HttpResponse(
                'Frontend bundle is not built. Run "npm run build" in frontend/.',
                status=503,
                content_type='text/plain; charset=utf-8',
            )
        response = HttpResponse(
            index_path.read_text(encoding='utf-8'),
            content_type='text/html; charset=utf-8',
        )
        response['Cache-Control'] = 'no-cache'
        return response
