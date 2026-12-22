"""Composition des équipes (EF-REF-06) : l'administrateur et le chef de
chantier composent, le responsable technique consulte (arbitrage du
2026-12-22) ; une appartenance se clôt, ne se supprime pas ; tout est tracé
(RG-D9)."""

from datetime import date, timedelta
from typing import Any

import pytest
from django.core.cache import cache
from django.utils import timezone

from domaines.identite.constantes import AUDIT_AJOUT_MEMBRE_EQUIPE, AUDIT_CREATION_EQUIPE
from domaines.identite.demo import accorder_droits_demo
from domaines.identite.models import Equipe, JournalAudit, MembreEquipe
from domaines.organisation.models import ParametreApplication

pytestmark = pytest.mark.django_db

URL = "/api/equipes"


@pytest.fixture
def chef(client_authentifie: Any) -> Any:
    accorder_droits_demo("CHEF_CHANTIER")
    return client_authentifie(role="CHEF_CHANTIER")


@pytest.fixture
def equipe() -> Equipe:
    return Equipe.objects.create(code="GO-A", libelle="Gros œuvre — équipe A")


def _membres(client: Any, equipe: Equipe) -> list[dict[str, Any]]:
    reponse = client.get(f"{URL}/{equipe.pk}/membres")
    assert reponse.status_code == 200
    return list(reponse.json())


def test_le_chef_de_chantier_cree_une_equipe_au_code_unique(chef: Any) -> None:
    reponse = chef.post(URL, {"code": "so-b", "libelle": "Second œuvre"}, format="json")
    assert reponse.status_code == 201
    assert reponse.json()["code"] == "SO-B"
    assert JournalAudit.objects.filter(action=AUDIT_CREATION_EQUIPE).count() == 1

    double = chef.post(URL, {"code": "SO-B", "libelle": "Autre"}, format="json")
    assert double.status_code == 409
    assert double.json()["motif"] == "CODE_DEJA_PRIS"


def test_l_administrateur_compose_aussi_les_equipes(client_authentifie: Any) -> None:
    admin = client_authentifie(role="ADMINISTRATEUR")
    assert (
        admin.post(URL, {"code": "EL", "libelle": "Électricité"}, format="json").status_code == 201
    )


def test_le_responsable_technique_consulte_sans_composer(
    client_authentifie: Any, equipe: Equipe
) -> None:
    accorder_droits_demo("RESPONSABLE_TECHNIQUE")
    rt = client_authentifie(role="RESPONSABLE_TECHNIQUE")
    assert rt.get(URL).status_code == 200
    assert rt.get(f"{URL}/{equipe.pk}/membres").status_code == 200
    assert rt.post(URL, {"code": "X", "libelle": "X"}, format="json").status_code == 403
    assert rt.get(f"{URL}/candidats").status_code == 403


def test_un_technicien_ne_voit_pas_les_equipes(client_authentifie: Any) -> None:
    accorder_droits_demo("TECHNICIEN")
    assert client_authentifie(role="TECHNICIEN").get(URL).status_code == 403


def test_ajouter_un_membre_puis_le_nommer_chef(
    chef: Any, equipe: Equipe, fabrique_utilisateur: Any
) -> None:
    macon = fabrique_utilisateur(role="TECHNICIEN", prenom="Adama", nom="Koné")
    ajout = chef.post(
        f"{URL}/{equipe.pk}/membres",
        {"utilisateur_id_utilisateur": str(macon.pk)},
        format="json",
    )
    assert ajout.status_code == 201
    corps = ajout.json()
    assert corps["nom_utilisateur"] == "Adama Koné"
    assert corps["en_cours"] is True
    assert corps["est_chef_equipe"] is False
    assert JournalAudit.objects.filter(action=AUDIT_AJOUT_MEMBRE_EQUIPE).count() == 1

    double = chef.post(
        f"{URL}/{equipe.pk}/membres",
        {"utilisateur_id_utilisateur": str(macon.pk)},
        format="json",
    )
    assert double.status_code == 409
    assert double.json()["motif"] == "DEJA_MEMBRE"

    chefferie = chef.put(
        f"{URL}/{equipe.pk}/membres/{macon.pk}", {"est_chef_equipe": True}, format="json"
    )
    assert chefferie.status_code == 200
    assert chefferie.json()["est_chef_equipe"] is True
    liste = chef.get(URL).json()
    assert liste[0]["nombre_membres"] == 1


def test_une_appartenance_close_se_rouvre_sans_doublon(
    chef: Any, equipe: Equipe, fabrique_utilisateur: Any
) -> None:
    macon = fabrique_utilisateur(role="TECHNICIEN")
    debut = timezone.localdate() - timedelta(days=30)
    MembreEquipe.objects.create(equipe=equipe, utilisateur=macon, date_debut=debut)
    hier = timezone.localdate() - timedelta(days=1)

    fin = chef.put(
        f"{URL}/{equipe.pk}/membres/{macon.pk}",
        {"est_chef_equipe": False, "date_fin": hier.isoformat()},
        format="json",
    )
    assert fin.status_code == 200
    assert fin.json()["en_cours"] is False
    assert chef.get(URL).json()[0]["nombre_membres"] == 0

    retour = chef.post(
        f"{URL}/{equipe.pk}/membres",
        {"utilisateur_id_utilisateur": str(macon.pk)},
        format="json",
    )
    assert retour.status_code == 201
    assert retour.json()["en_cours"] is True
    assert MembreEquipe.objects.filter(equipe=equipe, utilisateur=macon).count() == 1


