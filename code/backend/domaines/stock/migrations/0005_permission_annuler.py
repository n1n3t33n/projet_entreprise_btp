"""Stock 0005 — l'annulation devient une permission distincte (EF-STK-11).

Jusqu'ici, annuler un mouvement exigeait ``mouvements.VALIDER``. Or le
backlog ne donne pas les mêmes profils aux deux exigences :
- EF-STK-09 (valider une sortie) : chef de chantier, responsable technique,
  gestionnaire de stock (UC-1, SQ-2) ;
- EF-STK-11 (annuler par contre-mouvement) : magasinier, gestionnaire de
  stock (UC-1).
Une permission distincte sépare donc les deux décisions. Annuler, c'est
CRÉER un contre-mouvement : la permission est ``annulations.CREER``, ce qui
reste dans les actions retenues par ``ck_permission_action`` (MPD-1) sans
toucher au schéma. Le libellé de VALIDER ne parle plus d'annulation ; les
rôles qui détenaient VALIDER reçoivent la nouvelle permission, pour qu'aucun
droit existant ne se perde.
"""

from typing import Any

from django.db import migrations

from socle import permissions_donnees

ANNULER = [("api", "annulations", "CREER", "Annuler un mouvement par contre-mouvement")]
VALIDER = ("api", "mouvements", "VALIDER")
LIBELLE_VALIDER = "Valider ou refuser une sortie soumise à validation"
ANCIEN_LIBELLE_VALIDER = "Valider ou refuser une sortie, annuler un mouvement"


def _code_valider() -> str:
    return permissions_donnees.code(*VALIDER)


def declarer(apps: Any, schema_editor: Any) -> None:
    permissions_donnees.declarer(apps, ANNULER)
    Permission = apps.get_model("identite", "Permission")
    DroitAccorde = apps.get_model("identite", "DroitAccorde")
    Permission.objects.filter(code_permission=_code_valider()).update(libelle=LIBELLE_VALIDER)
    code_annuler = permissions_donnees.code(*ANNULER[0][:3])
    # Reprise des droits existants : qui pouvait annuler le peut toujours.
    for droit in DroitAccorde.objects.filter(permission_id=_code_valider()):
        DroitAccorde.objects.get_or_create(
            role_id=droit.role_id, permission_id=code_annuler, defaults={"portee": droit.portee}
        )


def retirer(apps: Any, schema_editor: Any) -> None:
    permissions_donnees.retirer(apps, ANNULER)
    apps.get_model("identite", "Permission").objects.filter(code_permission=_code_valider()).update(
        libelle=ANCIEN_LIBELLE_VALIDER
    )


class Migration(migrations.Migration):
    dependencies = [("stock", "0004_tracabilite_appareil")]

    operations = [migrations.RunPython(declarer, retirer)]
