import 'package:dio/dio.dart';

/// Motifs de refus (401) qui imposent d'effacer les données de l'appareil :
/// l'appareil a été révoqué ou le compte désactivé (SQ-5 étapes 14-15,
/// contrat § Format d'erreur unique).
const Set<String> motifsRevocation = {'APPAREIL_REVOQUE', 'COMPTE_DESACTIVE'};

/// En-tête par lequel le serveur remet un jeton neuf au téléphone quand le
/// sien vieillit (`domaines/identite/middleware.py`).
const String enTeteJetonRenouvele = 'X-Jeton-Renouvele';

/// Route de connexion : la seule appelée sans jeton.
const String routeConnexion = '/auth/connexion';

/// Motif programmatique d'une réponse d'erreur du serveur (`motif`), ou
/// `null` si la réponse n'a pas la forme du contrat (réseau coupé, proxy…).
String? motifErreur(DioException erreur) {
  final corps = erreur.response?.data;
  if (corps is Map<String, dynamic>) {
    final motif = corps['motif'];
    if (motif is String) return motif;
  }
  return null;
}

/// Accroche la session à chaque échange avec le serveur.
///
///  * ajoute `Authorization: Bearer <jeton>` (sauf à la connexion) ;
///  * enregistre au coffre le jeton renouvelé par le serveur ;
///  * sur un refus de révocation, prévient l'application, qui efface les
///    données locales avant de revenir à l'écran de connexion.
///
/// Les accès au coffre sont injectés : l'intercepteur se teste sans
/// stockage sécurisé.
class IntercepteurSession extends Interceptor {
  IntercepteurSession({
    required this.lireJeton,
    required this.ecrireJeton,
    required this.surRevocation,
  });

  final Future<String?> Function() lireJeton;
  final Future<void> Function(String jeton) ecrireJeton;
  final Future<void> Function() surRevocation;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (options.path != routeConnexion &&
        !options.headers.containsKey('Authorization')) {
      final jeton = await lireJeton();
      if (jeton != null && jeton.isNotEmpty) {
        options.headers['Authorization'] = 'Bearer $jeton';
      }
    }
    handler.next(options);
  }

  @override
  Future<void> onResponse(
    Response<dynamic> response,
    ResponseInterceptorHandler handler,
  ) async {
    final neuf = response.headers.value(enTeteJetonRenouvele);
    if (neuf != null && neuf.isNotEmpty) await ecrireJeton(neuf);
    handler.next(response);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    if (err.response?.statusCode == 401 &&
        motifsRevocation.contains(motifErreur(err))) {
      await surRevocation();
    }
    handler.next(err);
  }
}
