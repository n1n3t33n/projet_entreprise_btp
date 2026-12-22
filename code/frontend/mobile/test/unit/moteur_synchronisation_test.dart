import 'package:chantiersync_mobile/core/api/intercepteur_session.dart';
import 'package:chantiersync_mobile/core/stockage/magasin_documents.dart';
import 'package:chantiersync_mobile/features/sync/data/depot_file_envoi.dart';
import 'package:chantiersync_mobile/features/sync/data/lot_envoi.dart';
import 'package:chantiersync_mobile/features/sync/data/moteur_synchronisation.dart';
import 'package:chantiersync_mobile/features/sync/data/service_synchronisation.dart';
import 'package:chantiersync_mobile/features/sync/domain/statut_envoi.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

/// Faux serveur : décide du statut de chaque événement, garde les lots
/// reçus, peut simuler une coupure réseau.
class ServeurFactice implements ServiceSynchronisation {
  final List<LotEnvoi> lotsRecus = [];
  final Map<String, StatutEnvoi> decisions = {};
  final List<Map<String, int>> versionsDemandees = [];
  List<JeuReferenceRecu> jeux = const [];
  EchecSynchronisation? panne;
  int intervalle = 30;

  @override
  Future<List<ResultatDistant>> envoyerLot(LotEnvoi lot) async {
    lotsRecus.add(lot);
    final echec = panne;
    if (echec != null) throw echec;
    return [
      // Ordre inversé : le rapprochement ne doit pas dépendre de l'ordre.
      for (final e in lot.evenements.reversed)
        ResultatDistant(
          uuidEvenement: e.uuid,
          statut: decisions[e.uuid] ?? StatutEnvoi.accepte,
          codeRejet: decisions[e.uuid] == StatutEnvoi.rejete
              ? 'STOCK_INSUFFISANT'
              : null,
          motifRejet: decisions[e.uuid] == StatutEnvoi.rejete
              ? 'Stock insuffisant pour cette sortie.'
              : null,
        ),
    ];
  }

  @override
  Future<List<JeuReferenceRecu>> references(Map<String, int> versions) async {
    versionsDemandees.add(Map.of(versions));
    return jeux;
  }

  @override
  Future<int> intervalleAutomatique() async {
    final echec = panne;
    if (echec != null) throw echec;
    return intervalle;
  }
}

Future<void> enfilerN(DepotFileEnvoi file, int n) async {
  final depart = DateTime(2026, 12, 22, 8);
  for (var i = 0; i < n; i++) {
    await file.enfiler(
      uuid: 'e-${i.toString().padLeft(3, '0')}',
      type: 'MOUVEMENT_STOCK',
      chargeUtile: {
        'quantite_saisie': '1',
        'resume': 'Sortie $i',
        'cree_le': depart.add(Duration(minutes: i)).toIso8601String(),
      },
    );
  }
}

