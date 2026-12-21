"""Routes racines du backend ChantierSync.

Tout est sous « /api », chemin déjà attendu par les deux fronts
(``VITE_API_BASE_URL=http://localhost:8000/api`` ; mobile ``…/api``).
Aucune version dans l'URL : le contrat simulé des fronts n'en a pas.

La documentation (schéma OpenAPI, Swagger, ReDoc — exigence 6.9) est servie
en production mais protégée : il faut le droit « technique / documentation /
LIRE » de la matrice. Elle accepte le jeton porteur ou la session de
l'administration. Dans un navigateur, « / », « /api/ » et « /api/docs/ »
mènent à Swagger ; sans connexion, Swagger et ReDoc renvoient vers la
connexion de l'administration (voir socle.pages_documentation).
"""

from django.contrib import admin
from django.urls import URLPattern, URLResolver, include, path, reverse_lazy
from django.views.generic import RedirectView
from drf_spectacular.views import SpectacularAPIView
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import IsAuthenticated

from domaines.identite.authentification import AuthentificationParJeton
from domaines.identite.constantes import ACTION_LIRE, MODULE_TECHNIQUE
from domaines.identite.permissions import ADroit
from socle import metriques, sante
from socle.pages_documentation import PageRedoc, PageSwagger

PROTECTION_DOCUMENTATION = {
    "authentication_classes": [AuthentificationParJeton, SessionAuthentication],
    "permission_classes": [IsAuthenticated, ADroit(MODULE_TECHNIQUE, "documentation", ACTION_LIRE)],
}

# Métriques d'exploitation (6.6) : jeton porteur et droit « technique /
# metriques / LIRE ». Le socle ne connaît pas la matrice des droits ; c'est
# ici, à l'assemblage, qu'on la branche.
PROTECTION_METRIQUES = {
    "permission_classes": [IsAuthenticated, ADroit(MODULE_TECHNIQUE, "metriques", ACTION_LIRE)],
}

# Adresses qu'on tape naturellement pour trouver la documentation : sans
# elles, Django répondait par sa page d'erreur 404 (jaune en développement).
VERS_DOCUMENTATION = RedirectView.as_view(url=reverse_lazy("docs-swagger"))

routes_api: list[URLPattern | URLResolver] = [
    path("sante/vivacite", sante.vivacite, name="sante-vivacite"),
    path("sante/aptitude", sante.aptitude, name="sante-aptitude"),
    path("metriques", metriques.VueMetriques.as_view(**PROTECTION_METRIQUES), name="metriques"),
    path("", include("domaines.identite.api.routes")),
    path("", include("domaines.organisation.api.routes")),
    path("", include("domaines.referentiels.api.routes")),
    path("", include("domaines.stock.api.routes")),
    path("", include("domaines.avancement.api.routes")),
    path("", include("domaines.synchronisation.api.routes")),
    path("", include("domaines.notifications.api.routes")),
    path("", include("domaines.pilotage.api.routes")),
    path("", include("domaines.acquereur.api.routes")),
    path("schema/", SpectacularAPIView.as_view(**PROTECTION_DOCUMENTATION), name="schema"),
    path(
        "docs/swagger/",
        PageSwagger.as_view(url_name="schema", **PROTECTION_DOCUMENTATION),
        name="docs-swagger",
    ),
    path(
        "docs/redoc/",
        PageRedoc.as_view(url_name="schema", **PROTECTION_DOCUMENTATION),
        name="docs-redoc",
    ),
    path("docs/", VERS_DOCUMENTATION),
    path("", VERS_DOCUMENTATION),
]

urlpatterns = [
    path("api/", include(routes_api)),
    path("admin/", admin.site.urls),
    path("", VERS_DOCUMENTATION),
]

# Erreurs hors des vues de l'API : même format JSON que l'API.
handler404 = "socle.erreurs.page_introuvable"
handler500 = "socle.erreurs.erreur_serveur"
