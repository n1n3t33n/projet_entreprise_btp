#!/bin/sh
# Planificateur des traitements du serveur (README du backend, « Tâches
# planifiées »), pour une installation en conteneurs sans cron de plateforme.
#
# Chaque passage passe par « manage.py lancer_traitement <nom> » : il est tracé
# dans execution_traitement (GET /api/metriques) et un échec déclenche déjà
# une alerte par courriel côté serveur. Le planificateur ne fait que donner
# l'heure ; un échec ne l'arrête pas.
#
# Heures (heure du conteneur, UTC par défaut = heure d'Abidjan) : la
# modélisation ne fixe que la fréquence ; ces heures sont un choix
# d'exploitation, à ajuster ici si l'entreprise le demande.
#   chaque heure : relancer_validations, rappeler_alertes
#   00 h         : creer_partitions, cycler_fiches_route (le jour a changé)
#   02 h         : purger_synchronisation, purger_notifications,
#                  consolider_avancement
#   03 h         : sauvegarder_base (si SAUVEGARDE_CLE est renseignée)
#   06 h         : signaler_retards ; le lundi, preparer_rapport_hebdomadaire
set -u

lancer() {
  echo "planificateur : $1"
  python /app/manage.py lancer_traitement "$1" \
    || echo "planificateur : échec de $1 (voir execution_traitement)" >&2
}

echo "planificateur : démarré"
while true; do
  # Attente jusqu'au début de l'heure suivante.
  maintenant=$(date +%s)
  sleep $((3600 - maintenant % 3600))

  heure=$(date +%H)
  jour=$(date +%u)

  lancer relancer_validations
  lancer rappeler_alertes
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
        echo "planificateur : SAUVEGARDE_CLE absente, sauvegarde non lancée" >&2
      fi
      ;;
    06)
      lancer signaler_retards
      if [ "$jour" = "1" ]; then
        lancer preparer_rapport_hebdomadaire
      fi
      ;;
  esac
done
