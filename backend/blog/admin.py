from django.contrib import admin

from .models import Comment, Post


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    """Admin configuration for Post records."""

    list_display = ('id', 'title', 'topic', 'author', 'created_at', 'updated_at')
    list_filter = ('topic', 'created_at')
    search_fields = ('title', 'topic', 'content', 'author__username')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    """Admin configuration for Comment records."""

    list_display = ('id', 'post', 'author', 'created_at', 'updated_at')
    list_filter = ('created_at',)
    search_fields = ('text', 'author__username', 'post__title')
    readonly_fields = ('created_at', 'updated_at')
