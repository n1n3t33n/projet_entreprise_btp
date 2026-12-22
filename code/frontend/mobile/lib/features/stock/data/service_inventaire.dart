import 'package:dio/dio.dart';

import '../../../core/api/intercepteur_session.dart';

/// Échec d'une opération d'inventaire, traduit pour l'écran.
enum CauseEchecInventaire { horsLigne, separation, refus }

class EchecInventaire implements Exception {
  const EchecInventaire(this.cause, {this.message});

  final CauseEchecInventaire cause;

  /// Message du serveur (refus métier), à montrer tel quel.
  final String? message;
}

/// Inventaire tournant sur le serveur (EF-STK, `/api/inventaires`).
///
/// Le comptage se fait **en ligne** : le serveur fige le stock théorique à
/// l'ouverture et compare chaque ligne comptée ; il n'y a pas d'événement
/// d'inventaire dans les lots de synchronisation (F-14).
abstract interface class ServiceInventaire {
  /// Détail de l'inventaire non validé du magasin, ou `null` s'il n'y en a pas.
  Future<Map<String, dynamic>?> courant(String idMagasin);

  Future<Map<String, dynamic>> ouvrir(String idMagasin);

  Future<void> compter(String idInventaire, String idLigne, num quantite);

  Future<void> soumettre(String idInventaire);

  /// `ACCEPTE` inscrit l'ajustement de l'écart (RG-S9) ; `REFUSE` renvoie la
  /// ligne au comptage.
  Future<void> valider(
    String idInventaire,
    String idLigne, {
    required bool accepte,
    String? motif,
  });
}

class ServiceInventaireHttp implements ServiceInventaire {
  const ServiceInventaireHttp(this._dio);

  final Dio _dio;

  static const String _route = '/inventaires';

  @override
  Future<Map<String, dynamic>?> courant(String idMagasin) => _appel(() async {
    final reponse = await _dio.get<List<dynamic>>(
      _route,
      queryParameters: {'magasin': idMagasin},
    );
    final ouvert = (reponse.data ?? const [])
        .whereType<Map<String, dynamic>>()
        .where((i) => i['statut'] != 'VALIDE')
        .firstOrNull;
    if (ouvert == null) return null;
    final detail = await _dio.get<Map<String, dynamic>>(
      '$_route/${ouvert['id_inventaire']}',
    );
    return detail.data;
  });

  @override
  Future<Map<String, dynamic>> ouvrir(String idMagasin) => _appel(() async {
    final reponse = await _dio.post<Map<String, dynamic>>(
      _route,
      data: {'magasin_id_magasin': idMagasin},
    );
    return reponse.data ?? const {};
  });

  @override
  Future<void> compter(String idInventaire, String idLigne, num quantite) =>
      _appel(
        () => _dio.put<Object?>(
          '$_route/$idInventaire/lignes/$idLigne',
          data: {'quantite_comptee': quantite},
        ),
      );

  @override
  Future<void> soumettre(String idInventaire) =>
      _appel(() => _dio.post<Object?>('$_route/$idInventaire/soumission'));

  @override
  Future<void> valider(
    String idInventaire,
    String idLigne, {
    required bool accepte,
    String? motif,
  }) => _appel(
    () => _dio.post<Object?>(
      '$_route/$idInventaire/lignes/$idLigne/validation',
      data: {
        'decision': accepte ? 'ACCEPTE' : 'REFUSE',
        if (motif != null && motif.isNotEmpty) 'motif': motif,
      },
    ),
  );

  Future<T> _appel<T>(Future<T> Function() appel) async {
    try {
      return await appel();
    } on DioException catch (e) {
      final reponse = e.response;
      if (reponse == null) {
        throw const EchecInventaire(CauseEchecInventaire.horsLigne);
      }
      if (motifErreur(e) == 'SEPARATION_DES_TACHES') {
        throw const EchecInventaire(CauseEchecInventaire.separation);
      }
      final corps = reponse.data;
      throw EchecInventaire(
        CauseEchecInventaire.refus,
        message: corps is Map<String, dynamic>
            ? corps['message'] as String?
            : null,
      );
    }
  }
}
