from django.contrib import admin
from django.urls import include, path, re_path

from blog.views import FrontendAppView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('blog.urls')),
    re_path(r'^(?!api/|admin/|static/|assets/).*$', FrontendAppView.as_view(), name='frontend-app'),
]
