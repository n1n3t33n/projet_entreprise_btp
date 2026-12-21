"""Pages HTML de la documentation de l'API (Swagger, ReDoc), côté navigateur.

Ces pages restent protégées (droit « technique / documentation / LIRE »).
Une personne non connectée qui les ouvre dans un navigateur recevait une
réponse JSON 401 brute, et les adresses voisines (« / », « /api/ »,
« /api/docs/ ») n'existaient pas : en développement, Django affichait alors
sa page d'erreur technique jaune. Désormais :

- les adresses voisines mènent à Swagger ;
- sans connexion, Swagger et ReDoc renvoient vers la connexion de
  l'administration, puis reviennent sur la page demandée.

Le schéma OpenAPI lui-même (JSON, lu par des outils) garde ses réponses
401 / 403 : un outil n'a que faire d'une page de connexion.
"""

from typing import Any

from django.contrib.auth.views import redirect_to_login
from django.http import HttpResponseBase
from django.urls import reverse
from drf_spectacular.views import SpectacularRedocView, SpectacularSwaggerView
from rest_framework.exceptions import AuthenticationFailed, NotAuthenticated
from rest_framework.request import Request


def _vers_connexion(request: Request, exc: Exception) -> HttpResponseBase | None:
    """Redirection vers la connexion si l'échec tient à l'absence de connexion."""
    if isinstance(exc, (NotAuthenticated, AuthenticationFailed)):
        return redirect_to_login(request.get_full_path(), login_url=reverse("admin:login"))
    return None


class PageSwagger(SpectacularSwaggerView):
    """Swagger UI ; sans connexion, renvoie vers la connexion."""

    def handle_exception(self, exc: Exception) -> Any:
        return _vers_connexion(self.request, exc) or super().handle_exception(exc)


class PageRedoc(SpectacularRedocView):
    """ReDoc ; sans connexion, renvoie vers la connexion."""

    def handle_exception(self, exc: Exception) -> Any:
        return _vers_connexion(self.request, exc) or super().handle_exception(exc)
