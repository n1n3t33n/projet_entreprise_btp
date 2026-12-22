"""Jeux de référence du stock téléchargés par le mobile (EF-SYN-04).
Déclarés par ``stock/apps.py``.

  * ``stock`` — l'arborescence chantier › magasin › familles, sous la forme
    de ``GET /api/stock/arborescence`` ;
  * ``magasins_stock`` — pour chaque magasin couvert, ses lignes de stock
    (forme de ``GET /api/magasins/{id}/stock``) et les logements de son
    chantier, destinations d'une sortie (F-14) : sans elles, le téléphone ne
    peut ni afficher les quantités ni saisir un mouvement hors ligne ;
  * ``mouvements_a_valider`` — les sorties en attente de décision, forme de
    ``GET /api/mouvements/a-valider`` (EF-STK-09 hors ligne).
"""

from typing import Any

from domaines.organisation import selecteurs as selecteurs_organisation
from domaines.stock import selecteurs
from domaines.stock.api import serialiseurs as s
from domaines.stock.services import acces, parametres
from socle.synchronisation import JeuReference

# Même plafond que la route REST des mouvements à valider.
MOUVEMENTS_A_VALIDER_MAX = 1000


def _magasins(utilisateur: Any) -> Any:
    couverts = acces.magasins_couverts(utilisateur, "stock", "LIRE")
    magasins = selecteurs_organisation.magasins()
    if couverts is not None:
        magasins = magasins.filter(id_magasin__in=couverts)
    return magasins


def stock(utilisateur: Any) -> Any:
    return s.NoeudStockSerializer(selecteurs.arborescence(_magasins(utilisateur)), many=True).data


def magasins_stock(utilisateur: Any) -> list[dict[str, Any]]:
    return [
        {
            "id_magasin": str(magasin.pk),
            "code": magasin.code,
            "nom": magasin.nom,
            "id_chantier": str(magasin.chantier_id),
            "lignes": s.LigneStockSerializer(selecteurs.lignes_stock(magasin.pk), many=True).data,
            "logements": [
                {"id_logement": str(logement.pk), "numero": logement.numero}
                for logement in selecteurs_organisation.logements_du_chantier(
                    str(magasin.chantier_id)
                )
            ],
        }
        for magasin in _magasins(utilisateur)
    ]


def mouvements_a_valider(utilisateur: Any) -> Any:
    couverts = acces.magasins_couverts(utilisateur, "mouvements", "VALIDER")
    lignes = selecteurs.en_attente(couverts)[:MOUVEMENTS_A_VALIDER_MAX]
    return s.MouvementSerializer(
        lignes, many=True, context={"parametres": parametres.ParametresParChantier()}
    ).data


JEUX = (
    JeuReference("stock", stock, "stock"),
    JeuReference("magasins_stock", magasins_stock, "stock"),
    JeuReference("mouvements_a_valider", mouvements_a_valider, "mouvements", "VALIDER"),
)
