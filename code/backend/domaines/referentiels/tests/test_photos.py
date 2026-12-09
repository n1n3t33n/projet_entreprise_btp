"""Photo d'article : envoi, lecture, retrait, normalisation et refus."""

from collections.abc import Callable
from io import BytesIO
from typing import Any

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APIClient

from domaines.referentiels import photos
from domaines.referentiels.models import Article, PhotoArticle, UniteMesure
from socle.erreurs import ErreurApi

pytestmark = pytest.mark.django_db

Client = Callable[..., APIClient]


@pytest.fixture
def article(db: Any) -> Article:
    unite = UniteMesure.objects.create(code_unite="SAC", libelle="sac", type_unite="MASSE")
    return Article.objects.create(
        code="A0001", designation="Ciment", origine="ACHAT", unite_mesure=unite
    )


def _image(format_image: str = "PNG", taille: tuple[int, int] = (64, 48), **options: Any) -> bytes:
    tampon = BytesIO()
    Image.new("RGB", taille, (200, 120, 40)).save(tampon, format=format_image, **options)
    return tampon.getvalue()


def _envoyer(client: APIClient, article: Article, contenu: bytes, nom: str = "photo.png") -> Any:
    return client.put(
        f"/api/referentiels/articles/{article.id_article}/photo",
        {"photo": SimpleUploadedFile(nom, contenu)},
        format="multipart",
    )


def test_une_photo_s_envoie_puis_se_relit_en_webp(
    client_authentifie: Client, article: Article
) -> None:
    client = client_authentifie()
    reponse = _envoyer(client, article, _image())
    assert reponse.status_code == 200
    assert reponse.json()["photo_maj"] is not None

    lecture = client.get(f"/api/referentiels/articles/{article.id_article}/photo")
    assert lecture.status_code == 200
    assert lecture["Content-Type"] == "image/webp"
    assert Image.open(BytesIO(lecture.content)).format == "WEBP"


def test_la_photo_est_reduite_et_sans_metadonnees(article: Article) -> None:
    exif = Image.Exif()
    exif[0x010F] = "Fabricant du telephone"  # Make
    grande = _image("JPEG", (3000, 1500), exif=exif.tobytes())

    photo = photos.normaliser(BytesIO(grande))

    assert max(photo.largeur, photo.hauteur) == photos.COTE_MAX_PX
    relue = Image.open(BytesIO(photo.contenu))
    assert not relue.getexif()


@pytest.mark.parametrize(
    ("contenu", "nom"),
    [
        (b"ceci n'est pas une image", "faux.png"),
        (_image("GIF"), "anime.gif"),
    ],
)
def test_un_fichier_hors_formats_est_refuse(
    client_authentifie: Client, article: Article, contenu: bytes, nom: str
) -> None:
    reponse = _envoyer(client_authentifie(), article, contenu, nom)
    assert reponse.status_code == 400
    assert not PhotoArticle.objects.exists()


def test_une_image_trop_lourde_est_refusee() -> None:
    trop_lourde = BytesIO(b"\0" * (photos.TAILLE_MAX_OCTETS + 1))
    with pytest.raises(ErreurApi) as erreur:
        photos.normaliser(trop_lourde)
    assert erreur.value.statut == 400


def test_un_envoi_sans_fichier_est_refuse(client_authentifie: Client, article: Article) -> None:
    reponse = client_authentifie().put(
        f"/api/referentiels/articles/{article.id_article}/photo", {}, format="multipart"
    )
    assert reponse.status_code == 400


def test_la_photo_se_retire(client_authentifie: Client, article: Article) -> None:
    client = client_authentifie()
    _envoyer(client, article, _image())
    adresse = f"/api/referentiels/articles/{article.id_article}/photo"
    assert client.delete(adresse).status_code == 204
    assert client.get(adresse).status_code == 404


def test_un_lecteur_voit_la_photo_sans_pouvoir_la_changer(
    client_authentifie: Client, article: Article
) -> None:
    from domaines.identite.models import DroitAccorde

    _envoyer(client_authentifie(), article, _image())
    DroitAccorde.objects.create(
        role_id="TECHNICIEN", permission_id="api.articles.lire", portee="GLOBALE"
    )
    lecteur = client_authentifie("TECHNICIEN")
    adresse = f"/api/referentiels/articles/{article.id_article}/photo"
    assert lecteur.get(adresse).status_code == 200
    assert _envoyer(lecteur, article, _image()).status_code == 403
    assert lecteur.delete(adresse).status_code == 403


def test_le_catalogue_donne_la_date_de_photo_sans_requete_par_article(
    client_authentifie: Client,
    article: Article,
    django_assert_max_num_queries: Callable[..., Any],
) -> None:
    client = client_authentifie()
    _envoyer(client, article, _image())
    Article.objects.create(
        code="A0002", designation="Sable", origine="ACHAT", unite_mesure=article.unite_mesure
    )
    # Authentification et droits compris : le nombre ne dépend pas du nombre
    # d'articles.
    with django_assert_max_num_queries(8):
        corps = client.get("/api/referentiels/articles").json()
    par_code = {ligne["code"]: ligne for ligne in corps}
    assert par_code["A0001"]["photo_maj"] is not None
    assert par_code["A0002"]["photo_maj"] is None
