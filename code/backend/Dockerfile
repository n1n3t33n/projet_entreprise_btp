# Image du serveur ChantierSync (Django + Gunicorn).
#
# Une seule image pour trois usages, choisis par la commande (docker/entree.sh) :
#   serveur        : l'API (Gunicorn), par défaut ;
#   publier        : migrations puis partitions, avant chaque mise en service ;
#   planificateur  : les neuf traitements planifiés (docker/planificateur.sh).
# Toute la configuration arrive par variables d'environnement (.env.example) :
# aucun secret n'est copié dans l'image.

# --- Étape 1 : dépendances Python, dans un environnement isolé ---------------
FROM python:3.13-slim-trixie AS dependances

ENV PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /construction
COPY requirements/base.txt requirements/production.txt requirements/
RUN python -m venv /opt/venv \
    && /opt/venv/bin/pip install -r requirements/production.txt

# --- Étape 2 : image d'exécution -----------------------------------------------
FROM python:3.13-slim-trixie

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" \
    DJANGO_SETTINGS_MODULE=configuration.reglages.production \
    SAUVEGARDE_DOSSIER=/sauvegardes

# Client PostgreSQL : pg_dump et pg_restore pour « sauvegarder » et
# « restaurer » (EF-ADM-01). Version 17 sous Debian 13 : elle relit aussi les
# serveurs 16 (installation actuelle) et 17 (Supabase).
# Compte sans privilèges : le serveur ne tourne jamais en root.
# Version du client non épinglée (DL3008) : Debian retire les anciennes
# versions de ses dépôts, une version figée casserait la construction ; la
# version majeure est fixée par l'image de base (Debian 13).
# hadolint ignore=DL3008
RUN apt-get update \
    && apt-get install -y --no-install-recommends postgresql-client \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 1001 --home-dir /app --shell /usr/sbin/nologin chantiersync \
    && mkdir -p /sauvegardes \
    && chown chantiersync /sauvegardes

WORKDIR /app
COPY --from=dependances /opt/venv /opt/venv
COPY . .

# Fichiers statiques (admin, Swagger, ReDoc) préparés une fois pour toutes.
# Les valeurs ci-dessous ne servent qu'à charger les réglages pendant la
# construction : elles ne sont ni secrètes ni conservées dans l'environnement.
RUN DJANGO_SECRET_KEY=construction-seulement DB_NOM=construction \
    DB_UTILISATEUR=construction DB_MIGRATION_UTILISATEUR=construction \
    python manage.py collectstatic --noinput \
    && chmod 0755 docker/entree.sh docker/planificateur.sh docker/traitements.sh

# Compte « chantiersync » créé plus haut (identifiant numérique 1001).
USER 1001
EXPOSE 8000

# Pas de HEALTHCHECK ici : la sonde dépend des hôtes autorisés propres à
# chaque installation ; elle est déclarée par le docker-compose (ou par la
# plateforme) sur /api/sante/vivacite et /api/sante/aptitude.

ENTRYPOINT ["/app/docker/entree.sh"]
CMD ["serveur"]
