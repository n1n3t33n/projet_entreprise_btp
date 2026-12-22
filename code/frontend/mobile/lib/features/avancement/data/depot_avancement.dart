import '../../../core/config/fonctions_terrain.dart';
import '../../../core/outils/identifiants.dart';
import '../../../core/stockage/magasin_documents.dart';
import '../../auth/domain/profil_utilisateur.dart';
import '../../stock/data/depot_stock.dart';
import '../../sync/data/depot_file_envoi.dart';
import '../../sync/data/lecteur_references.dart';
import '../domain/modeles.dart';
import 'avancement_serveur.dart';
import 'donnees_demo.dart';

/// Levée quand une transition d'étape n'est pas permise (ET-1) : par exemple
/// terminer une étape dont le métré ou les contrôles ne sont pas complets.
class TransitionInterditeException implements Exception {
  const TransitionInterditeException();
}

/// Dépôt de l'avancement sur l'appareil : étapes, journal d'exécution et
/// transitions de statut (ET-1). Chaque action est journalisée ; celles que
/// le serveur connaît partent dans la file d'envoi (F-14).
///
/// Deux sources d'étapes :
///  * **serveur** (`references` fourni) : les fiches de route et les étapes
///    à valider reçues à la synchronisation, auxquelles s'ajoutent les
///    actions saisies et pas encore confirmées ;
///  * **démonstration** (`references` absent) : un jeu local, modifié en
///    place par chaque action.
class DepotAvancement {
  DepotAvancement(
    this._documents,
    this._file, {
    DateTime Function()? horloge,
    this.fonctions = FonctionsTerrain.v1,
    LecteurReferences? references,
  }) : _horloge = horloge ?? DateTime.now,
       _references = references;

  final MagasinDocuments _documents;
  final DepotFileEnvoi _file;
  final DateTime Function() _horloge;
  final LecteurReferences? _references;

  bool get _modeServeur => _references != null;

  /// Fonctions hors modèle en vigueur : seules les conditions affichées
  /// (métré, contrôles) sont exigées pour terminer une étape (A7).
  final FonctionsTerrain fonctions;

  bool _peutTerminer(EtapeTravaux etape) => etape.peutEtreTermineeSi(
    exigerMetre: fonctions.metre,
    exigerControles: fonctions.controles,
  );

  static const String _type = 'avancement';

  Future<List<EtapeTravaux>> etapes() async {
    final references = _references;
    if (references != null) {
      final recues = etapesDepuisReferences(
        fiches: await references.liste(JeuxReference.fichesRoute),
        aValider: await references.liste(JeuxReference.etapesAValider),
      );
      return appliquerActionsEnAttente(recues, await _file.lister());
    }
    final brut = await _documents.lireListe(_type, 'etapes');
    if (brut != null) return brut.map(EtapeTravaux.fromJson).toList();
    final demo = etapesDemo(_horloge());
    await _ecrireEtapes(demo);
    return demo;
  }

  /// Journal d'exécution, du plus récent au plus ancien.
  Future<List<EvenementEtape>> evenements() async {
    final brut = await _documents.lireListe(_type, 'evenements');
    final liste = brut != null
        ? brut.map(EvenementEtape.fromJson).toList()
        : (_modeServeur ? <EvenementEtape>[] : evenementsDemo(_horloge()));
    if (brut == null) await _ecrireEvenements(liste);
    return liste..sort((a, b) => b.date.compareTo(a.date));
  }

  Future<EtapeTravaux> _etape(String id) async =>
      (await etapes()).firstWhere((e) => e.id == id);

  /// Les actions hors MPD (démarrage, pointage, réaffectation) ne sont pas
  /// enregistrées par le serveur : contre lui, elles ne sont pas permises.
  void _exigerDemonstration() {
    if (_modeServeur) throw const TransitionInterditeException();
  }

