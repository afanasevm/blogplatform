#!/bin/sh
set -e

python manage.py migrate --noinput
python manage.py seed_db --if-empty

exec gunicorn config.wsgi:application \
    --bind "0.0.0.0:${PORT:-80}" \
    --workers "${WEB_CONCURRENCY:-2}" \
    --timeout 60
