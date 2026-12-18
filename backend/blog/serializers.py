from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import Comment, Post


def _require_non_blank(value: str, field_label: str) -> str:
    """Strip whitespace and reject blank strings."""
    cleaned = value.strip()
    if not cleaned:
        raise serializers.ValidationError(f'Поле "{field_label}" не может быть пустым.')
    return cleaned


class PublicUserSerializer(serializers.ModelSerializer):
    """Public read-only User serializer without email or password fields."""

    class Meta:
        model = User
        fields = ('id', 'username', 'date_joined')
        read_only_fields = fields


class UserSerializer(serializers.ModelSerializer):
    """Serializer for the authenticated current user."""

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'date_joined')
        read_only_fields = fields


class RegisterSerializer(serializers.ModelSerializer):
    """Serializer for registering a new User account."""

    email = serializers.EmailField(required=True)
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        style={'input_type': 'password'},
    )
    password_confirm = serializers.CharField(
        write_only=True,
        required=False,
        style={'input_type': 'password'},
    )

    class Meta:
        model = User
        fields = ('username', 'email', 'password', 'password_confirm')

    def validate_username(self, value: str) -> str:
        cleaned = _require_non_blank(value, 'username')
        if User.objects.filter(username__iexact=cleaned).exists():
            raise serializers.ValidationError('Пользователь с таким именем уже существует.')
        return cleaned

    def validate_email(self, value: str) -> str:
        return value.strip().lower()

    def validate(self, attrs: dict) -> dict:
        password = attrs.get('password', '')
        password_confirm = attrs.pop('password_confirm', None)
        if password_confirm is not None and password != password_confirm:
            raise serializers.ValidationError({'password_confirm': 'Пароли не совпадают.'})
        validate_password(password)
        return attrs

    def create(self, validated_data: dict) -> User:
        return User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
        )


class LoginSerializer(serializers.Serializer):
    """Serializer validating login credentials."""

    username = serializers.CharField()
    password = serializers.CharField(write_only=True, style={'input_type': 'password'})


class PostSerializer(serializers.ModelSerializer):
    """Serializer for Post articles including author username and comment count."""

    author = serializers.PrimaryKeyRelatedField(read_only=True)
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
        read_only_fields = (
            'id',
            'author',
            'author_username',
            'comments_count',
            'created_at',
            'updated_at',
        )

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

    author = serializers.PrimaryKeyRelatedField(read_only=True)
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
        read_only_fields = (
            'id',
            'post_title',
            'author',
            'author_username',
            'created_at',
            'updated_at',
        )

    def validate_text(self, value: str) -> str:
        return _require_non_blank(value, 'text')