void main() {
  late DepotFileEnvoiMemoire file;
  late MagasinDocumentsMemoire documents;
  late ServeurFactice serveur;
  late MoteurSynchronisation moteur;
  var compteurLots = 0;

  setUp(() {
    file = DepotFileEnvoiMemoire();
    documents = MagasinDocumentsMemoire();
    serveur = ServeurFactice();
    compteurLots = 0;
    moteur = MoteurSynchronisation(
      documents,
      file,
      serveur,
      genererIdLot: () => 'lot-${++compteurLots}',
    );
  });

  group('lot envoyé', () {
    test('200 événements au plus, dans l\'ordre de saisie', () async {
      await enfilerN(file, 250);

      final bilan = await moteur.synchroniser();

      expect(serveur.lotsRecus, hasLength(2));
      expect(serveur.lotsRecus.first.evenements, hasLength(200));
      expect(serveur.lotsRecus.first.evenements.first.uuid, 'e-000');
      expect(serveur.lotsRecus.last.evenements, hasLength(50));
      expect(bilan.acceptes, 250);
    });

    test('les clés propres à l\'appareil ne partent pas au serveur', () async {
      await enfilerN(file, 1);

      await moteur.synchroniser();

      final envoye = serveur.lotsRecus.single.evenements.single.versJson();
      expect(envoye['charge_utile'], {'quantite_saisie': '1'});
      expect(envoye['horodatage_appareil'], endsWith('Z'));
    });
  });

  group('rapprochement par uuid_evenement', () {
    test('accepté et déjà reçu quittent la file, refusé y reste', () async {
      await enfilerN(file, 3);
      serveur.decisions
        ..['e-001'] = StatutEnvoi.dejaRecu
        ..['e-002'] = StatutEnvoi.rejete;

      final bilan = await moteur.synchroniser();

      final restants = await file.lister();
      expect(restants.map((e) => e.uuid), ['e-002']);
      expect(restants.single.rejete, isTrue);
      expect(bilan.acceptes, 2);
      expect(bilan.rejetes, 1);
      final rejet = (await moteur.etat()).rejets['e-002'];
      expect(rejet?.code, 'STOCK_INSUFFISANT');
      expect(rejet?.motif, 'Stock insuffisant pour cette sortie.');
    });

    test('un refus ne repart pas tout seul au prochain envoi', () async {
      await enfilerN(file, 1);
      serveur.decisions['e-000'] = StatutEnvoi.rejete;
      await moteur.synchroniser();

      await moteur.synchroniser();

      expect(serveur.lotsRecus, hasLength(1));
    });

    test('renvoyer remet la saisie en attente et oublie le motif', () async {
      await enfilerN(file, 1);
      serveur.decisions['e-000'] = StatutEnvoi.rejete;
      await moteur.synchroniser();

      await moteur.renvoyer('e-000');
      serveur.decisions.clear();
      await moteur.synchroniser();

      expect(await file.lister(), isEmpty);
      expect((await moteur.etat()).rejets, isEmpty);
      expect(
        serveur.lotsRecus.last.idLot,
        isNot(serveur.lotsRecus.first.idLot),
      );
    });

    test('abandonner retire la saisie de l\'appareil', () async {
      await enfilerN(file, 1);
      serveur.decisions['e-000'] = StatutEnvoi.rejete;
      await moteur.synchroniser();

      await moteur.abandonner('e-000');

      expect(await file.lister(), isEmpty);
      expect((await moteur.etat()).rejets, isEmpty);
    });
  });

  group('envoi interrompu', () {
    test('le même lot repart avec le même identifiant', () async {
      await enfilerN(file, 2);
      serveur.panne = const EchecSynchronisation(CauseEchec.reseau);

      final echec = await moteur.synchroniser();
      expect(echec.echec, CauseEchec.reseau);
      expect((await file.lister()).every((e) => e.enAttente), isTrue);
      expect((await moteur.etat()).echec, CauseEchec.reseau);

      // Une saisie faite entre-temps ne s'ajoute pas au lot rejoué.
      await file.enfiler(
        uuid: 'e-tard',
        type: 'MOUVEMENT_STOCK',
        chargeUtile: {'cree_le': DateTime(2026, 12, 22, 7).toIso8601String()},
      );
      serveur.panne = null;
      await moteur.synchroniser();

      expect(serveur.lotsRecus[1].idLot, serveur.lotsRecus[0].idLot);
      expect(serveur.lotsRecus[1].evenements.map((e) => e.uuid), [
        'e-000',
        'e-001',
      ]);
      expect(serveur.lotsRecus[2].evenements.single.uuid, 'e-tard');
      expect(await file.lister(), isEmpty);
      expect((await moteur.etat()).echec, isNull);
    });

    test('une révocation n\'écrit plus rien sur l\'appareil', () async {
      await enfilerN(file, 1);
      serveur.panne = const EchecSynchronisation(CauseEchec.revoque);

      final bilan = await moteur.synchroniser();

      expect(bilan.echec, CauseEchec.revoque);
      expect(await documents.lire(typeDocumentsSynchro, 'etat'), isNull);
    });
  });

  group('références', () {
    test('les versions détenues sont transmises et les jeux rangés', () async {
      serveur.jeux = const [
        JeuReferenceRecu(
          typeDonnee: 'articles',
          version: 42,
          donnees: [
            {'code': 'CIM-045'},
          ],
        ),
      ];
      await moteur.synchroniser();
      serveur.jeux = const [];
      await moteur.synchroniser();

      expect(serveur.versionsDemandees.first, isEmpty);
      expect(serveur.versionsDemandees.last, {'articles': 42});
      expect(await moteur.reference('articles'), [
        {'code': 'CIM-045'},
      ]);
      expect(await moteur.reference('stock'), isNull);
    });
  });

  group('intervalle automatique', () {
    test('celui du serveur, puis le dernier connu hors réseau', () async {
      expect(await moteur.intervalleAutomatique(), 30);

      serveur.panne = const EchecSynchronisation(CauseEchec.reseau);

      expect(await moteur.intervalleAutomatique(), 30);
    });
  });

  group('anciens envois', () {
    test('les événements déjà acceptés sortent de la file', () async {
      await enfilerN(file, 2);
      await file.marquer('e-000', StatutEnvoi.accepte);

      await moteur.synchroniser();

      expect(serveur.lotsRecus.single.evenements.single.uuid, 'e-001');
      expect(await file.lister(), isEmpty);
    });
  });

  group('échecs HTTP', () {
    DioException erreur(int? statut, [String? motif]) => DioException(
      requestOptions: RequestOptions(path: '/synchronisation/lots'),
      response: statut == null
          ? null
          : Response(
              requestOptions: RequestOptions(path: '/synchronisation/lots'),
              statusCode: statut,
              data: {'motif': motif, 'message': 'x'},
            ),
    );

    test('chaque refus a sa cause', () {
      expect(echecDepuis(erreur(null)).cause, CauseEchec.reseau);
      expect(
        echecDepuis(erreur(401, 'APPAREIL_REVOQUE')).cause,
        CauseEchec.revoque,
      );
      expect(
        echecDepuis(erreur(401, 'COMPTE_DESACTIVE')).cause,
        CauseEchec.revoque,
      );
      expect(
        echecDepuis(erreur(401, 'JETON_EXPIRE')).cause,
        CauseEchec.sessionExpiree,
      );
      expect(echecDepuis(erreur(429)).cause, CauseEchec.limite);
      expect(echecDepuis(erreur(500)).cause, CauseEchec.serveur);
    });
  });

  group('intercepteur de session', () {
    late List<String> ecrits;
    late int revocations;
    late Dio dio;

    setUp(() {
      ecrits = [];
      revocations = 0;
      dio = Dio(BaseOptions(baseUrl: 'https://serveur.test/api'))
        ..httpClientAdapter = _AdaptateurFactice()
        ..interceptors.add(
          IntercepteurSession(
            lireJeton: () async => 'jeton-courant',
            ecrireJeton: (j) async => ecrits.add(j),
            surRevocation: () async => revocations++,
          ),
        );
    });

    test('ajoute le jeton, sauf à la connexion', () async {
      final lue = await dio.get<Map<String, dynamic>>('/echo');
      final connexion = await dio.post<Map<String, dynamic>>(routeConnexion);

      expect(lue.data?['authorization'], 'Bearer jeton-courant');
      expect(connexion.data?['authorization'], isNull);
    });

    test('garde le jeton renouvelé par le serveur', () async {
      await dio.get<dynamic>('/renouvele');

      expect(ecrits, ['jeton-neuf']);
    });

    test(
      'une révocation déclenche l\'effacement, une expiration non',
      () async {
        await expectLater(
          dio.get<dynamic>('/revoque'),
          throwsA(isA<DioException>()),
        );
        await expectLater(
          dio.get<dynamic>('/expire'),
          throwsA(isA<DioException>()),
        );

        expect(revocations, 1);
      },
    );
  });
}

/// Adaptateur HTTP factice : rend selon le chemin, sans réseau.
class _AdaptateurFactice implements HttpClientAdapter {
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<List<int>>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    const json = {
      Headers.contentTypeHeader: [Headers.jsonContentType],
    };
    switch (options.path) {
      case '/renouvele':
        return ResponseBody.fromString(
          '{}',
          200,
          headers: {
            ...json,
            enTeteJetonRenouvele.toLowerCase(): ['jeton-neuf'],
          },
        );
      case '/revoque':
        return ResponseBody.fromString(
          '{"motif":"APPAREIL_REVOQUE","message":"x"}',
          401,
          headers: json,
        );
      case '/expire':
        return ResponseBody.fromString(
          '{"motif":"JETON_EXPIRE","message":"x"}',
          401,
          headers: json,
        );
      default:
        final jeton = options.headers['Authorization'];
        return ResponseBody.fromString(
          jeton == null ? '{}' : '{"authorization":"$jeton"}',
          200,
          headers: json,
        );
    }
  }

  @override
  void close({bool force = false}) {}
}
