import '../../sync/data/depot_file_envoi.dart';
import '../../sync/data/lot_envoi.dart';
import '../domain/modeles.dart';

// Passerelle entre l'avancement du téléphone et le contrat du serveur
// (`avancement/api/synchronisation.py`, `LigneEtapeDto`) : traduction des
// jeux de référence reçus en étapes, et charges utiles des quatre types
// d'événement rejoués par lot. Fonctions pures, sans état.

/// Types d'événement de l'avancement connus du serveur (F-14).
abstract final class TypesEvenementEtape {
  static const String declaration = 'DECLARATION_ETAPE';
  static const String blocage = 'BLOCAGE_ETAPE';
  static const String levee = 'LEVEE_BLOCAGE';
  static const String decision = 'DECISION_ETAPE';

  static const Set<String> tous = {declaration, blocage, levee, decision};
}

/// Longueur maximale d'un commentaire d'étape (`LONGUEUR_COMMENTAIRE`).
const int longueurCommentaireMax = 120;

/// Type d'événement serveur d'une action du journal, ou `null` quand l'action
/// reste sur l'appareil : démarrage, pointage, pause, reprise et
/// réaffectation sont hors MPD (A7) ; l'affectation se fait au bureau.
String? typeServeur(TypeEvenement type) => switch (type) {
  TypeEvenement.fin => TypesEvenementEtape.declaration,
  TypeEvenement.blocage => TypesEvenementEtape.blocage,
  TypeEvenement.leveeBlocage => TypesEvenementEtape.levee,
  TypeEvenement.validation ||
  TypeEvenement.rejet => TypesEvenementEtape.decision,
  TypeEvenement.demarrage ||
  TypeEvenement.pointage ||
  TypeEvenement.pause ||
  TypeEvenement.reprise ||
  TypeEvenement.reaffectation => null,
};

String? _commentaire(String? texte) {
  final propre = texte?.trim() ?? '';
  if (propre.isEmpty) return null;
  return propre.length <= longueurCommentaireMax
      ? propre
      : propre.substring(0, longueurCommentaireMax);
}

/// Corps de `POST /etapes/{id}/declaration`, avec l'identifiant de l'étape.
Map<String, dynamic> chargeDeclaration(
  EtapeTravaux etape, {
  required String idAuteur,
  required String nomAuteur,
}) => {
  'id_etape': etape.id,
  cleLocale: {'id_auteur': idAuteur, 'nom_auteur': nomAuteur},
};

/// Corps de `POST /etapes/{id}/blocage` (`code_motif`, article manquant).
Map<String, dynamic> chargeBlocage(EtapeTravaux etape, Blocage blocage) => {
  'id_etape': etape.id,
  'code_motif': blocage.codeMotif,
  'commentaire': ?_commentaire(blocage.observations),
  'article_id_article': ?blocage.idArticle,
  cleLocale: blocage.toJson(),
};

/// Corps de `POST /etapes/{id}/levee-blocage`.
Map<String, dynamic> chargeLevee(EtapeTravaux etape) => {'id_etape': etape.id};

/// Corps de `POST /etapes/{id}/validation` : `ACCEPTE` ou `REFUSE`, motif
/// obligatoire pour un refus (RG-A2).
Map<String, dynamic> chargeDecisionEtape(
  EtapeTravaux etape, {
  required bool accepte,
  String? motif,
}) => {
  'id_etape': etape.id,
  'decision': accepte ? 'ACCEPTE' : 'REFUSE',
  'motif': ?_commentaire(motif),
};

/// Étape d'une fiche de route ou de la liste à valider (`LigneEtapeDto`).
EtapeTravaux etapeDepuisServeur(
  Map<String, dynamic> j, {
  String idResponsable = '',
  String nomResponsable = '',
}) {
  final logement = j['numero_logement'] as String? ?? '';
  return EtapeTravaux(
    id: j['id_etape'] as String,
    numero: '$logement-${j['ordre']}',
    libelle: j['libelle_etape'] as String? ?? '',
    detail: j['libelle_corps_etat'] as String? ?? '',
    corpsEtat: j['libelle_corps_etat'] as String? ?? '',
    zone: logement,
    statut: StatutEtape.parCode(j['statut'] as String? ?? ''),
    equipe: '',
    idResponsable: idResponsable,
    nomResponsable: nomResponsable,
    metreCible: 0,
    metreFait: 0,
    uniteMetre: '',
    controles: const [],
    controlesFaits: const [],
    controleRequis: j['controle_requis'] as bool? ?? false,
    secondesPointees: 0,
    idAuteurDeclaration: j['id_auteur_declaration'] as String?,
    nomAuteurDeclaration: j['nom_auteur_declaration'] as String?,
  );
}

