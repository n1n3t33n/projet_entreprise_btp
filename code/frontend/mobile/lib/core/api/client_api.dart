import 'package:dio/dio.dart';

import '../config/env.dart';

/// Crée le client HTTP partagé, calqué sur le client du web (`lib/api/http.ts`)
/// : même base d'URL, délais explicites, corps JSON. HTTPS imposé par l'URL.
/// Les intercepteurs (session, jeton) sont fournis par la composition racine.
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
