import 'dart:convert';

import 'package:flutter/foundation.dart';

import 'modeles.dart';

/// Où en est un utilisateur dans son tutoriel, sur cet appareil.
@immutable
class ProgressionTutoriel {
  const ProgressionTutoriel({
    this.visiteVue = false,
    this.missions = const <String>{},
  });

  /// Relit la forme enregistrée. Un contenu absent ou illisible vaut
  /// « jamais commencé » : au pire, la visite est proposée une fois de plus.
  factory ProgressionTutoriel.depuisTexte(String? texte) {
    if (texte == null) return const ProgressionTutoriel();
    try {
      final json = jsonDecode(texte);
      if (json is! Map<String, dynamic> || json['version'] != version) {
        return const ProgressionTutoriel();
      }
      final missions = json['missions'];
      return ProgressionTutoriel(
        visiteVue: json['visiteVue'] == true,
        missions: missions is List
            ? missions.whereType<String>().toSet()
            : const <String>{},
      );
    } on FormatException {
      return const ProgressionTutoriel();
    }
  }

  /// À augmenter si le tutoriel change au point de devoir être revu par tous.
  static const int version = 1;

  final bool visiteVue;

  /// Codes des missions cochées.
  final Set<String> missions;

  String versTexte() => jsonEncode({
    'version': version,
    'visiteVue': visiteVue,
    'missions': missions.toList(),
  });

  ProgressionTutoriel avecVisiteVue() =>
      ProgressionTutoriel(visiteVue: true, missions: missions);

  /// Coche une mission, ou la décoche si elle l'était déjà.
  ProgressionTutoriel avecMissionBasculee(String code) {
    return ProgressionTutoriel(
      visiteVue: visiteVue,
      missions: missions.contains(code)
          ? missions.difference({code})
          : {...missions, code},
    );
  }

  /// Nombre de missions cochées parmi celles proposées au rôle.
  int faitesParmi(List<MissionTutoriel> proposees) =>
      proposees.where((mission) => missions.contains(mission.code)).length;
}
