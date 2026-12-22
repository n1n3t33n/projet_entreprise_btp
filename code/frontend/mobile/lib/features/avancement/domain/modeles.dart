// Modèle de l'avancement des travaux côté terrain (CL-5, ET-1). Mêmes statuts
// que le poste de pilotage web : à faire, en cours, terminée déclarée,
// validée, bloquée.

/// Statut d'une étape de travaux (ET-1).
enum StatutEtape {
  aFaire('A_FAIRE'),
  enCours('EN_COURS'),
  termineeDeclaree('TERMINEE_DECLAREE'),
  validee('VALIDEE'),
  bloquee('BLOQUEE');

  const StatutEtape(this.code);

  final String code;

  static StatutEtape parCode(String code) =>
      values.firstWhere((s) => s.code == code, orElse: () => aFaire);
}

/// Motif de blocage du référentiel (EF-REF, `motifs_blocage`). Un motif qui
/// « requiert un article » impose de désigner l'article manquant (RG-A10).
class MotifBlocage {
  const MotifBlocage({
    required this.code,
    required this.libelle,
    this.requiertArticle = false,
  });

  factory MotifBlocage.fromJson(Map<String, dynamic> j) => MotifBlocage(
    code: j['code_motif'] as String,
    libelle: j['libelle'] as String,
    requiertArticle: j['requiert_article'] as bool? ?? false,
  );

  final String code;
  final String libelle;
  final bool requiertArticle;
}

/// Codes des motifs livrés avec le référentiel de démonstration du serveur
/// (`referentiels/demo.py`). Ils portent un libellé traduit et une icône ;
/// tout autre motif s'affiche avec le libellé reçu du serveur.
abstract final class CodesMotif {
  static const String manqueMateriel = 'MANQUE_MATERIEL';
  static const String attenteClient = 'ATTENTE_CLIENT';
  static const String intemperies = 'INTEMPERIES';
  static const String defautTechnique = 'DEFAUT_TECHNIQUE';
  static const String accesImpossible = 'ACCES_IMPOSSIBLE';
}

/// Anciennes natures enregistrées par les versions précédentes de
/// l'application, relues avec le code du motif correspondant.
const Map<String, String> _naturesHistoriques = {
  'ruptureMateriau': CodesMotif.manqueMateriel,
  'panneEngin': CodesMotif.defautTechnique,
  'intemperies': CodesMotif.intemperies,
  'nonConformite': CodesMotif.defautTechnique,
  'accesBloque': CodesMotif.accesImpossible,
};

enum GraviteBlocage { arretTotal, ralenti, alerte }

enum RetardEstime { deuxHeures, demiJournee, unJourEtPlus }

class Blocage {
  const Blocage({
    required this.codeMotif,
    required this.libelleMotif,
    required this.date,
    this.gravite = GraviteBlocage.arretTotal,
    this.retard = RetardEstime.deuxHeures,
    this.observations,
    this.idArticle,
    this.codeArticle,
    this.designationArticle,
  });

  factory Blocage.fromJson(Map<String, dynamic> j) => Blocage(
    codeMotif:
        j['code_motif'] as String? ??
        _naturesHistoriques[j['nature']] ??
        CodesMotif.defautTechnique,
    libelleMotif: j['libelle_motif'] as String? ?? '',
    gravite: GraviteBlocage.values.byName(
      j['gravite'] as String? ?? GraviteBlocage.arretTotal.name,
    ),
    retard: RetardEstime.values.byName(
      j['retard'] as String? ?? RetardEstime.deuxHeures.name,
    ),
    date: DateTime.parse(j['date'] as String),
    observations: j['observations'] as String?,
    idArticle: j['id_article'] as String?,
    codeArticle: j['code_article'] as String?,
    designationArticle: j['designation_article'] as String?,
  );

  /// Code du motif au référentiel (`code_motif` de l'API).
  final String codeMotif;

  /// Libellé reçu du serveur, affiché si le code n'a pas de traduction.
  final String libelleMotif;

  /// Gravité et retard : hors MPD, masqués en v1 (A7).
  final GraviteBlocage gravite;
  final RetardEstime retard;
  final DateTime date;
  final String? observations;

  /// Article manquant, obligatoire si le motif le requiert (RG-A10).
  final String? idArticle;
  final String? codeArticle;
  final String? designationArticle;

  Map<String, dynamic> toJson() => {
    'code_motif': codeMotif,
    'libelle_motif': libelleMotif,
    'gravite': gravite.name,
    'retard': retard.name,
    'date': date.toIso8601String(),
    'observations': observations,
    'id_article': idArticle,
    'code_article': codeArticle,
    'designation_article': designationArticle,
  };
}

