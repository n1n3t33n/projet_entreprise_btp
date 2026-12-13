import 'package:chantiersync_mobile/core/navigation/fil_ariane.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('le chemin reprend la section puis les écrans traversés', () {
    final racine = MaillonAriane.racine('Stock');
    final registre = MaillonAriane.enfant(racine)..inscrire('Registre');
    final fiche = MaillonAriane.enfant(registre)..inscrire('Ciment');

    expect(racine.chemin, isEmpty);
    expect(registre.chemin, ['Stock']);
    expect(fiche.chemin, ['Stock', 'Registre']);
  });

  test('la racine garde le nom de son onglet', () {
    final racine = MaillonAriane.racine('Stock')..inscrire('Registre');
    expect(racine.titre, 'Stock');
  });

  test('un écran sans titre encore inscrit est ignoré', () {
    final racine = MaillonAriane.racine('Stock');
    final intermediaire = MaillonAriane.enfant(racine);
    final ecran = MaillonAriane.enfant(intermediaire);
    expect(ecran.chemin, ['Stock']);
  });
}
