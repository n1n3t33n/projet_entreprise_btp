"""Photo d'un article : contrôle, normalisation et enregistrement.

Une image envoyée n'est jamais conservée telle quelle. Le serveur :
  * refuse un fichier trop lourd avant même de le lire en entier ;
  * reconnaît le format par son contenu (Pillow), pas par son nom ni par le
    type annoncé par le client : seuls JPEG, PNG et WebP sont acceptés ;
  * refuse une image démesurée (protection contre les « bombes » de
    décompression) ;
  * la redresse selon son orientation EXIF, la réduit à 1024 px de côté au
    plus, puis la ré-encode en WebP. Le ré-encodage retire toutes les
    métadonnées (position GPS du téléphone, appareil…) et tout contenu
    étranger glissé dans le fichier.
"""

from dataclasses import dataclass
from io import BytesIO
from typing import IO

from django.db import transaction
from PIL import Image, ImageOps, UnidentifiedImageError

from domaines.referentiels.models import Article, PhotoArticle
from socle.api_outils import donnee_invalide

CHAMP_PHOTO = "photo"
TAILLE_MAX_OCTETS = 5 * 1024 * 1024
PIXELS_MAX = 40_000_000
COTE_MAX_PX = 1024
QUALITE_WEBP = 82
FORMATS_ACCEPTES = frozenset({"JPEG", "PNG", "WEBP"})
TYPE_MIME_SORTIE = "image/webp"


@dataclass(frozen=True)
class PhotoNormalisee:
    contenu: bytes
    largeur: int
    hauteur: int


def _ouvrir(octets: bytes) -> Image.Image:
    try:
        # verify() contrôle la structure du fichier sans le décoder ; l'image
        # doit ensuite être rouverte pour être lue.
        with Image.open(BytesIO(octets)) as controle:
            if controle.format not in FORMATS_ACCEPTES:
                raise donnee_invalide(CHAMP_PHOTO, "Formats acceptés : JPEG, PNG ou WebP.")
            controle.verify()
        image = Image.open(BytesIO(octets))
        if image.width * image.height > PIXELS_MAX:
            raise donnee_invalide(CHAMP_PHOTO, "Cette image est trop grande.")
        image.load()
    except (UnidentifiedImageError, OSError, SyntaxError, Image.DecompressionBombError) as erreur:
        raise donnee_invalide(CHAMP_PHOTO, "Ce fichier n'est pas une image lisible.") from erreur
    return image


def normaliser(fichier: IO[bytes]) -> PhotoNormalisee:
    """Contrôle l'image reçue et la convertit au format de stockage."""
    octets = fichier.read(TAILLE_MAX_OCTETS + 1)
    if not octets:
        raise donnee_invalide(CHAMP_PHOTO, "Aucune image reçue.")
    if len(octets) > TAILLE_MAX_OCTETS:
        raise donnee_invalide(CHAMP_PHOTO, "L'image dépasse 5 Mo.")

    image = ImageOps.exif_transpose(_ouvrir(octets))
    image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
    image.thumbnail((COTE_MAX_PX, COTE_MAX_PX))

    sortie = BytesIO()
    image.save(sortie, format="WEBP", quality=QUALITE_WEBP, method=4)
    return PhotoNormalisee(contenu=sortie.getvalue(), largeur=image.width, hauteur=image.height)


@transaction.atomic
def enregistrer(article: Article, fichier: IO[bytes]) -> PhotoArticle:
    """Remplace la photo de l'article par l'image reçue, normalisée."""
    photo = normaliser(fichier)
    enregistree, _ = PhotoArticle.objects.update_or_create(
        article=article,
        defaults={
            "contenu": photo.contenu,
            "type_mime": TYPE_MIME_SORTIE,
            "largeur": photo.largeur,
            "hauteur": photo.hauteur,
        },
    )
    return enregistree


def retirer(article: Article) -> None:
    """Supprime la photo de l'article ; sans photo, ne fait rien."""
    PhotoArticle.objects.filter(article=article).delete()