  /// Démarre une étape à faire : elle passe en cours et le pointage commence.
  Future<void> demarrer(String id, ProfilUtilisateur auteur) async {
    _exigerDemonstration();
    final etape = await _etape(id);
    if (etape.statut != StatutEtape.aFaire) {
      throw const TransitionInterditeException();
    }
    await _appliquer(
      etape.copie(statut: StatutEtape.enCours, debutPointage: _horloge()),
      TypeEvenement.demarrage,
      auteur,
    );
  }

  /// Met le pointage en pause ou le reprend. Le temps écoulé est conservé.
  Future<void> basculerPointage(String id, ProfilUtilisateur auteur) async {
    _exigerDemonstration();
    final etape = await _etape(id);
    if (etape.statut != StatutEtape.enCours) {
      throw const TransitionInterditeException();
    }
    final maintenant = _horloge();
    if (etape.pointageActif) {
      await _appliquer(
        etape.copie(
          secondesPointees: etape.dureePointee(maintenant).inSeconds,
          arreterPointage: true,
        ),
        TypeEvenement.pause,
        auteur,
      );
    } else {
      await _appliquer(
        etape.copie(debutPointage: maintenant),
        TypeEvenement.reprise,
        auteur,
      );
    }
  }

  /// Enregistre l'avancement du métré et l'état des contrôles de la gamme.
  Future<void> pointer(
    String id, {
    required num metreFait,
    required List<bool> controlesFaits,
    required ProfilUtilisateur auteur,
  }) async {
    _exigerDemonstration();
    final etape = await _etape(id);
    if (etape.statut != StatutEtape.enCours) {
      throw const TransitionInterditeException();
    }
    final borne = metreFait.clamp(0, etape.metreCible);
    await _appliquer(
      etape.copie(metreFait: borne, controlesFaits: controlesFaits),
      TypeEvenement.pointage,
      auteur,
      detail: '$borne / ${etape.metreCible} ${etape.uniteMetre}',
    );
  }

  /// Déclare l'étape terminée. Elle attend alors la validation d'un tiers.
  Future<void> terminer(String id, ProfilUtilisateur auteur) async {
    final etape = await _etape(id);
    if (etape.statut != StatutEtape.enCours || !_peutTerminer(etape)) {
      throw const TransitionInterditeException();
    }
    await _appliquer(
      etape.copie(
        statut: etape.controleRequis
            ? StatutEtape.termineeDeclaree
            : StatutEtape.validee,
        secondesPointees: etape.dureePointee(_horloge()).inSeconds,
        arreterPointage: true,
        idAuteurDeclaration: auteur.idUtilisateur,
        nomAuteurDeclaration: auteur.nomComplet,
      ),
      TypeEvenement.fin,
      auteur,
      detail: fonctions.metre
          ? '${etape.metreFait} / ${etape.metreCible} ${etape.uniteMetre}'
          : null,
      charge: chargeDeclaration(
        etape,
        idAuteur: auteur.idUtilisateur,
        nomAuteur: auteur.nomComplet,
      ),
    );
  }

  /// Signale un blocage : l'étape s'arrête et l'alerte part vers le bureau.
  Future<void> declarerBlocage(
    String id,
    Blocage blocage,
    ProfilUtilisateur auteur,
  ) async {
    final etape = await _etape(id);
    if (etape.statut == StatutEtape.validee ||
        etape.statut == StatutEtape.termineeDeclaree) {
      throw const TransitionInterditeException();
    }
    await _appliquer(
      etape.copie(
        statut: StatutEtape.bloquee,
        blocage: blocage,
        secondesPointees: etape.dureePointee(_horloge()).inSeconds,
        arreterPointage: true,
      ),
      TypeEvenement.blocage,
      auteur,
      detail: blocage.designationArticle ?? blocage.observations,
      charge: chargeBlocage(etape, blocage),
    );
  }

