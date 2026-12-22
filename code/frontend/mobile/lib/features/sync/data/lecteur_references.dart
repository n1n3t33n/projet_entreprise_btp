import 'dart:convert';

import '../../../core/stockage/magasin_documents.dart';

/// Type des documents où sont rangés les jeux de référence reçus (un par
/// jeu : `articles`, `magasins_stock`, `fiches_route`…).
const String typeDocumentsReference = 'reference';

/// Codes des jeux de référence servis par `GET /api/synchronisation/references`
/// (EF-SYN-04) et lus par les écrans du terrain.
abstract final class JeuxReference {
  static const String articles = 'articles';
  static const String magasinsStock = 'magasins_stock';
  static const String mouvementsAValider = 'mouvements_a_valider';
  static const String fichesRoute = 'fiches_route';
  static const String etapesAValider = 'etapes_a_valider';
  static const String motifsBlocage = 'motifs_blocage';
}

/// Lecture des jeux de référence reçus du serveur, rangés sur l'appareil par
/// le moteur de synchronisation. Lecture seule : seul le moteur les écrit.
class LecteurReferences {
  const LecteurReferences(this._documents);

  final MagasinDocuments _documents;

  /// Données brutes d'un jeu, ou `null` s'il n'a jamais été reçu.
  Future<Object?> jeu(String typeDonnee) async {
    final brut = await _documents.lire(typeDocumentsReference, typeDonnee);
    return brut == null ? null : jsonDecode(brut);
  }

  /// Un jeu formé d'une liste d'objets ; liste vide s'il manque.
  Future<List<Map<String, dynamic>>> liste(String typeDonnee) async {
    final donnees = await jeu(typeDonnee);
    if (donnees is! List) return const [];
    return donnees.whereType<Map<String, dynamic>>().toList();
  }
}
