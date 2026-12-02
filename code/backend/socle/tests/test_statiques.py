"""Fichiers statiques selon l'environnement : le manifeste de whitenoise
exige « collectstatic », lancé seulement à la publication. Hors production,
les pages qui chargent des feuilles de style (administration, Swagger)
doivent s'afficher sans lui."""

import importlib
from pathlib import Path
from types import ModuleType

import pytest
from django.test import Client, override_settings

pytestmark = pytest.mark.django_db


def _reglages(nom: str) -> ModuleType:
    return importlib.import_module(f"configuration.reglages.{nom}")


def test_la_page_de_connexion_admin_s_affiche_en_developpement() -> None:
    developpement = _reglages("developpement")
    with override_settings(
        STORAGES=developpement.STORAGES,
        STATIC_ROOT=getattr(developpement, "STATIC_ROOT", None),
    ):
        reponse = Client().get("/admin/login/")
    assert reponse.status_code == 200


def test_la_production_garde_le_manifeste_et_son_dossier() -> None:
    # Lu comme texte : importer les réglages de production exigerait leurs
    # variables d'environnement.
    fichier = Path(_reglages("base").__file__ or "").with_name("production.py")
    texte = fichier.read_text(encoding="utf-8")
    assert "CompressedManifestStaticFilesStorage" in texte
    assert "STATIC_ROOT = " in texte
