import 'package:chantiersync_mobile/core/api/client_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('réveil du serveur', () {
    test(
      'visite la route de vivacité en acceptant une longue attente',
      () async {
        final adaptateur = _AdaptateurFactice(statut: 200);
        final dio = Dio()..httpClientAdapter = adaptateur;

        await reveillerServeur(dio);

        expect(adaptateur.chemins, [routeVivacite]);
        expect(adaptateur.attentes.single, delaiReveilServeur);
        expect(delaiReveilServeur, greaterThan(const Duration(seconds: 30)));
      },
    );

    test('ne lève pas quand le serveur est injoignable', () async {
      final dio = Dio()..httpClientAdapter = _AdaptateurFactice(statut: 0);

      await expectLater(reveillerServeur(dio), completes);
    });
  });
}

/// Adaptateur sans réseau : note les chemins et délais demandés ; un statut 0
/// simule un serveur injoignable.
class _AdaptateurFactice implements HttpClientAdapter {
  _AdaptateurFactice({required this.statut});

  final int statut;
  final chemins = <String>[];
  final attentes = <Duration?>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<List<int>>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    chemins.add(options.path);
    attentes.add(options.receiveTimeout);
    if (statut == 0) {
      throw DioException.connectionError(
        requestOptions: options,
        reason: 'injoignable',
      );
    }
    return ResponseBody.fromString('{}', statut);
  }

  @override
  void close({bool force = false}) {}
}
