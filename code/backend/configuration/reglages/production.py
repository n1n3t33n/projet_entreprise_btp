"""Réglages de production (PaaS, puis éventuellement VPS ou serveurs de
l'entreprise). Tout vient de l'environnement ; DEBUG reste faux.

Étapes de publication à déclarer sur la plateforme (arbitrage Q6) :
  1. python manage.py collectstatic --noinput
  2. python manage.py migrate --database migration
  3. python manage.py creer_partitions
Tâches planifiées (chaque passage est tracé dans execution_traitement, 6.5) :
  * chaque jour : python manage.py lancer_traitement creer_partitions
  * chaque jour : python manage.py lancer_traitement cycler_fiches_route
  * chaque nuit : python manage.py lancer_traitement consolider_avancement
  * chaque heure : python manage.py lancer_traitement relancer_validations
  * chaque heure : python manage.py lancer_traitement rappeler_alertes
  * chaque jour : python manage.py lancer_traitement signaler_retards
  * chaque nuit : python manage.py lancer_traitement purger_synchronisation
  * chaque nuit : python manage.py lancer_traitement purger_notifications
  * chaque lundi : python manage.py lancer_traitement preparer_rapport_hebdomadaire
  * au moins chaque jour : python manage.py sauvegarder (EF-ADM-01)
"""

from socle import environnement as env

from .base import *  # noqa: F403
from .base import ALLOWED_HOSTS, RACINE

DEBUG = False

# Dossier rempli par « collectstatic » à la publication (déjà ignoré par git :
# code/.gitignore, « /backend/staticfiles/ »).
STATIC_ROOT = RACINE / "staticfiles"
WHITENOISE_USE_FINDERS = False
# Noms de fichiers à empreinte et versions compressées, préparés par
# « collectstatic » : mise en cache longue durée côté navigateur.
STORAGES = {
    **STORAGES,  # noqa: F405
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

# HTTPS imposé ; la plateforme termine TLS devant l'application.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = env.booleen("DJANGO_REDIRECTION_HTTPS", True)
# Routes de santé exemptées de la redirection : la plateforme ou le
# docker-compose les interroge en HTTP depuis l'intérieur, derrière le
# mandataire TLS. Elles ne rendent que OK / KO (socle/sante.py).
SECURE_REDIRECT_EXEMPT = [r"^api/sante/"]
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = env.entier("DJANGO_HSTS_SECONDES", 31536000)
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
# Préchargement HSTS : engage durablement le nom de domaine auprès des
# navigateurs ; à activer une fois le domaine définitif choisi (B7). Tant
# qu'il est faux, « check --deploy » le signale (security.W021), c'est voulu.
SECURE_HSTS_PRELOAD = env.booleen("DJANGO_HSTS_PRECHARGEMENT", False)
CSRF_TRUSTED_ORIGINS = env.liste("DJANGO_ORIGINES_CSRF")

# Hébergement provisoire sur Render : la plateforme donne elle-même le nom
# public du service ; il s'ajoute aux hôtes et aux origines de confiance.
_HOTE_RENDER = env.texte_facultatif("RENDER_EXTERNAL_HOSTNAME")
if _HOTE_RENDER:
    ALLOWED_HOSTS = [*ALLOWED_HOSTS, _HOTE_RENDER]
    CSRF_TRUSTED_ORIGINS = [*CSRF_TRUSTED_ORIGINS, f"https://{_HOTE_RENDER}"]
