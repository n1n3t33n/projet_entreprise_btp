import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/config/env.dart';
import '../../../core/providers.dart';
import '../../../core/roles/role_terrain.dart';
import '../data/depot_stock.dart';
import '../data/service_inventaire.dart';
import '../domain/modeles.dart';

/// Inventaire en ligne (`/api/inventaires`) ; absent en simulation, où
/// l'inventaire de démonstration reste sur l'appareil.
final serviceInventaireProvider = Provider<ServiceInventaire?>(
  (ref) => Env.apiSimulee ? null : ServiceInventaireHttp(ref.read(dioProvider)),
);

final depotStockProvider = Provider<DepotStock>(
  (ref) => DepotStock(
    ref.read(magasinDocumentsProvider),
    ref.read(depotFileEnvoiProvider),
    references: ref.read(referencesServeurProvider),
    inventaires: ref.read(serviceInventaireProvider),
  ),
);

/// Logements proposés comme destination d'une sortie.
final destinationsProvider = FutureProvider<List<Destination>>(
  (ref) => ref.read(depotStockProvider).destinations(),
);

final articlesProvider = FutureProvider<List<ArticleStock>>(
  (ref) => ref.read(depotStockProvider).articles(),
);

final mouvementsProvider = FutureProvider<List<MouvementStock>>(
  (ref) => ref.read(depotStockProvider).mouvements(),
);

final inventaireProvider = FutureProvider<Inventaire>(
  (ref) => ref.read(depotStockProvider).inventaire(),
);

/// Sorties en attente de validation.
final sortiesAValiderProvider = Provider<List<MouvementStock>>((ref) {
  final mouvements = ref.watch(mouvementsProvider).valueOrNull ?? const [];
  return mouvements.where((m) => m.statut == StatutMouvement.aValider).toList();
});

/// Articles sous leur seuil, du plus urgent au moins urgent.
final alertesStockProvider = Provider<List<ArticleStock>>((ref) {
  final articles = ref.watch(articlesProvider).valueOrNull ?? const [];
  return articles.where((a) => a.sousSeuil).toList()
    ..sort((a, b) => a.niveau.index.compareTo(b.niveau.index));
});

/// À appeler après toute écriture : recharge le stock et la file d'envoi.
void rafraichirStock(WidgetRef ref) {
  ref.invalidate(articlesProvider);
  ref.invalidate(mouvementsProvider);
  ref.invalidate(inventaireProvider);
  ref.invalidate(destinationsProvider);
  ref.invalidate(fileEnvoiProvider);
}

/// Droits d'action sur le stock, par rôle (charte § 9.3). Provisoire : à
/// terme, servi par la matrice des droits comme sur le web.
extension DroitsStock on RoleTerrain {
  /// Saisir sorties, réceptions, retours et comptages.
  bool get peutSaisirStock => this == RoleTerrain.magasinier;

  /// Approuver ou refuser les sorties soumises à validation (EF-STK-09 :
  /// gestionnaire de stock, chef de chantier, responsable technique).
  bool get peutValiderSorties =>
      this == RoleTerrain.gestionnaireStock ||
      this == RoleTerrain.chefChantier ||
      this == RoleTerrain.responsableTechnique;

  /// Valider les écarts d'inventaire et ajuster (matrice 5.2 : responsable
  /// technique et gestionnaire de stock ; pas le chef de chantier).
  bool get peutValiderEcarts =>
      this == RoleTerrain.gestionnaireStock ||
      this == RoleTerrain.responsableTechnique;
}
