import 'dart:convert';

import 'package:chantiersync_mobile/core/stockage/magasin_documents.dart';
import 'package:chantiersync_mobile/features/auth/domain/profil_utilisateur.dart';
import 'package:chantiersync_mobile/features/avancement/data/depot_avancement.dart';
import 'package:chantiersync_mobile/features/avancement/domain/modeles.dart';
import 'package:chantiersync_mobile/features/stock/data/depot_stock.dart';
import 'package:chantiersync_mobile/features/stock/data/service_inventaire.dart';
import 'package:chantiersync_mobile/features/stock/domain/modeles.dart';
import 'package:chantiersync_mobile/features/sync/data/depot_file_envoi.dart';
import 'package:chantiersync_mobile/features/sync/data/lecteur_references.dart';
import 'package:chantiersync_mobile/features/sync/data/lot_envoi.dart';
import 'package:chantiersync_mobile/features/sync/domain/statut_envoi.dart';
import 'package:flutter_test/flutter_test.dart';

// Branchement des écrans stock et avancement sur le serveur (F-14, 2e
// partie) : les jeux de référence reçus nourrissent les écrans, et chaque
// saisie part au format exact du contrat.

const String idMagasin = 'mag-1';
const String idCiment = 'art-ciment';
const String idLogement = 'log-a01';
const String idEtape = 'etape-1';

const ProfilUtilisateur magasinier = ProfilUtilisateur(
  idUtilisateur: 'u-magasinier',
  identifiant: 'magasinier',
  prenom: 'Awa',
  nom: 'Koné',
  fonction: 'Magasinier',
  perimetre: 'Grand-Bassam',
);

const ProfilUtilisateur valideur = ProfilUtilisateur(
  idUtilisateur: 'u-valideur',
  identifiant: 'valideur',
  prenom: 'Idriss',
  nom: 'Sékou',
  fonction: 'Gestionnaire de stock',
  perimetre: 'Grand-Bassam',
);

Map<String, dynamic> ligneStock() => {
  'article': {
    'id_article': idCiment,
    'code': 'A1',
    'designation': 'Ciment',
    'code_barre': null,
    'unite_base': {'code_unite': 'SAC', 'libelle': 'sac', 'type_unite': 'M'},
  },
  'libelle_famille': 'Liants',
  'seuil': {'seuil_minimal': '50.000', 'seuil_critique': '20.000'},
  'stock': {
    'quantite': '500.000',
    'date_calcul': '2026-12-22T08:00:00Z',
    'niveau_alerte': 'NORMAL',
  },
};

Map<String, dynamic> sortieAValider() => {
  'uuid': '11111111-2222-3333-4444-555555555555',
  'article_id_article': idCiment,
  'magasin_id_magasin': idMagasin,
  'logement_id_logement': idLogement,
  'type_mouvement_code_type_mouvement': 'SOR_LOGEMENT',
  'sens': -1,
  'quantite_saisie': '150.000',
  'code_unite': 'SAC',
  'date_operation': '2026-12-22T09:00:00Z',
  'statut_validation': 'A_VALIDER',
  'utilisateur_id_utilisateur': 'u-autre',
  'nom_auteur': 'Moussa Traoré',
};

Map<String, dynamic> etapeServeur({String statut = 'EN_COURS'}) => {
  'id_etape': idEtape,
  'id_logement': idLogement,
  'numero_logement': 'A01',
  'libelle_etape': 'Fondations',
  'code_corps_etat': 'GO',
  'libelle_corps_etat': 'Gros œuvre',
  'ordre': 1,
  'statut': statut,
  'controle_requis': true,
  'id_auteur_declaration': null,
  'nom_auteur_declaration': null,
};

Future<void> recevoir(MagasinDocuments documents, String jeu, Object donnees) =>
    documents.ecrire(typeDocumentsReference, jeu, jsonEncode(donnees));

