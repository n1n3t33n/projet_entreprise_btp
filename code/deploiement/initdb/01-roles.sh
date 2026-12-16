#!/bin/sh
# Premier démarrage de la base (dossier docker-entrypoint-initdb.d de l'image
# PostgreSQL officielle) : crée les trois rôles et la base de l'application
# avec le script de référence du serveur (code/backend/sql), monté en /sql.
# Les mots de passe viennent de l'environnement du conteneur, jamais d'un
# fichier du dépôt. Rien n'est rejoué si le volume de données existe déjà.
set -eu

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --dbname postgres \
  -v nom_base="$DB_NOM" \
  -v mdp_application="$DB_MOT_DE_PASSE" \
  -v mdp_migration="$DB_MIGRATION_MOT_DE_PASSE" \
  -f /sql/00_roles_et_bases.sql
