import 'package:flutter/widgets.dart';

/// Fil d'Ariane du mobile (point f des améliorations, pendant de la
/// navigation par sous-sections du web) : chaque écran ouvert par-dessus
/// un onglet sait d'où il vient, et son en-tête l'affiche
/// (« Stock › Registre »).
///
/// Un maillon par écran. La racine porte le nom de l'onglet ; les maillons
/// suivants reçoivent le titre de leur écran quand son en-tête s'affiche.
class MaillonAriane {
  MaillonAriane.racine(String section) : parent = null, _titre = section;

  MaillonAriane.enfant(this.parent);

  final MaillonAriane? parent;
  String? _titre;

  String? get titre => _titre;

  /// Inscrit le titre de l'écran. Seul le premier titre compte : un écran
  /// racine d'onglet garde le nom de l'onglet.
  void inscrire(String titre) => _titre ??= titre;

  /// Titres des écrans précédents, du plus ancien au plus proche (sans
  /// l'écran courant). Les maillons encore sans titre sont ignorés.
  List<String> get chemin {
    final titres = <String>[];
    for (var m = parent; m != null; m = m.parent) {
      final titre = m.titre;
      if (titre != null) titres.insert(0, titre);
    }
    return titres;
  }
}

/// Transmet le maillon courant aux écrans et à leur en-tête.
class FilAriane extends InheritedWidget {
  const FilAriane({required this.maillon, required super.child, super.key});

  final MaillonAriane maillon;

  static MaillonAriane? de(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<FilAriane>()?.maillon;

  /// Lecture ponctuelle, hors construction (au moment d'ouvrir un écran).
  static MaillonAriane? lire(BuildContext context) =>
      context.getInheritedWidgetOfExactType<FilAriane>()?.maillon;

  @override
  bool updateShouldNotify(FilAriane ancien) => ancien.maillon != maillon;
}
