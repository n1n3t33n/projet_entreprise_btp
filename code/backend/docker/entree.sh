#!/bin/sh
# Point d'entrée de l'image du serveur ChantierSync.
#
#   serveur        API servie par Gunicorn (défaut)
#   publier        étapes de publication : migrations (rôle de migration,
#                  RG-S8) puis partitions mensuelles des journaux
#   planificateur  traitements planifiés (planificateur.sh)
#   <autre>        commande de manage.py, par exemple « charger_demo »
set -eu

case "${1:-serveur}" in
  serveur)
    # Nombre de processus et délai réglables sans reconstruire l'image ;
    # port imposé par la plateforme s'il y en a un (Render : PORT).
    exec gunicorn configuration.wsgi:application \
      --bind "0.0.0.0:${PORT:-8000}" \
      --workers "${GUNICORN_PROCESSUS:-3}" \
      --timeout "${GUNICORN_DELAI_SECONDES:-60}" \
      --access-logfile - \
      --error-logfile -
    ;;
  publier)
    python manage.py migrate --database migration --noinput
    exec python manage.py creer_partitions
    ;;
  planificateur)
    exec /app/docker/planificateur.sh
    ;;
  *)
    exec python manage.py "$@"
    ;;
esac
