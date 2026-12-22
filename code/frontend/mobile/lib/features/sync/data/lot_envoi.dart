import '../domain/statut_envoi.dart';
import 'depot_file_envoi.dart';

/// Nombre maximal d'événements par lot (contrat § Synchronisation).
const int evenementsParLotMax = 200;

/// Clés de la charge utile qui ne servent qu'à l'appareil (libellé affiché,
/// instant de saisie déjà porté par `horodatage_appareil`) : elles ne
/// partent pas au serveur.
const Set<String> clesLocales = {'resume', 'cree_le', cleLocale};

/// Clé des informations d'affichage gardées sur l'appareil avec une saisie
/// (libellés, auteur) : elles servent à montrer l'effet attendu de la saisie
/// tant que le serveur ne l'a pas confirmée, et ne partent jamais.
const String cleLocale = 'local';

/// Événement tel qu'il part au serveur.
class EvenementLot {
  const EvenementLot({
    required this.uuid,
    required this.type,
    required this.horodatageAppareil,
    required this.chargeUtile,
  });

  factory EvenementLot.depuis(EvenementEnFile evenement) => EvenementLot(
    uuid: evenement.uuid,
    type: evenement.type,
    horodatageAppareil: evenement.creeLe,
    chargeUtile: {
      for (final entree in evenement.chargeUtile.entries)
        if (!clesLocales.contains(entree.key)) entree.key: entree.value,
    },
  );

  final String uuid;
  final String type;
  final DateTime horodatageAppareil;
  final Map<String, dynamic> chargeUtile;

  Map<String, dynamic> versJson() => {
    'uuid': uuid,
    'type': type,
    // En temps universel : le serveur compare cette heure à la sienne
    // (dérive d'horloge, RG-S11).
    'horodatage_appareil': horodatageAppareil.toUtc().toIso8601String(),
    'charge_utile': chargeUtile,
  };
}

/// Lot envoyé par `POST /api/synchronisation/lots`. L'identifiant est tiré
/// une fois : renvoyé après une coupure, le même lot rend les résultats déjà
/// enregistrés, sans rien retraiter (Q-AH).
class LotEnvoi {
  const LotEnvoi({
    required this.idLot,
    required this.horodatageEnvoi,
    required this.evenements,
  });

  final String idLot;
  final DateTime horodatageEnvoi;
  final List<EvenementLot> evenements;

  Map<String, dynamic> versJson() => {
    'id_lot': idLot,
    'horodatage_envoi': horodatageEnvoi.toUtc().toIso8601String(),
    'evenements': [for (final e in evenements) e.versJson()],
  };
}

/// Résultat d'un événement renvoyé par le serveur.
class ResultatDistant {
  const ResultatDistant({
    required this.uuidEvenement,
    required this.statut,
    this.codeRejet,
    this.motifRejet,
  });

  factory ResultatDistant.fromJson(Map<String, dynamic> json) =>
      ResultatDistant(
        uuidEvenement: json['uuid_evenement'] as String,
        statut: StatutEnvoi.parCode(json['statut'] as String),
        codeRejet: json['code_rejet'] as String?,
        motifRejet: json['motif_rejet'] as String?,
      );

  final String uuidEvenement;
  final StatutEnvoi statut;
  final String? codeRejet;
  final String? motifRejet;

  /// Accepté ou déjà reçu : l'événement quitte la file (AC-2).
  bool get purge =>
      statut == StatutEnvoi.accepte || statut == StatutEnvoi.dejaRecu;
}

/// Motif d'un refus, gardé sur l'appareil pour être montré à l'opérateur
/// (EF-SYN-06).
class RejetEvenement {
  const RejetEvenement({this.code, this.motif});

  factory RejetEvenement.fromJson(Map<String, dynamic> json) => RejetEvenement(
    code: json['code'] as String?,
    motif: json['motif'] as String?,
  );

  final String? code;
  final String? motif;

  Map<String, dynamic> toJson() => {'code': code, 'motif': motif};
}

/// Événements du prochain lot : ceux qui attendent, dans l'ordre de saisie
/// (Q-AG), 200 au plus. Pour reprendre un lot interrompu, [reprise] limite
/// le choix aux événements qu'il contenait.
List<EvenementEnFile> evenementsDuLot(
  List<EvenementEnFile> file, {
  Set<String>? reprise,
}) {
  final attente = [
    for (final e in file)
      if (e.enAttente && (reprise == null || reprise.contains(e.uuid))) e,
  ]..sort((a, b) => a.creeLe.compareTo(b.creeLe));
  return attente.take(evenementsParLotMax).toList();
}
