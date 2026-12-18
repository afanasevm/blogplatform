from rest_framework import permissions


class IsAuthorOrReadOnly(permissions.BasePermission):
    """Allow reads to all, writes to authenticated users, and edits only to the record author."""

    def has_permission(self, request, view) -> bool:
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj) -> bool:
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.author == request.user
