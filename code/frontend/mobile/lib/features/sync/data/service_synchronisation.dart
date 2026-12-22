import 'dart:convert';
import 'dart:io' show gzip;

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

import '../../../core/api/intercepteur_session.dart';
import '../domain/statut_envoi.dart';
import 'lot_envoi.dart';

/// Taille à partir de laquelle un lot part compressé (`Content-Encoding:
/// gzip`, conseillé par le contrat). En deçà, le gain ne vaut pas le calcul.
const int octetsAvantCompression = 4096;

/// Intervalle de synchronisation automatique quand le serveur n'a pas pu le
/// donner : valeur par défaut du réglage `synchro_auto_mobile_min`.
const int intervalleAutomatiqueParDefautMin = 15;

/// Pourquoi un échange avec le serveur n'a pas abouti.
enum CauseEchec {
  /// Pas de réseau ou serveur injoignable : on réessaiera plus tard.
  reseau,

  /// Le jeton a expiré : il faut se reconnecter avec le mot de passe.
  sessionExpiree,

  /// Appareil révoqué ou compte désactivé : les données sont effacées.
  revoque,

  /// Trop d'envois en peu de temps : on patiente.
  limite,

  /// Refus ou panne du serveur.
  serveur,
}

class EchecSynchronisation implements Exception {
  const EchecSynchronisation(this.cause, {this.motif});

  final CauseEchec cause;

  /// Motif programmatique renvoyé par le serveur, s'il y en a un.
  final String? motif;

  @override
  String toString() => 'EchecSynchronisation(${cause.name}, $motif)';
}

/// Jeu de référence changé depuis la version que l'appareil détient.
class JeuReferenceRecu {
  const JeuReferenceRecu({
    required this.typeDonnee,
    required this.version,
    required this.donnees,
  });

  factory JeuReferenceRecu.fromJson(Map<String, dynamic> json) =>
      JeuReferenceRecu(
        typeDonnee: json['type_donnee'] as String,
        version: (json['version'] as num).toInt(),
        donnees: json['donnees'],
      );

  final String typeDonnee;
  final int version;

  /// Données à la forme de la route REST du jeu (liste ou objet JSON).
  final Object? donnees;
}

/// Échanges de synchronisation avec le serveur (SQ-2, EF-SYN-01 à 04).
abstract interface class ServiceSynchronisation {
  /// Envoie un lot ; rend un résultat par événement (ordre non garanti).
  Future<List<ResultatDistant>> envoyerLot(LotEnvoi lot);

  /// Rend les jeux de référence changés depuis [versions] (jeu absent :
  /// jamais reçu).
  Future<List<JeuReferenceRecu>> references(Map<String, int> versions);

  /// Intervalle de synchronisation automatique réglé par l'administrateur,
  /// en minutes.
  Future<int> intervalleAutomatique();
}

/// Traduit un échec HTTP en cause compréhensible par le moteur.
EchecSynchronisation echecDepuis(DioException erreur) {
  final statut = erreur.response?.statusCode;
  final motif = motifErreur(erreur);
  if (statut == null) return const EchecSynchronisation(CauseEchec.reseau);
  if (statut == 401 && motifsRevocation.contains(motif)) {
    return EchecSynchronisation(CauseEchec.revoque, motif: motif);
  }
  if (statut == 401) {
    return EchecSynchronisation(CauseEchec.sessionExpiree, motif: motif);
  }
  if (statut == 429) {
    return EchecSynchronisation(CauseEchec.limite, motif: motif);
  }
  return EchecSynchronisation(CauseEchec.serveur, motif: motif);
}

/// Implémentation réelle sur l'API ChantierSync.
class ServiceSynchronisationHttp implements ServiceSynchronisation {
  const ServiceSynchronisationHttp(this._dio);

  final Dio _dio;

  @override
  Future<List<ResultatDistant>> envoyerLot(LotEnvoi lot) async {
    final corps = utf8.encode(jsonEncode(lot.versJson()));
    final compresser = !kIsWeb && corps.length > octetsAvantCompression;
    try {
      final reponse = await _dio.post<Map<String, dynamic>>(
        '/synchronisation/lots',
        data: compresser ? gzip.encode(corps) : corps,
        options: Options(
          contentType: Headers.jsonContentType,
          headers: {if (compresser) 'Content-Encoding': 'gzip'},
        ),
      );
      final resultats = reponse.data?['resultats'] as List<dynamic>? ?? [];
      return [
        for (final r in resultats)
          ResultatDistant.fromJson(r as Map<String, dynamic>),
      ];
    } on DioException catch (e) {
      throw echecDepuis(e);
    }
  }

  @override
  Future<List<JeuReferenceRecu>> references(Map<String, int> versions) async {
    try {
      final reponse = await _dio.get<Map<String, dynamic>>(
        '/synchronisation/references',
        queryParameters: {
          for (final v in versions.entries) v.key: '${v.value}',
        },
      );
      final jeux = reponse.data?['jeux'] as List<dynamic>? ?? [];
      return [
        for (final j in jeux)
          JeuReferenceRecu.fromJson(j as Map<String, dynamic>),
      ];
    } on DioException catch (e) {
      throw echecDepuis(e);
    }
  }

  @override
  Future<int> intervalleAutomatique() async {
    try {
      final reponse = await _dio.get<Map<String, dynamic>>(
        '/parametrage/application/valeurs',
      );
      final brut = reponse.data?['synchro_auto_mobile_min'];
      final minutes = int.tryParse('$brut');
      return minutes != null && minutes > 0
          ? minutes
          : intervalleAutomatiqueParDefautMin;
    } on DioException catch (e) {
      throw echecDepuis(e);
    }
  }
}

/// Simulation (démonstration sans serveur, tests) : chaque événement est
/// accepté, comme le ferait le serveur, et aucune référence ne change — les
/// données de démonstration de l'appareil restent en place.
class ServiceSynchronisationSimule implements ServiceSynchronisation {
  const ServiceSynchronisationSimule();

  @override
  Future<List<ResultatDistant>> envoyerLot(LotEnvoi lot) async => [
    for (final e in lot.evenements)
      ResultatDistant(uuidEvenement: e.uuid, statut: StatutEnvoi.accepte),
  ];

  @override
  Future<List<JeuReferenceRecu>> references(Map<String, int> versions) async =>
      const [];

  @override
  Future<int> intervalleAutomatique() async =>
      intervalleAutomatiqueParDefautMin;
}
