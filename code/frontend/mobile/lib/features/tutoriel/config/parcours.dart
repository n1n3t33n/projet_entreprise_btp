import '../../../core/navigation/onglet_role.dart';
import '../../../core/roles/role_terrain.dart';
import '../domain/modeles.dart';

// Contenu du tutoriel, en données : ajouter une étape ou une mission se fait
// ici, avec ses textes dans `lib/l10n/app_*.arb`. Les écrans n'ont rien à
// savoir du tutoriel, sinon porter un `Repere`.

/// Parcours d'un rôle, limité aux onglets qui lui sont ouverts.
ParcoursTutoriel parcoursPour(RoleTerrain role) =>
    _parcours(role).pourOnglets(ongletsPour(role));

ParcoursTutoriel _parcours(RoleTerrain role) => switch (role) {
  RoleTerrain.magasinier => ParcoursTutoriel(
    etapes: _visite(
      accueil: OngletRole.stock,
      bienvenue: (t) => t.visiteBienvenueMagasinier,
      propres: [
        _etatMagasin,
        EtapeVisite(
          onglet: OngletRole.stock,
          repere: Reperes.raccourcis,
          titre: (t) => t.visiteGestesStockTitre,
          texte: (t) => t.visiteGestesStockTexte,
        ),
        _historiqueStock,
      ],
    ),
    missions: [_sousSeuil, _ficheArticle, _mouvement, _envoi],
  ),
  RoleTerrain.gestionnaireStock => ParcoursTutoriel(
    etapes: _visite(
      accueil: OngletRole.stock,
      bienvenue: (t) => t.visiteBienvenueGestionnaire,
      propres: [
        _etatMagasin,
        EtapeVisite(
          onglet: OngletRole.stock,
          repere: Reperes.sorties,
          titre: (t) => t.visiteSortiesTitre,
          texte: (t) => t.visiteSortiesTexte,
        ),
        _historiqueStock,
      ],
    ),
    missions: [_sousSeuil, _ficheArticle, _sortieAValider, _mouvement],
  ),
  RoleTerrain.technicien => ParcoursTutoriel(
    etapes: _visite(
      accueil: OngletRole.fiches,
      bienvenue: (t) => t.visiteBienvenueTechnicien,
      propres: [
        EtapeVisite(
          onglet: OngletRole.fiches,
          repere: Reperes.principal,
          titre: (t) => t.visiteFicheTitre,
          texte: (t) => t.visiteFicheTexte,
        ),
        EtapeVisite(
          onglet: OngletRole.fiches,
          repere: Reperes.raccourcis,
          titre: (t) => t.visiteSignalerTitre,
          texte: (t) => t.visiteSignalerTexte,
        ),
        EtapeVisite(
          onglet: OngletRole.historique,
          repere: Reperes.onglet(OngletRole.historique),
          titre: (t) => t.visiteActiviteTitre,
          texte: (t) => t.visiteActiviteTexte,
        ),
      ],
    ),
    missions: [
      _ficheRoute,
      MissionTutoriel(
        code: 'detail-etape',
        onglet: OngletRole.fiches,
        titre: (t) => t.missionEtapeTitre,
        aide: (t) => t.missionEtapeAide,
      ),
      MissionTutoriel(
        code: 'journal-etape',
        onglet: OngletRole.historique,
        titre: (t) => t.missionJournalTitre,
        aide: (t) => t.missionJournalOngletAide,
      ),
      _envoi,
    ],
  ),
  RoleTerrain.chefChantier => ParcoursTutoriel(
    etapes: _visite(
      accueil: OngletRole.aValider,
      bienvenue: (t) => t.visiteBienvenueChef,
      propres: [
        EtapeVisite(
          onglet: OngletRole.aValider,
          repere: Reperes.principal,
          titre: (t) => t.visiteDecisionsTitre,
          texte: (t) => t.visiteDecisionsTexte,
        ),
        _parcoursEtapes,
        EtapeVisite(
          onglet: OngletRole.stock,
          repere: Reperes.onglet(OngletRole.stock),
          titre: (t) => t.visiteStockChefTitre,
          texte: (t) => t.visiteStockChefTexte,
        ),
      ],
    ),
    missions: [
      _controle,
      _sortieAValider,
      MissionTutoriel(
        code: 'etape-bloquee',
        onglet: OngletRole.aValider,
        titre: (t) => t.missionBlocageTitre,
        aide: (t) => t.missionBlocageAide,
      ),
      _ficheArticle,
    ],
  ),
  RoleTerrain.responsableTechnique => ParcoursTutoriel(
    etapes: _visite(
      accueil: OngletRole.aValider,
      bienvenue: (t) => t.visiteBienvenueResponsable,
      propres: [
        EtapeVisite(
          onglet: OngletRole.aValider,
          repere: Reperes.principal,
          titre: (t) => t.visiteControlesTitre,
          texte: (t) => t.visiteControlesTexte,
        ),
        _parcoursEtapes,
        EtapeVisite(
          onglet: OngletRole.aValider,
          repere: Reperes.synthese,
          titre: (t) => t.visiteSyntheseTitre,
          texte: (t) => t.visiteSyntheseTexte,
        ),
      ],
    ),
    missions: [
      _controle,
      _ficheRoute,
      MissionTutoriel(
        code: 'journal-etape',
        onglet: OngletRole.aValider,
        titre: (t) => t.missionJournalTitre,
        aide: (t) => t.missionJournalAccueilAide,
      ),
    ],
  ),
};

