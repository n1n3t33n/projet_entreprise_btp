"""Génère les guides PDF de ChantierSync à partir de leurs sources Markdown.

Chaque guide (``guide-*.md`` de ce dossier) devient un PDF dans le dossier
parent (``cadrage/guide/``). Le Markdown est d'abord converti en HTML mis en
page (``style.css``), puis imprimé en PDF par Google Chrome ou Microsoft Edge
en mode sans interface : aucun autre outil n'est nécessaire.

Une ligne ``<!-- inclure: chemin -->`` insère un autre fichier Markdown
(chemin relatif à ce dossier) ; le guide de test reprend ainsi le guide de
test de l'API (``cadrage/api/guide-de-test-api.md``) sans le recopier.

Utilisation (PowerShell, depuis ce dossier) :
    python -m pip install markdown
    python generer_pdf.py            # tous les guides
    python generer_pdf.py guide-utilisation.md
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import markdown

DOSSIER = Path(__file__).resolve().parent
SORTIE = DOSSIER.parent
NAVIGATEURS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    "google-chrome",
    "chromium",
]
INCLUSION = re.compile(r"^<!--\s*inclure:\s*(.+?)\s*-->\s*$", re.MULTILINE)


def trouver_navigateur() -> str:
    """Rend le chemin du premier navigateur disponible pour l'impression."""
    for candidat in NAVIGATEURS:
        if Path(candidat).is_file() or shutil.which(candidat):
            return candidat
    raise SystemExit("Aucun navigateur Chrome ou Edge trouvé pour imprimer en PDF.")


def lire_avec_inclusions(fichier: Path) -> str:
    """Lit un Markdown et remplace chaque ligne d'inclusion par le fichier visé."""
    texte = fichier.read_text(encoding="utf-8")

    def inclure(correspondance: re.Match[str]) -> str:
        cible = (fichier.parent / correspondance.group(1)).resolve()
        contenu = cible.read_text(encoding="utf-8")
        # Les titres du fichier inclus descendent d'un niveau : il devient une
        # partie du guide et non un document à part.
        return re.sub(r"^(#{1,5}) ", r"#\1 ", contenu, flags=re.MULTILINE)

    return INCLUSION.sub(inclure, texte)


def en_html(fichier: Path) -> str:
    """Convertit un guide en page HTML complète, prête à imprimer."""
    corps = markdown.markdown(
        lire_avec_inclusions(fichier),
        extensions=["tables", "fenced_code", "toc", "attr_list", "md_in_html", "sane_lists"],
        extension_configs={"toc": {"toc_depth": "2-3"}},
    )
    titre = re.search(r"<h1[^>]*>(.*?)</h1>", corps)
    style = (DOSSIER / "style.css").read_text(encoding="utf-8")
    return (
        "<!doctype html><html lang='fr'><head><meta charset='utf-8'>"
        f"<title>{re.sub('<[^>]+>', '', titre.group(1)) if titre else fichier.stem}</title>"
        f"<base href='{DOSSIER.as_uri()}/'><style>{style}</style></head>"
        f"<body>{corps}</body></html>"
    )


def imprimer(navigateur: str, html: str, pdf: Path) -> None:
    """Imprime le HTML en PDF avec le navigateur sans interface."""
    with tempfile.TemporaryDirectory() as temporaire:
        page = Path(temporaire) / "guide.html"
        page.write_text(html, encoding="utf-8")
        commande = [
            navigateur,
            "--headless=new",
            "--disable-gpu",
            "--no-pdf-header-footer",
            "--allow-file-access-from-files",
            f"--user-data-dir={Path(temporaire) / 'profil'}",
            f"--print-to-pdf={pdf}",
            page.as_uri(),
        ]
        subprocess.run(commande, check=True, capture_output=True, timeout=180)
    if not pdf.is_file() or pdf.stat().st_size == 0:
        raise SystemExit(f"Échec de l'impression de {pdf.name}.")


def main(noms: list[str]) -> None:
    navigateur = trouver_navigateur()
    guides = [DOSSIER / nom for nom in noms] or sorted(DOSSIER.glob("guide-*.md"))
    for guide in guides:
        pdf = SORTIE / f"{guide.stem}.pdf"
        imprimer(navigateur, en_html(guide), pdf)
        print(f"{pdf.name} : {pdf.stat().st_size // 1024} Ko")


if __name__ == "__main__":
    os.chdir(DOSSIER)
    main(sys.argv[1:])
