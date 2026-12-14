"""Tests du rapport de tests (bibliothèque standard, sans Django).

python -m unittest outils/test_rapport_tests.py      (depuis code/)
"""

import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import rapport_tests as rapport  # noqa: E402

JUNIT = """<?xml version="1.0"?>
<testsuites><testsuite name="s" tests="4">
  <testcase classname="mod" name="ok" time="0.5"/>
  <testcase classname="mod" name="ko" time="0.25"><failure message="attendu 1, reçu 2">trace</failure></testcase>
  <testcase classname="mod" name="erreur" time="0"><error message="plantage"/></testcase>
  <testcase classname="mod" name="saute" time="0"><skipped/></testcase>
</testsuite></testsuites>"""

DART = [
    {"type": "testStart", "test": {"id": 1, "name": "chargement"}},
    {"type": "testDone", "testID": 1, "result": "success", "hidden": True},
    {"type": "testStart", "test": {"id": 2, "name": "passe"}},
    {"type": "testDone", "testID": 2, "result": "success", "hidden": False},
    {"type": "testStart", "test": {"id": 3, "name": "casse"}},
    {"type": "error", "testID": 3, "error": "Expected: 1\n  Actual: 2"},
    {"type": "testDone", "testID": 3, "result": "failure", "hidden": False},
    {"type": "done", "success": False, "time": 4200},
]


class RapportTests(unittest.TestCase):
    def setUp(self) -> None:
        self._temporaire = tempfile.TemporaryDirectory()
        self.dossier = Path(self._temporaire.name)

    def tearDown(self) -> None:
        self._temporaire.cleanup()

    def _ecrire(self, relatif: str, contenu: str) -> None:
        chemin = self.dossier / relatif
        chemin.parent.mkdir(parents=True, exist_ok=True)
        chemin.write_text(contenu, encoding="utf-8")

    def test_junit_compte_reussites_echecs_erreurs_et_ignores(self) -> None:
        self._ecrire("backend/tests.xml", JUNIT)
        bilan = rapport.lire_suite(self.dossier, rapport.SUITES[0])
        self.assertEqual(
            (bilan.total, bilan.reussis, bilan.echecs, bilan.ignores), (4, 1, 2, 1)
        )
        self.assertEqual(bilan.detail_echecs[0].message, "attendu 1, reçu 2")
        self.assertAlmostEqual(bilan.duree_s, 0.75)

    def test_dart_ignore_les_tests_caches_et_garde_le_message(self) -> None:
        self._ecrire("mobile/tests.json", "\n".join(json.dumps(e) for e in DART))
        bilan = rapport.lire_suite(self.dossier, rapport.SUITES[3])
        self.assertEqual((bilan.total, bilan.reussis, bilan.echecs), (2, 1, 1))
        self.assertEqual(bilan.detail_echecs[0].nom, "casse")
        self.assertIn("Actual: 2", bilan.detail_echecs[0].message)
        self.assertAlmostEqual(bilan.duree_s, 4.2)

    def test_rapport_illisible_compte_comme_echec(self) -> None:
        self._ecrire("web/unitaires.xml", "<pas du xml")
        bilan = rapport.lire_suite(self.dossier, rapport.SUITES[1])
        self.assertEqual(bilan.statut, "échec")

    def test_suite_absente_est_jamais_lancee(self) -> None:
        self.assertEqual(
            rapport.lire_suite(self.dossier, rapport.SUITES[2]).statut, "jamais lancé"
        )

    def test_verdict_echoue_sur_un_controle_en_echec(self) -> None:
        self.assertEqual(rapport.verdict({}, [{"statut": "echec"}]), "échec")
        self.assertEqual(rapport.verdict({}, []), "aucune exécution")

    def test_generer_ecrit_les_trois_fichiers_et_n_empile_pas_l_historique(
        self,
    ) -> None:
        self._ecrire("backend/tests.xml", JUNIT)
        controle = {"partie": "web", "nom": "tsc", "statut": "reussi"}
        self._ecrire("controles.json", "﻿" + json.dumps(controle))
        page = rapport.generer(self.dossier)
        rapport.generer(self.dossier)
        html = page.read_text(encoding="utf-8")
        self.assertIn("✘ échec", html)
        self.assertIn("mod › ko", html)
        self.assertTrue((self.dossier / "RAPPORT.md").is_file())
        historique = (
            (self.dossier / "historique.csv").read_text(encoding="utf-8").splitlines()
        )
        self.assertEqual(
            len(historique), 2
        )  # en-tête + une seule exécution, même relu deux fois

    def test_les_messages_sont_echappes_dans_la_page(self) -> None:
        self._ecrire(
            "backend/tests.xml",
            '<testsuite><testcase name="x"><failure message="&lt;script&gt;"/></testcase></testsuite>',
        )
        html = rapport.generer(self.dossier).read_text(encoding="utf-8")
        self.assertNotIn("<script>", html)
        self.assertIn("&lt;script&gt;", html)


if __name__ == "__main__":
    unittest.main()