/// Étape de travaux d'une fiche de route.
class EtapeTravaux {
  const EtapeTravaux({
    required this.id,
    required this.libelle,
    required this.detail,
    required this.corpsEtat,
    required this.zone,
    required this.statut,
    required this.equipe,
    required this.idResponsable,
    required this.nomResponsable,
    required this.metreCible,
    required this.metreFait,
    required this.uniteMetre,
    required this.controles,
    required this.controlesFaits,
    required this.controleRequis,
    required this.secondesPointees,
    this.numero,
    this.horaire,
    this.debutPointage,
    this.idAuteurDeclaration,
    this.nomAuteurDeclaration,
    this.blocage,
  });

  factory EtapeTravaux.fromJson(Map<String, dynamic> j) => EtapeTravaux(
    id: j['id'] as String,
    libelle: j['libelle'] as String,
    detail: j['detail'] as String,
    corpsEtat: j['corps_etat'] as String,
    zone: j['zone'] as String,
    statut: StatutEtape.parCode(j['statut'] as String),
    equipe: j['equipe'] as String,
    idResponsable: j['id_responsable'] as String,
    nomResponsable: j['nom_responsable'] as String,
    metreCible: j['metre_cible'] as num,
    metreFait: j['metre_fait'] as num,
    uniteMetre: j['unite_metre'] as String,
    controles: (j['controles'] as List<dynamic>).cast<String>(),
    controlesFaits: (j['controles_faits'] as List<dynamic>).cast<bool>(),
    controleRequis: j['controle_requis'] as bool,
    secondesPointees: j['secondes_pointees'] as int,
    numero: j['numero'] as String?,
    horaire: j['horaire'] as String?,
    debutPointage: j['debut_pointage'] == null
        ? null
        : DateTime.parse(j['debut_pointage'] as String),
    idAuteurDeclaration: j['id_auteur_declaration'] as String?,
    nomAuteurDeclaration: j['nom_auteur_declaration'] as String?,
    blocage: j['blocage'] == null
        ? null
        : Blocage.fromJson(j['blocage'] as Map<String, dynamic>),
  );

  /// Identifiant de l'étape : `id_etape` du serveur, ou numéro de
  /// démonstration (« 104 »).
  final String id;

  /// Repère affiché quand l'identifiant n'est pas lisible (UUID du serveur) :
  /// logement et ordre de l'étape (« A01-2 »).
  final String? numero;

  /// Ce que l'écran affiche après « # ».
  String get repere => numero ?? id;
  final String libelle;
  final String detail;
  final String corpsEtat;
  final String zone;
  final StatutEtape statut;
  final String equipe;
  final String idResponsable;
  final String nomResponsable;

  /// Quantité d'ouvrage à réaliser et quantité déjà pointée.
  final num metreCible;
  final num metreFait;
  final String uniteMetre;

  /// Points de contrôle de la gamme opératoire, et leur état.
  final List<String> controles;
  final List<bool> controlesFaits;

  /// Vrai si l'étape exige une validation explicite par un tiers.
  final bool controleRequis;

  /// Temps déjà pointé, hors session en cours.
  final int secondesPointees;
  final String? horaire;

  /// Début de la session de pointage active ; `null` si le pointage est arrêté.
  final DateTime? debutPointage;

  /// Auteur de la déclaration de fin : il ne peut pas valider l'étape.
  final String? idAuteurDeclaration;
  final String? nomAuteurDeclaration;
  final Blocage? blocage;

  double get progression =>
      metreCible <= 0 ? 0 : (metreFait / metreCible).clamp(0, 1).toDouble();

  bool get pointageActif => debutPointage != null;

  bool get controlesComplets => controlesFaits.every((fait) => fait);

  /// Une étape ne peut être déclarée terminée que métré atteint et contrôles
  /// de la gamme tous cochés, **pour les seules conditions exigées** : le
  /// métré et les contrôles sont masqués en v1 (absents du MPD, décision A7,
  /// voir `FonctionsTerrain`), et une condition invisible ne doit pas
  /// bloquer l'opérateur.
  bool peutEtreTermineeSi({
    required bool exigerMetre,
    required bool exigerControles,
  }) =>
      (!exigerMetre || metreFait >= metreCible) &&
      (!exigerControles || controlesComplets);

  Duration dureePointee(DateTime maintenant) {
    final debut = debutPointage;
    final session = debut == null ? 0 : maintenant.difference(debut).inSeconds;
    return Duration(seconds: secondesPointees + (session < 0 ? 0 : session));
  }

