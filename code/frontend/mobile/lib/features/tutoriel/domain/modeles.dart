import '../../../core/navigation/onglet_role.dart';
import '../../../l10n/traductions.dart';

/// Texte lu dans la langue courante au moment de l'affichage.
typedef TexteTraduit = String Function(Traductions t);

/// Codes des zones de l'écran que la visite peut éclairer. Chaque zone est
/// posée dans un écran par un widget `Repere`.
abstract final class Reperes {
  static const String onglets = 'onglets';
  static const String synchro = 'synchro';
  static const String principal = 'principal';
  static const String raccourcis = 'raccourcis';
  static const String sorties = 'sorties';
  static const String parcours = 'parcours';
  static const String synthese = 'synthese';
  static const String langue = 'langue';
  static const String aide = 'aide';

  /// Bouton d'un onglet dans la barre du bas.
  static String onglet(OngletRole onglet) => 'onglet-${onglet.name}';
}

/// Une étape de la visite guidée : une phrase, sur un vrai écran.
class EtapeVisite {
  const EtapeVisite({
    required this.titre,
    required this.texte,
    this.onglet,
    this.repere,
  });

  final TexteTraduit titre;
  final TexteTraduit texte;

  /// Onglet à afficher ; `null` pour rester où l'on est.
  final OngletRole? onglet;

  /// Zone à éclairer ; `null` pour une bulle au centre de l'écran.
  final String? repere;
}

/// Une petite mission à faire soi-même après la visite.
///
/// Une mission ne demande jamais d'enregistrer une donnée « pour essayer » :
/// les mouvements et les journaux ne s'effacent pas (RG-A5).
class MissionTutoriel {
  const MissionTutoriel({
    required this.code,
    required this.titre,
    required this.aide,
    required this.onglet,
  });

  /// Identifiant stable, enregistré quand la mission est cochée.
  final String code;
  final TexteTraduit titre;
  final TexteTraduit aide;

  /// Onglet où la mission se réalise.
  final OngletRole onglet;
}

/// Contenu du tutoriel d'un rôle.
class ParcoursTutoriel {
  const ParcoursTutoriel({required this.etapes, required this.missions});

  final List<EtapeVisite> etapes;
  final List<MissionTutoriel> missions;

  /// Ne garde que ce qui mène à un onglet ouvert à l'utilisateur.
  ParcoursTutoriel pourOnglets(List<OngletRole> onglets) {
    return ParcoursTutoriel(
      etapes: [
        for (final etape in etapes)
          if (etape.onglet == null || onglets.contains(etape.onglet)) etape,
      ],
      missions: [
        for (final mission in missions)
          if (onglets.contains(mission.onglet)) mission,
      ],
    );
  }
}