/// Étapes vues par l'opérateur : celles de ses fiches de route ouvertes,
/// puis celles qu'il doit contrôler (sans doublon).
List<EtapeTravaux> etapesDepuisReferences({
  required List<Map<String, dynamic>> fiches,
  required List<Map<String, dynamic>> aValider,
}) {
  final etapes = <String, EtapeTravaux>{};
  for (final fiche in fiches) {
    final idTechnicien = fiche['utilisateur_id_utilisateur'] as String? ?? '';
    final nomTechnicien = fiche['nom_technicien'] as String? ?? '';
    for (final ligne in (fiche['lignes'] as List<dynamic>? ?? const [])) {
      final etape = (ligne as Map<String, dynamic>)['etape'];
      if (etape is! Map<String, dynamic>) continue;
      final traduite = etapeDepuisServeur(
        etape,
        idResponsable: idTechnicien,
        nomResponsable: nomTechnicien,
      );
      etapes.putIfAbsent(traduite.id, () => traduite);
    }
  }
  for (final etape in aValider) {
    final traduite = etapeDepuisServeur(etape);
    etapes.putIfAbsent(traduite.id, () => traduite);
  }
  return etapes.values.toList();
}

/// Applique aux étapes reçues du serveur les actions saisies sur l'appareil
/// et pas encore confirmées (en attente ou en cours d'envoi), dans l'ordre de
/// saisie : l'écran montre tout de suite l'effet attendu. Une action refusée
/// par le serveur n'est pas appliquée : elle reste dans la liste des refus.
List<EtapeTravaux> appliquerActionsEnAttente(
  List<EtapeTravaux> etapes,
  List<EvenementEnFile> file,
) {
  final actions =
      file
          .where(
            (e) => e.enAttente && TypesEvenementEtape.tous.contains(e.type),
          )
          .toList()
        ..sort((a, b) => a.creeLe.compareTo(b.creeLe));
  final parId = {for (final e in etapes) e.id: e};
  for (final action in actions) {
    final id = action.chargeUtile['id_etape'];
    final etape = parId[id];
    if (etape == null) continue;
    parId[etape.id] = _appliquer(etape, action);
  }
  return [for (final e in etapes) parId[e.id] ?? e];
}

EtapeTravaux _appliquer(EtapeTravaux etape, EvenementEnFile action) {
  final charge = action.chargeUtile;
  final local = charge[cleLocale];
  switch (action.type) {
    case TypesEvenementEtape.declaration:
      final auteur = local is Map<String, dynamic> ? local : const {};
      return etape.copie(
        statut: etape.controleRequis
            ? StatutEtape.termineeDeclaree
            : StatutEtape.validee,
        idAuteurDeclaration: auteur['id_auteur'] as String?,
        nomAuteurDeclaration: auteur['nom_auteur'] as String?,
      );
    case TypesEvenementEtape.blocage:
      return etape.copie(
        statut: StatutEtape.bloquee,
        blocage: local is Map<String, dynamic>
            ? Blocage.fromJson(local)
            : Blocage(
                codeMotif: charge['code_motif'] as String? ?? '',
                libelleMotif: '',
                date: action.creeLe,
              ),
      );
    case TypesEvenementEtape.levee:
      return etape.copie(statut: StatutEtape.enCours, leverBlocage: true);
    case TypesEvenementEtape.decision:
      return etape.copie(
        statut: charge['decision'] == 'ACCEPTE'
            ? StatutEtape.validee
            : StatutEtape.enCours,
      );
  }
  return etape;
}
