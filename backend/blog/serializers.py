from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Comment, Post


def _require_non_blank(value: str, field_label: str) -> str:
    """Strip whitespace and reject blank strings."""
    cleaned = value.strip()
    if not cleaned:
        raise serializers.ValidationError(f'Поле "{field_label}" не может быть пустым.')
    return cleaned


class UserSerializer(serializers.ModelSerializer):
    """Serializer for the built-in Django User model without exposing password hashes."""

    password = serializers.CharField(
        write_only=True,
        required=False,
        min_length=8,
        style={'input_type': 'password'},
    )

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'date_joined')
        read_only_fields = ('id', 'date_joined')

    def validate(self, attrs: dict) -> dict:
        if self.instance is None and not attrs.get('password'):
            raise serializers.ValidationError({'password': 'Поле "password" обязательно.'})
        return attrs

    def create(self, validated_data: dict) -> User:
        password = validated_data.pop('password')
        return User.objects.create_user(password=password, **validated_data)

    def update(self, instance: User, validated_data: dict) -> User:
        password = validated_data.pop('password', None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class PostSerializer(serializers.ModelSerializer):
    """Serializer for Post articles including author username and comment count."""

    author = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())
    author_username = serializers.CharField(source='author.username', read_only=True)
    comments_count = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = (
            'id',
            'title',
            'topic',
            'content',
            'author',
            'author_username',
            'comments_count',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'author_username', 'comments_count', 'created_at', 'updated_at')

    def get_comments_count(self, obj: Post) -> int:
        annotated = getattr(obj, 'comments_total', None)
        if annotated is not None:
            return annotated
        return obj.comments.count()

    def validate_title(self, value: str) -> str:
        return _require_non_blank(value, 'title')

    def validate_topic(self, value: str) -> str:
        return _require_non_blank(value, 'topic')

    def validate_content(self, value: str) -> str:
        return _require_non_blank(value, 'content')


class CommentSerializer(serializers.ModelSerializer):
    """Serializer for Post comments including author username and parent post title."""

    author = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())
    post = serializers.PrimaryKeyRelatedField(queryset=Post.objects.all())
    author_username = serializers.CharField(source='author.username', read_only=True)
    post_title = serializers.CharField(source='post.title', read_only=True)

    class Meta:
        model = Comment
        fields = (
            'id',
            'text',
            'post',
            'post_title',
            'author',
            'author_username',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'post_title', 'author_username', 'created_at', 'updated_at')

    def validate_text(self, value: str) -> str:
        return _require_non_blank(value, 'text')
