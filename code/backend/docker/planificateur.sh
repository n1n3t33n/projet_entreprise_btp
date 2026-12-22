#!/bin/sh
# Planificateur des traitements du serveur (README du backend, « Tâches
# planifiées »), pour une installation en conteneurs sans cron de plateforme.
#
# Il ne fait que donner l'heure : la liste des traitements de chaque heure est
# dans docker/traitements.sh, partagée avec la démonstration hébergée.
set -u

echo "planificateur : démarré"
while true; do
  # Attente jusqu'au début de l'heure suivante.
  maintenant=$(date +%s)
  sleep $((3600 - maintenant % 3600))

  /app/docker/traitements.sh horaire
  /app/docker/traitements.sh quotidien "$(date +%H)" "$(date +%u)"
done
