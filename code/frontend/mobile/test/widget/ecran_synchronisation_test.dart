import 'package:chantiersync_mobile/core/roles/role_terrain.dart';
import 'package:chantiersync_mobile/core/stockage/magasin_documents.dart';
import 'package:chantiersync_mobile/features/sync/data/depot_file_envoi.dart';
import 'package:chantiersync_mobile/features/sync/data/moteur_synchronisation.dart';
import 'package:chantiersync_mobile/features/sync/domain/statut_envoi.dart';
import 'package:chantiersync_mobile/features/sync/presentation/ecran_synchronisation.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/aide_tests.dart';

void main() {
  testWidgets('une saisie refusée montre son motif et peut être renvoyée', (
    tester,
  ) async {
    definirEcran(tester);
    final file = DepotFileEnvoiMemoire();
    final documents = MagasinDocumentsMemoire();
    await file.enfiler(
      uuid: 'e-001',
      type: 'MOUVEMENT_STOCK',
      chargeUtile: {
        'resume': 'SR-881 · Ciment CPJ 45',
        'cree_le': DateTime(2026, 12, 22, 8).toIso8601String(),
      },
    );
    await file.marquer('e-001', StatutEnvoi.rejete);
    await documents.ecrireObjet(typeDocumentsSynchro, 'etat', {
      'rejets': {
        'e-001': {
          'code': 'STOCK_INSUFFISANT',
          'motif': 'Stock insuffisant pour cette sortie.',
        },
      },
    });

    await tester.pumpWidget(
      monter(
        const EcranSynchronisation(),
        overrides: doublures(
          documents: documents,
          file: file,
          etat: etatOuvert(RoleTerrain.magasinier),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Refusées par le serveur'), findsOneWidget);
    expect(find.text('Stock insuffisant pour cette sortie.'), findsOneWidget);

    await tester.ensureVisible(find.text('Renvoyer'));
    await tester.tap(find.text('Renvoyer'));
    await tester.pumpAndSettle();

    expect(find.text('Refusées par le serveur'), findsNothing);
    expect((await file.lister()).single.enAttente, isTrue);
  });
}
