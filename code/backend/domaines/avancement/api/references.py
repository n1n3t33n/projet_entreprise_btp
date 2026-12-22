"""Jeux de référence de l'avancement téléchargés par le mobile (EF-SYN-04).
Déclarés par ``avancement/apps.py``.

  * ``fiches_route`` — les fiches de route ouvertes du technicien et leurs
    étapes, sous la forme de ``GET /api/fiches-route`` ;
  * ``etapes_a_valider`` — les étapes à contrôle déclarées terminées, forme
    de ``GET /api/avancement/etapes-a-valider`` (RG-A4 hors ligne, F-14).
"""

from typing import Any

from domaines.avancement import selecteurs
from domaines.avancement.api import serialiseurs as s
from domaines.avancement.constantes import FICHE_OUVERTE, TERMINEE_DECLAREE
from domaines.avancement.services import acces
from socle.synchronisation import JeuReference


def fiches_route(utilisateur: Any) -> Any:
    ouvertes = selecteurs.fiches(utilisateur.pk).filter(statut=FICHE_OUVERTE)
    return s.FicheRouteSerializer(ouvertes, many=True).data


def etapes_a_valider(utilisateur: Any) -> Any:
    couverts = acces.chantiers_couverts(utilisateur, "etapes", "VALIDER")
    etapes = selecteurs.etapes(couverts).filter(
        statut=TERMINEE_DECLAREE, etape_modele__controle_requis=True
    )
    return s.LigneEtapeSerializer(etapes, many=True).data


JEUX = (
    JeuReference("fiches_route", fiches_route, "fiches-route"),
    JeuReference("etapes_a_valider", etapes_a_valider, "etapes", "VALIDER"),
)