  EtapeTravaux copie({
    StatutEtape? statut,
    String? equipe,
    String? idResponsable,
    String? nomResponsable,
    num? metreFait,
    List<bool>? controlesFaits,
    int? secondesPointees,
    DateTime? debutPointage,
    bool arreterPointage = false,
    String? idAuteurDeclaration,
    String? nomAuteurDeclaration,
    Blocage? blocage,
    bool leverBlocage = false,
  }) => EtapeTravaux(
    id: id,
    libelle: libelle,
    detail: detail,
    corpsEtat: corpsEtat,
    zone: zone,
    statut: statut ?? this.statut,
    equipe: equipe ?? this.equipe,
    idResponsable: idResponsable ?? this.idResponsable,
    nomResponsable: nomResponsable ?? this.nomResponsable,
    metreCible: metreCible,
    metreFait: metreFait ?? this.metreFait,
    uniteMetre: uniteMetre,
    controles: controles,
    controlesFaits: controlesFaits ?? this.controlesFaits,
    controleRequis: controleRequis,
    secondesPointees: secondesPointees ?? this.secondesPointees,
    numero: numero,
    horaire: horaire,
    debutPointage: arreterPointage
        ? null
        : (debutPointage ?? this.debutPointage),
    idAuteurDeclaration: idAuteurDeclaration ?? this.idAuteurDeclaration,
    nomAuteurDeclaration: nomAuteurDeclaration ?? this.nomAuteurDeclaration,
    blocage: leverBlocage ? null : (blocage ?? this.blocage),
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'libelle': libelle,
    'detail': detail,
    'corps_etat': corpsEtat,
    'zone': zone,
    'statut': statut.code,
    'equipe': equipe,
    'id_responsable': idResponsable,
    'nom_responsable': nomResponsable,
    'metre_cible': metreCible,
    'metre_fait': metreFait,
    'unite_metre': uniteMetre,
    'controles': controles,
    'controles_faits': controlesFaits,
    'controle_requis': controleRequis,
    'secondes_pointees': secondesPointees,
    'numero': numero,
    'horaire': horaire,
    'debut_pointage': debutPointage?.toIso8601String(),
    'id_auteur_declaration': idAuteurDeclaration,
    'nom_auteur_declaration': nomAuteurDeclaration,
    'blocage': blocage?.toJson(),
  };
}

/// Nature d'un événement du journal d'étape.
enum TypeEvenement {
  demarrage,
  pointage,
  pause,
  reprise,
  blocage,
  leveeBlocage,
  fin,
  validation,
  rejet,
  reaffectation,
}

/// Événement d'exécution d'une étape : journal horodaté, non modifiable.
class EvenementEtape {
  const EvenementEtape({
    required this.uuid,
    required this.idEtape,
    required this.libelleEtape,
    required this.type,
    required this.date,
    required this.nomAuteur,
    this.detail,
  });

  factory EvenementEtape.fromJson(Map<String, dynamic> j) => EvenementEtape(
    uuid: j['uuid'] as String,
    idEtape: j['id_etape'] as String,
    libelleEtape: j['libelle_etape'] as String,
    type: TypeEvenement.values.byName(j['type'] as String),
    date: DateTime.parse(j['date'] as String),
    nomAuteur: j['nom_auteur'] as String,
    detail: j['detail'] as String?,
  );

  final String uuid;
  final String idEtape;
  final String libelleEtape;
  final TypeEvenement type;
  final DateTime date;
  final String nomAuteur;
  final String? detail;

  Map<String, dynamic> toJson() => {
    'uuid': uuid,
    'id_etape': idEtape,
    'libelle_etape': libelleEtape,
    'type': type.name,
    'date': date.toIso8601String(),
    'nom_auteur': nomAuteur,
    'detail': detail,
  };
}

/// Équipe pouvant reprendre une étape, avec sa charge actuelle (0 à 1).
class Equipe {
  const Equipe({
    required this.nom,
    required this.idChef,
    required this.nomChef,
    required this.effectif,
    required this.charge,
  });

  final String nom;
  final String idChef;
  final String nomChef;
  final int effectif;
  final double charge;
}

/// Où en sont les étapes dans leur cycle (point c des améliorations) : même
/// regroupement que le poste web (pilotage, « Parcours des étapes »).
///
/// Une étape avance de « à faire ou en cours » vers « à contrôler » (déclarée
/// terminée), puis « validée ». Une étape bloquée sort du parcours jusqu'à la
/// levée du blocage : elle est comptée à part.
class ParcoursEtapes {
  const ParcoursEtapes({
    required this.aFaireOuEnCours,
    required this.aControler,
    required this.validees,
    required this.bloquees,
  });

  factory ParcoursEtapes.depuis(Iterable<EtapeTravaux> etapes) {
    var aFaire = 0;
    var aControler = 0;
    var validees = 0;
    var bloquees = 0;
    for (final etape in etapes) {
      switch (etape.statut) {
        case StatutEtape.aFaire:
        case StatutEtape.enCours:
          aFaire++;
        case StatutEtape.termineeDeclaree:
          aControler++;
        case StatutEtape.validee:
          validees++;
        case StatutEtape.bloquee:
          bloquees++;
      }
    }
    return ParcoursEtapes(
      aFaireOuEnCours: aFaire,
      aControler: aControler,
      validees: validees,
      bloquees: bloquees,
    );
  }

  final int aFaireOuEnCours;
  final int aControler;
  final int validees;
  final int bloquees;

  int get total => aFaireOuEnCours + aControler + validees + bloquees;
}