  /// Lève un blocage : l'étape reprend là où elle s'était arrêtée.
  Future<void> leverBlocage(String id, ProfilUtilisateur auteur) async {
    final etape = await _etape(id);
    if (etape.statut != StatutEtape.bloquee) {
      throw const TransitionInterditeException();
    }
    await _appliquer(
      etape.copie(
        statut: etape.metreFait > 0 ? StatutEtape.enCours : StatutEtape.aFaire,
        leverBlocage: true,
      ),
      TypeEvenement.leveeBlocage,
      auteur,
      charge: chargeLevee(etape),
    );
  }

  /// Valide ou refuse une étape déclarée terminée. Celui qui l'a déclarée ne
  /// peut pas la valider ; un refus, motivé par `observation` (RG-A2), la
  /// remet en cours.
  Future<void> decider(
    String id, {
    required bool accepte,
    required ProfilUtilisateur validateur,
    String? observation,
  }) async {
    final etape = await _etape(id);
    if (etape.statut != StatutEtape.termineeDeclaree) {
      throw const TransitionInterditeException();
    }
    if (etape.idAuteurDeclaration == validateur.idUtilisateur) {
      throw const SeparationFonctionsException();
    }
    await _appliquer(
      etape.copie(statut: accepte ? StatutEtape.validee : StatutEtape.enCours),
      accepte ? TypeEvenement.validation : TypeEvenement.rejet,
      validateur,
      detail: observation,
      charge: chargeDecisionEtape(etape, accepte: accepte, motif: observation),
    );
  }

  /// Confie l'étape à une autre équipe, avec une consigne de transmission.
  Future<void> reaffecter(
    String id, {
    required Equipe equipe,
    required String motif,
    required ProfilUtilisateur auteur,
    String? consigne,
  }) async {
    _exigerDemonstration();
    final etape = await _etape(id);
    if (etape.statut == StatutEtape.validee) {
      throw const TransitionInterditeException();
    }
    await _appliquer(
      etape.copie(
        equipe: equipe.nom,
        idResponsable: equipe.idChef,
        nomResponsable: equipe.nomChef,
      ),
      TypeEvenement.reaffectation,
      auteur,
      detail: [
        equipe.nom,
        motif,
        if (consigne != null && consigne.isNotEmpty) consigne,
      ].join(' · '),
    );
  }

  /// Journalise l'action ; en démonstration, met aussi l'étape à jour en
  /// place. `charge` : corps du contrat, pour les actions que le serveur
  /// enregistre ; les autres restent sur l'appareil.
  Future<void> _appliquer(
    EtapeTravaux etape,
    TypeEvenement type,
    ProfilUtilisateur auteur, {
    String? detail,
    Map<String, dynamic>? charge,
  }) async {
    final maintenant = _horloge();
    if (!_modeServeur) {
      final toutes = await etapes();
      await _ecrireEtapes([
        for (final e in toutes) e.id == etape.id ? etape : e,
      ]);
    }
    final evenement = EvenementEtape(
      uuid: genererUuid(),
      idEtape: etape.id,
      libelleEtape: etape.libelle,
      type: type,
      date: maintenant,
      nomAuteur: auteur.nomComplet,
      detail: detail,
    );
    await _ecrireEvenements([evenement, ...await evenements()]);
    final typeEnvoi = typeServeur(type);
    if (typeEnvoi == null || charge == null) return;
    await _file.enfiler(
      uuid: evenement.uuid,
      type: typeEnvoi,
      chargeUtile: {
        ...charge,
        'cree_le': maintenant.toIso8601String(),
        'resume': '${etape.repere} · ${etape.libelle}',
      },
    );
  }

  Future<void> _ecrireEtapes(List<EtapeTravaux> liste) => _documents
      .ecrireListe(_type, 'etapes', [for (final e in liste) e.toJson()]);

  Future<void> _ecrireEvenements(List<EvenementEtape> liste) => _documents
      .ecrireListe(_type, 'evenements', [for (final e in liste) e.toJson()]);
}
