import 'package:dio/dio.dart';

import '../config/env.dart';

/// Crée le client HTTP partagé, calqué sur le client du web (`lib/api/http.ts`)
/// : même base d'URL, délais explicites, corps JSON. HTTPS imposé par l'URL.
/// Les intercepteurs (session, jeton) sont fournis par la composition racine.
/// Attente acceptée pour le réveil du serveur de démonstration : l'offre
/// gratuite de l'hébergeur l'endort après 15 min sans visite et il met
/// environ une demi-minute à repartir, plus que le délai ordinaire (30 s).
const Duration delaiReveilServeur = Duration(seconds: 90);

/// Route de vivacité : répond dès que le serveur tourne, sans toucher à la base.
const String routeVivacite = '/sante/vivacite';

/// Réveille le serveur s'il dort, en acceptant d'attendre
/// [delaiReveilServeur]. Ne lève jamais : hors ligne ou serveur injoignable,
/// c'est la connexion ou la synchronisation qui le dira.
Future<void> reveillerServeur(Dio dio) async {
  try {
    await dio.get<void>(
      routeVivacite,
      options: Options(receiveTimeout: delaiReveilServeur),
    );
  } on DioException {
    // Sans conséquence : rien n'attend ce réveil.
  }
}

Dio creerDio({List<Interceptor> intercepteurs = const []}) {
  final dio = Dio(
    BaseOptions(
      baseUrl: Env.apiBaseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 30),
      headers: const {'Content-Type': 'application/json'},
    ),
  );
  dio.interceptors.addAll(intercepteurs);
  return dio;
}
