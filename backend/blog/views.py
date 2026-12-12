from django.contrib.auth.models import User
from django.db.models import Count, Q, QuerySet
from rest_framework import viewsets

from .models import Comment, Post
from .serializers import CommentSerializer, PostSerializer, UserSerializer


def _filter_by_author(queryset: QuerySet, author_param: str | None) -> QuerySet:
    """Filter queryset by numeric author ID or case-insensitive username."""
    if not author_param:
        return queryset
    if author_param.isdigit():
        return queryset.filter(author_id=int(author_param))
    return queryset.filter(author__username__iexact=author_param)


class UserViewSet(viewsets.ModelViewSet):
    """CRUD API endpoints for User accounts without auth enforcement."""

    serializer_class = UserSerializer

    def get_queryset(self) -> QuerySet[User]:
        queryset = User.objects.all().order_by('id')
        username = self.request.query_params.get('username')
        if username:
            queryset = queryset.filter(username__iexact=username)
        return queryset


class PostViewSet(viewsets.ModelViewSet):
    """CRUD API endpoints for Post articles with topic, author, and search filtering."""

    serializer_class = PostSerializer

    def get_queryset(self) -> QuerySet[Post]:
        queryset = (
            Post.objects.select_related('author')
            .annotate(comments_total=Count('comments'))
            .order_by('-created_at')
        )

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
    """CRUD API endpoints for Comment records with filtering by post and author."""

    serializer_class = CommentSerializer

    def get_queryset(self) -> QuerySet[Comment]:
        queryset = Comment.objects.select_related('author', 'post').order_by('created_at')

        post_id = self.request.query_params.get('post')
        if post_id is not None and post_id != '':
            if not post_id.isdigit():
                return queryset.none()
            queryset = queryset.filter(post_id=int(post_id))

        return _filter_by_author(queryset, self.request.query_params.get('author'))