/// Ce qui part réellement au serveur pour un événement de la file.
Map<String, dynamic> envoye(EvenementEnFile e) =>
    EvenementLot.depuis(e).chargeUtile;

class InventaireFactice implements ServiceInventaire {
  Map<String, dynamic>? detail;
  final List<String> appels = [];
  bool separation = false;
  bool horsLigne = false;

  @override
  Future<Map<String, dynamic>?> courant(String idMagasin) async {
    if (horsLigne) throw const EchecInventaire(CauseEchecInventaire.horsLigne);
    return detail;
  }

  @override
  Future<Map<String, dynamic>> ouvrir(String idMagasin) async {
    appels.add('ouvrir $idMagasin');
    detail = {
      'id_inventaire': 'inv-1',
      'statut': 'EN_COURS',
      'libelle_magasin': 'Magasin central',
      'lignes': [
        {
          'id_ligne': 'ligne-1',
          'code_article': 'A1',
          'designation': 'Ciment',
          'code_unite': 'SAC',
          'quantite_theorique': '500.000',
          'quantite_comptee': null,
          'statut': 'A_COMPTER',
        },
      ],
    };
    return detail!;
  }

  @override
  Future<void> compter(String idInventaire, String idLigne, num q) async {
    appels.add('compter $idLigne $q');
    final ligne = (detail!['lignes'] as List).first as Map<String, dynamic>;
    ligne['quantite_comptee'] = '$q';
    ligne['statut'] = 'COMPTEE';
  }

  @override
  Future<void> soumettre(String idInventaire) async {
    appels.add('soumettre');
    detail!['statut'] = 'A_VALIDER';
  }

  @override
  Future<void> valider(
    String idInventaire,
    String idLigne, {
    required bool accepte,
    String? motif,
  }) async {
    if (separation) {
      throw const EchecInventaire(CauseEchecInventaire.separation);
    }
    appels.add('valider $idLigne $accepte $motif');
  }
}