def test_la_date_de_fin_ne_precede_pas_l_arrivee(
    chef: Any, equipe: Equipe, fabrique_utilisateur: Any
) -> None:
    macon = fabrique_utilisateur(role="TECHNICIEN")
    MembreEquipe.objects.create(equipe=equipe, utilisateur=macon, date_debut=date(2026, 9, 10))
    reponse = chef.put(
        f"{URL}/{equipe.pk}/membres/{macon.pk}",
        {"est_chef_equipe": False, "date_fin": "2026-09-01"},
        format="json",
    )
    assert reponse.status_code == 400
    assert reponse.json()["motif"] == "DATES_INCOHERENTES"


def test_ni_acquereur_ni_equipe_desactivee(
    chef: Any, equipe: Equipe, fabrique_utilisateur: Any
) -> None:
    client = fabrique_utilisateur(role="ACQUEREUR")
    refus = chef.post(
        f"{URL}/{equipe.pk}/membres",
        {"utilisateur_id_utilisateur": str(client.pk)},
        format="json",
    )
    assert refus.status_code == 400
    assert refus.json()["motif"] == "MEMBRE_INVALIDE"

    candidats = {c["id_utilisateur"] for c in chef.get(f"{URL}/candidats").json()}
    assert str(client.pk) not in candidats

    desactivation = chef.put(
        f"{URL}/{equipe.pk}", {"libelle": equipe.libelle, "actif": False}, format="json"
    )
    assert desactivation.status_code == 200
    macon = fabrique_utilisateur(role="TECHNICIEN")
    bloque = chef.post(
        f"{URL}/{equipe.pk}/membres",
        {"utilisateur_id_utilisateur": str(macon.pk)},
        format="json",
    )
    assert bloque.status_code == 409
    assert bloque.json()["motif"] == "EQUIPE_INACTIVE"
    assert _membres(chef, equipe) == []


def _chefs_multiples(permis: bool) -> None:
    ParametreApplication.objects.filter(cle="plusieurs_chefs_equipe").update(
        valeur="true" if permis else "false"
    )
    cache.clear()


def _ajouter(client: Any, equipe: Equipe, compte: Any, chef: bool = False) -> Any:
    return client.post(
        f"{URL}/{equipe.pk}/membres",
        {"utilisateur_id_utilisateur": str(compte.pk), "est_chef_equipe": chef},
        format="json",
    )


def test_plusieurs_chefs_par_equipe_sont_permis_par_defaut(
    chef: Any, equipe: Equipe, fabrique_utilisateur: Any
) -> None:
    premier = fabrique_utilisateur(role="TECHNICIEN")
    second = fabrique_utilisateur(role="TECHNICIEN")
    assert _ajouter(chef, equipe, premier, chef=True).status_code == 201
    assert _ajouter(chef, equipe, second, chef=True).status_code == 201


def test_un_seul_chef_quand_l_entreprise_le_choisit(
    chef: Any, equipe: Equipe, fabrique_utilisateur: Any
) -> None:
    _chefs_multiples(False)
    premier = fabrique_utilisateur(role="TECHNICIEN", prenom="Fatou", nom="Sanogo")
    second = fabrique_utilisateur(role="TECHNICIEN")
    assert _ajouter(chef, equipe, premier, chef=True).status_code == 201

    # À l'ajout comme à la nomination, le second chef est refusé.
    refus = _ajouter(chef, equipe, second, chef=True)
    assert refus.status_code == 409
    assert refus.json()["motif"] == "CHEF_DEJA_NOMME"
    assert "Fatou Sanogo" in refus.json()["message"]
    assert _ajouter(chef, equipe, second).status_code == 201
    nomination = chef.put(
        f"{URL}/{equipe.pk}/membres/{second.pk}", {"est_chef_equipe": True}, format="json"
    )
    assert nomination.json()["motif"] == "CHEF_DEJA_NOMME"

    # Le chef en poste garde son rôle (sa ligne se modifie librement), puis
    # le cède : le second peut alors être nommé.
    url_premier = f"{URL}/{equipe.pk}/membres/{premier.pk}"
    assert chef.put(url_premier, {"est_chef_equipe": True}, format="json").status_code == 200
    assert chef.put(url_premier, {"est_chef_equipe": False}, format="json").status_code == 200
    nomination = chef.put(
        f"{URL}/{equipe.pk}/membres/{second.pk}", {"est_chef_equipe": True}, format="json"
    )
    assert nomination.status_code == 200


def test_un_ancien_chef_parti_ne_bloque_pas_la_nomination(
    chef: Any, equipe: Equipe, fabrique_utilisateur: Any
) -> None:
    _chefs_multiples(False)
    ancien = fabrique_utilisateur(role="TECHNICIEN")
    nouveau = fabrique_utilisateur(role="TECHNICIEN")
    MembreEquipe.objects.create(
        equipe=equipe,
        utilisateur=ancien,
        est_chef_equipe=True,
        date_debut=date(2026, 9, 1),
        date_fin=timezone.localdate() - timedelta(days=1),
    )
    assert _ajouter(chef, equipe, nouveau, chef=True).status_code == 201
