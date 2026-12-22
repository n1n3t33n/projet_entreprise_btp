#!/bin/sh
# Traitements planifiés d'une heure donnée : la table des heures, partagée
# par le planificateur des conteneurs (docker/planificateur.sh) et par
# l'action GitHub de la démonstration hébergée
# (.github/workflows/demo-hebergee.yml).
#
#   traitements.sh horaire          ceux de chaque heure
#   traitements.sh quotidien HH J   ceux de l'heure HH (00 à 23), jour J
#                                   de la semaine (1 = lundi)
#
# Chaque passage passe par « manage.py lancer_traitement <nom> » : il est tracé
# dans execution_traitement (GET /api/metriques) et un échec déclenche déjà
# une alerte par courriel côté serveur. Un échec n'arrête pas les suivants.
#
# Heures en UTC (= heure d'Abidjan) : la modélisation ne fixe que la
# fréquence ; ces heures sont un choix d'exploitation, à ajuster ici si
# l'entreprise le demande.
#   chaque heure : relancer_validations, rappeler_alertes
#   00 h         : creer_partitions, cycler_fiches_route (le jour a changé)
#   02 h         : purger_synchronisation, purger_notifications,
#                  consolider_avancement
#   03 h         : sauvegarder_base (si SAUVEGARDE_CLE est renseignée)
#   06 h         : signaler_retards ; le lundi, preparer_rapport_hebdomadaire
set -u

# Chemin de manage.py : /app dans l'image, à fournir ailleurs.
MANAGE="${MANAGE:-/app/manage.py}"

lancer() {
  echo "traitements : $1"
  python "$MANAGE" lancer_traitement "$1" \
    || echo "traitements : échec de $1 (voir execution_traitement)" >&2
}

case "${1:-}" in
  horaire)
    lancer relancer_validations
    lancer rappeler_alertes
    ;;
  quotidien)
    heure="${2:?heure attendue (00 à 23)}"
    jour="${3:?jour attendu (1 à 7)}"
    case "$heure" in
      00)
        lancer creer_partitions
        lancer cycler_fiches_route
        ;;
      02)
        lancer purger_synchronisation
        lancer purger_notifications
        lancer consolider_avancement
        ;;
      03)
        if [ -n "${SAUVEGARDE_CLE:-}" ]; then
          lancer sauvegarder_base
        else
          echo "traitements : SAUVEGARDE_CLE absente, sauvegarde non lancée" >&2
        fi
        ;;
      06)
        lancer signaler_retards
        if [ "$jour" = "1" ]; then
          lancer preparer_rapport_hebdomadaire
        fi
        ;;
    esac
    ;;
  *)
    echo "usage : traitements.sh horaire | quotidien HH J" >&2
    exit 2
    ;;
esac