void main() {
  late MagasinDocumentsMemoire documents;
  late DepotFileEnvoiMemoire file;
  late InventaireFactice inventaires;
  late DepotStock stock;
  late DepotAvancement avancement;

  setUp(() async {
    documents = MagasinDocumentsMemoire();
    file = DepotFileEnvoiMemoire();
    inventaires = InventaireFactice();
    final references = LecteurReferences(documents);
    stock = DepotStock(
      documents,
      file,
      references: references,
      inventaires: inventaires,
      horloge: () => DateTime.utc(2026, 12, 22, 10),
    );
    avancement = DepotAvancement(
      documents,
      file,
      references: references,
      horloge: () => DateTime.utc(2026, 12, 22, 10),
    );
    await recevoir(documents, JeuxReference.magasinsStock, [
      {
        'id_magasin': idMagasin,
        'code': 'MAG-1',
        'nom': 'Magasin central',
        'id_chantier': 'ch-1',
        'lignes': [ligneStock()],
        'logements': [
          {'id_logement': idLogement, 'numero': 'A01'},
        ],
      },
    ]);
  });

  group('stock contre le serveur', () {
    test('les lignes reçues deviennent les articles du magasin', () async {
      final ciment = (await stock.articles()).single;
      expect(ciment.idArticle, idCiment);
      expect(ciment.idMagasin, idMagasin);
      expect(ciment.quantite, 500);
      expect(ciment.unite, 'sac');
      expect(ciment.niveau, NiveauStock.plein);
      final destination = (await stock.destinations()).single;
      expect((destination.id, destination.libelle), (idLogement, 'A01'));
    });

    test('une sortie part au format de POST /mouvements', () async {
      final ciment = (await stock.articles()).single;
      await stock.enregistrer(
        article: ciment,
        type: TypeMouvement.sortieLogement,
        sens: SensMouvement.sortie,
        quantite: 30,
        auteur: magasinier,
        destination: 'A01',
        idLogement: idLogement,
        beneficiaire: 'Équipe maçonnerie',
      );
      final evenement = (await file.lister()).single;
      expect(evenement.type, 'MOUVEMENT_STOCK');
      expect(envoye(evenement), {
        'magasin_id_magasin': idMagasin,
        'article_id_article': idCiment,
        'type_mouvement_code_type_mouvement': 'SOR_LOGEMENT',
        'quantite_saisie': 30,
        'date_operation': '2026-12-22T10:00:00.000Z',
        'logement_id_logement': idLogement,
        'beneficiaire': 'Équipe maçonnerie',
      });
      // En attente d'envoi : la quantité attendue s'affiche déjà.
      expect((await stock.articles()).single.quantite, 470);
    });

    test('une sortie refusée par le serveur ne compte plus', () async {
      final ciment = (await stock.articles()).single;
      final sortie = await stock.enregistrer(
        article: ciment,
        type: TypeMouvement.sortieLogement,
        sens: SensMouvement.sortie,
        quantite: 30,
        auteur: magasinier,
        idLogement: idLogement,
      );
      await file.marquer(sortie.uuid, StatutEnvoi.rejete);
      expect((await stock.articles()).single.quantite, 500);
    });

    test('la sortie à valider reçue se décide hors ligne, motivée', () async {
      await recevoir(documents, JeuxReference.mouvementsAValider, [
        sortieAValider(),
      ]);
      final attente = (await stock.mouvements()).single;
      expect(attente.statut, StatutMouvement.aValider);
      expect(attente.designation, 'Ciment');
      expect(attente.destination, 'A01');
      expect(attente.quantite, 150);

      await stock.decider(
        attente.uuid,
        accepte: false,
        validateur: valideur,
        motif: 'Mauvais logement',
      );
      final decision = (await file.lister()).single;
      expect(decision.type, 'DECISION_MOUVEMENT');
      expect(envoye(decision), {
        'uuid_mouvement': attente.uuid,
        'decision': 'REFUSE',
        'motif': 'Mauvais logement',
      });
      expect((await stock.mouvements()).single.statut, StatutMouvement.rejete);
      // RG-S8 : rien n'est remis en stock sur l'appareil.
      expect((await stock.articles()).single.quantite, 500);
    });

    test('l\'auteur ne décide pas de sa propre sortie', () async {
      await recevoir(documents, JeuxReference.mouvementsAValider, [
        {...sortieAValider(), 'utilisateur_id_utilisateur': 'u-valideur'},
      ]);
      final attente = (await stock.mouvements()).single;
      expect(
        () => stock.decider(attente.uuid, accepte: true, validateur: valideur),
        throwsA(isA<SeparationFonctionsException>()),
      );
    });
  });

  group('inventaire en ligne', () {
    test('sans inventaire ouvert, l\'écran propose d\'en ouvrir un', () async {
      expect((await stock.inventaire()).estAbsent, isTrue);
      await stock.ouvrirInventaire();
      expect(inventaires.appels, ['ouvrir $idMagasin']);
      final ouvert = await stock.inventaire();
      expect(ouvert.lignes.single.theorique, 500);
    });

    test('comptage, soumission et validation passent par l\'API', () async {
      await stock.ouvrirInventaire();
      await stock.compter(
        'A1',
        497,
        compteur: magasinier,
        justification: 'Sac éventré',
      );
      final compte = await stock.inventaire();
      expect(compte.lignes.single.compte, 497);
      expect(compte.lignes.single.justification, 'Sac éventré');
      await stock.soumettreInventaire();
      await stock.validerInventaire(valideur);
      expect(inventaires.appels, [
        'ouvrir $idMagasin',
        'compter ligne-1 497',
        'soumettre',
        'valider ligne-1 true Sac éventré',
      ]);
      // Aucun événement d'inventaire dans les lots.
      expect(await file.lister(), isEmpty);
    });

    test('hors ligne, la dernière copie reste lisible', () async {
      await stock.ouvrirInventaire();
      expect((await stock.inventaire()).lignes, hasLength(1));
      inventaires.horsLigne = true;
      final copie = await stock.inventaire();
      expect(copie.id, 'inv-1');
      expect(copie.lignes.single.codeArticle, 'A1');
    });

    test('le serveur refuse que le compteur valide', () async {
      await stock.ouvrirInventaire();
      await stock.compter('A1', 497, compteur: magasinier);
      await stock.soumettreInventaire();
      inventaires.separation = true;
      expect(
        () => stock.validerInventaire(magasinier),
        throwsA(isA<SeparationFonctionsException>()),
      );
    });
  });

  group('avancement contre le serveur', () {
    setUp(
      () => recevoir(documents, JeuxReference.fichesRoute, [
        {
          'id_fiche': 'fiche-1',
          'utilisateur_id_utilisateur': magasinier.idUtilisateur,
          'nom_technicien': magasinier.nomComplet,
          'lignes': [
            {'id_ligne': 'l1', 'ordre': 1, 'etape': etapeServeur()},
          ],
        },
      ]),
    );

    test('les étapes de la fiche de route s\'affichent', () async {
      final etape = (await avancement.etapes()).single;
      expect(etape.id, idEtape);
      expect(etape.repere, 'A01-1');
      expect(etape.statut, StatutEtape.enCours);
      expect(etape.idResponsable, magasinier.idUtilisateur);
    });

    test('déclarer terminée envoie DECLARATION_ETAPE', () async {
      await avancement.terminer(idEtape, magasinier);
      final evenement = (await file.lister()).single;
      expect(evenement.type, 'DECLARATION_ETAPE');
      expect(envoye(evenement), {'id_etape': idEtape});
      final etape = (await avancement.etapes()).single;
      expect(etape.statut, StatutEtape.termineeDeclaree);
      expect(etape.idAuteurDeclaration, magasinier.idUtilisateur);
    });

    test('un blocage porte le motif du référentiel et l\'article', () async {
      await avancement.declarerBlocage(
        idEtape,
        Blocage(
          codeMotif: CodesMotif.manqueMateriel,
          libelleMotif: 'Manque de matériel',
          date: DateTime.utc(2026, 12, 22, 10),
          observations: 'Livraison retardée',
          idArticle: idCiment,
          codeArticle: 'A1',
          designationArticle: 'Ciment',
        ),
        magasinier,
      );
      final evenement = (await file.lister()).single;
      expect(evenement.type, 'BLOCAGE_ETAPE');
      expect(envoye(evenement), {
        'id_etape': idEtape,
        'code_motif': 'MANQUE_MATERIEL',
        'commentaire': 'Livraison retardée',
        'article_id_article': idCiment,
      });
      final etape = (await avancement.etapes()).single;
      expect(etape.statut, StatutEtape.bloquee);
      expect(etape.blocage?.designationArticle, 'Ciment');
    });

    test('le refus d\'une étape à valider est motivé', () async {
      await recevoir(documents, JeuxReference.etapesAValider, [
        {
          ...etapeServeur(statut: 'TERMINEE_DECLAREE'),
          'id_etape': 'etape-2',
          'id_auteur_declaration': 'u-autre',
        },
      ]);
      await avancement.decider(
        'etape-2',
        accepte: false,
        validateur: valideur,
        observation: 'Reprendre le ferraillage',
      );
      final evenement = (await file.lister()).single;
      expect(evenement.type, 'DECISION_ETAPE');
      expect(envoye(evenement), {
        'id_etape': 'etape-2',
        'decision': 'REFUSE',
        'motif': 'Reprendre le ferraillage',
      });
    });

    test('les fonctions hors MPD ne sont pas permises', () {
      expect(
        () => avancement.demarrer(idEtape, magasinier),
        throwsA(isA<TransitionInterditeException>()),
      );
    });
  });
}