/// Ossature commune à tous les rôles : se repérer, ce qui est propre au
/// métier, puis la langue et l'aide.
List<EtapeVisite> _visite({
  required OngletRole accueil,
  required TexteTraduit bienvenue,
  required List<EtapeVisite> propres,
}) => [
  EtapeVisite(titre: (t) => t.visiteBienvenueTitre, texte: bienvenue),
  EtapeVisite(
    onglet: accueil,
    repere: Reperes.onglets,
    titre: (t) => t.visiteOngletsTitre,
    texte: (t) => t.visiteOngletsTexte,
  ),
  EtapeVisite(
    onglet: accueil,
    repere: Reperes.synchro,
    titre: (t) => t.visiteSynchroTitre,
    texte: (t) => t.visiteSynchroTexte,
  ),
  ...propres,
  EtapeVisite(
    onglet: OngletRole.profil,
    repere: Reperes.langue,
    titre: (t) => t.visiteLangueTitre,
    texte: (t) => t.visiteLangueTexte,
  ),
  EtapeVisite(
    onglet: OngletRole.profil,
    repere: Reperes.aide,
    titre: (t) => t.visiteAideTitre,
    texte: (t) => t.visiteAideTexte,
  ),
];

// Étapes partagées par plusieurs rôles.

final EtapeVisite _etatMagasin = EtapeVisite(
  onglet: OngletRole.stock,
  repere: Reperes.principal,
  titre: (t) => t.visiteMagasinTitre,
  texte: (t) => t.visiteMagasinTexte,
);

final EtapeVisite _historiqueStock = EtapeVisite(
  onglet: OngletRole.historique,
  repere: Reperes.onglet(OngletRole.historique),
  titre: (t) => t.visiteHistoriqueTitre,
  texte: (t) => t.visiteHistoriqueTexte,
);

final EtapeVisite _parcoursEtapes = EtapeVisite(
  onglet: OngletRole.aValider,
  repere: Reperes.parcours,
  titre: (t) => t.visiteParcoursTitre,
  texte: (t) => t.visiteParcoursTexte,
);

// Missions partagées par plusieurs rôles.

final MissionTutoriel _sousSeuil = MissionTutoriel(
  code: 'sous-seuil',
  onglet: OngletRole.stock,
  titre: (t) => t.missionSeuilTitre,
  aide: (t) => t.missionSeuilAide,
);

final MissionTutoriel _ficheArticle = MissionTutoriel(
  code: 'fiche-article',
  onglet: OngletRole.stock,
  titre: (t) => t.missionArticleTitre,
  aide: (t) => t.missionArticleAide,
);

final MissionTutoriel _mouvement = MissionTutoriel(
  code: 'retrouver-mouvement',
  onglet: OngletRole.historique,
  titre: (t) => t.missionMouvementTitre,
  aide: (t) => t.missionMouvementAide,
);

final MissionTutoriel _envoi = MissionTutoriel(
  code: 'verifier-envoi',
  onglet: OngletRole.synchro,
  titre: (t) => t.missionEnvoiTitre,
  aide: (t) => t.missionEnvoiAide,
);

final MissionTutoriel _sortieAValider = MissionTutoriel(
  code: 'lire-sortie',
  onglet: OngletRole.aValider,
  titre: (t) => t.missionSortieTitre,
  aide: (t) => t.missionSortieAide,
);

final MissionTutoriel _controle = MissionTutoriel(
  code: 'lire-controle',
  onglet: OngletRole.aValider,
  titre: (t) => t.missionControleTitre,
  aide: (t) => t.missionControleAide,
);

final MissionTutoriel _ficheRoute = MissionTutoriel(
  code: 'fiche-route',
  onglet: OngletRole.fiches,
  titre: (t) => t.missionFicheTitre,
  aide: (t) => t.missionFicheAide,
);
