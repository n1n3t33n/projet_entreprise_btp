import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/config/env.dart';
import '../../../core/outils/identifiants.dart';
import '../../../core/providers.dart';
import '../../../core/stockage/magasin_documents.dart';
import '../domain/statut_envoi.dart';
import 'depot_file_envoi.dart';
import 'lot_envoi.dart';
import 'service_synchronisation.dart';

/// Nombre de lots envoyés au plus par synchronisation (200 événements
/// chacun) : borne une file très chargée sans bloquer l'écran trop longtemps.
const int lotsParSynchronisationMax = 10;

/// Type des documents où le moteur range son état sur l'appareil.
const String typeDocumentsSynchro = 'synchronisation';

/// Type des documents où sont rangés les jeux de référence reçus (un par
/// jeu : `articles`, `stock`, `fiches_route`…).
const String typeDocumentsReference = 'reference';

/// État de la synchronisation de l'appareil, tel que l'écran l'affiche.
class EtatSynchronisation {
  const EtatSynchronisation({
    this.derniere,
    this.echec,
    this.rejets = const {},
    this.intervalleMin = intervalleAutomatiqueParDefautMin,
  });

  factory EtatSynchronisation.fromJson(Map<String, dynamic> json) {
    final echec = json['echec'] as String?;
    final rejets = json['rejets'] as Map<String, dynamic>? ?? const {};
    return EtatSynchronisation(
      derniere: json['derniere'] == null
          ? null
          : DateTime.tryParse(json['derniere'] as String),
      echec: echec == null
          ? null
          : CauseEchec.values.where((c) => c.name == echec).firstOrNull,
      rejets: {
        for (final r in rejets.entries)
          r.key: RejetEvenement.fromJson(r.value as Map<String, dynamic>),
      },
      intervalleMin:
          (json['intervalle_min'] as num?)?.toInt() ??
          intervalleAutomatiqueParDefautMin,
    );
  }

  /// Dernière synchronisation réussie.
  final DateTime? derniere;

  /// Cause du dernier échec, effacée par la synchronisation réussie suivante.
  final CauseEchec? echec;

  /// Motif de chaque événement refusé, par identifiant d'événement.
  final Map<String, RejetEvenement> rejets;

  /// Intervalle de synchronisation automatique (réglage du serveur).
  final int intervalleMin;

  EtatSynchronisation copie({
    DateTime? derniere,
    CauseEchec? echec,
    bool sansEchec = false,
    Map<String, RejetEvenement>? rejets,
    int? intervalleMin,
  }) => EtatSynchronisation(
    derniere: derniere ?? this.derniere,
    echec: sansEchec ? null : (echec ?? this.echec),
    rejets: rejets ?? this.rejets,
    intervalleMin: intervalleMin ?? this.intervalleMin,
  );

  Map<String, dynamic> toJson() => {
    'derniere': derniere?.toIso8601String(),
    'echec': echec?.name,
    'rejets': {for (final r in rejets.entries) r.key: r.value.toJson()},
    'intervalle_min': intervalleMin,
  };
}

/// Compte rendu d'une synchronisation, pour le message affiché.
class BilanSynchronisation {
  const BilanSynchronisation({
    this.acceptes = 0,
    this.rejetes = 0,
    this.echec,
    this.dejaEnCours = false,
  });

  /// Intégrés par le serveur (acceptés ou déjà reçus).
  final int acceptes;
  final int rejetes;
  final CauseEchec? echec;

  /// Une synchronisation tournait déjà : rien n'a été relancé.
  final bool dejaEnCours;

  int get envoyes => acceptes + rejetes;
}

/// Moteur de synchronisation (SQ-2, EF-SYN-01 à 04, ET-3).
///
///  1. envoie la file par lots de 200 au plus, dans l'ordre de saisie ;
///     l'identifiant de chaque lot est noté avant l'envoi : après une
///     coupure, le même lot est renvoyé et le serveur rend les résultats
///     déjà enregistrés, sans rien retraiter ;
///  2. rapproche chaque résultat par `uuid_evenement` : accepté ou déjà
///     reçu, l'événement quitte la file ; refusé, il y reste avec son motif,
///     et l'opérateur peut le renvoyer ou l'abandonner ;
///  3. télécharge les jeux de référence changés depuis les versions
///     détenues et les range sur l'appareil.
///
/// Le transport est injecté ([ServiceSynchronisation]) : le même moteur
/// tourne contre le serveur ou contre la simulation.
class MoteurSynchronisation {
  MoteurSynchronisation(
    this._documents,
    this._file,
    this._service, {
    DateTime Function()? horloge,
    String Function()? genererIdLot,
  }) : _horloge = horloge ?? DateTime.now,
       _genererIdLot = genererIdLot ?? genererUuid;

  final MagasinDocuments _documents;
  final DepotFileEnvoi _file;
  final ServiceSynchronisation _service;
  final DateTime Function() _horloge;
  final String Function() _genererIdLot;

  bool _occupe = false;

  static const String _cleEtat = 'etat';
  static const String _cleLot = 'lot_en_cours';
  static const String _cleVersions = 'versions';

  Future<EtatSynchronisation> etat() async {
    final brut = await _documents.lireObjet(typeDocumentsSynchro, _cleEtat);
    return brut == null
        ? const EtatSynchronisation()
        : EtatSynchronisation.fromJson(brut);
  }

  Future<void> _ecrire(EtatSynchronisation etat) =>
      _documents.ecrireObjet(typeDocumentsSynchro, _cleEtat, etat.toJson());

  /// Envoie la file, puis met à jour les références. Ne lève pas : un échec
  /// est rendu dans le bilan et gardé dans l'état.
  Future<BilanSynchronisation> synchroniser() async {
    if (_occupe) return const BilanSynchronisation(dejaEnCours: true);
    _occupe = true;
    var acceptes = 0;
    var rejetes = 0;
    try {
      await _purgerAnciensEnvois();
      for (var tour = 0; tour < lotsParSynchronisationMax; tour++) {
        final lot = await _prochainLot();
        if (lot == null) break;
        final resultats = await _service.envoyerLot(lot);
        final bilan = await _rapprocher(resultats);
        acceptes += bilan.acceptes;
        rejetes += bilan.rejetes;
        await _documents.supprimer(typeDocumentsSynchro, _cleLot);
      }
      await _telechargerReferences();
      await _ecrire(
        (await etat()).copie(derniere: _horloge(), sansEchec: true),
      );
      return BilanSynchronisation(acceptes: acceptes, rejetes: rejetes);
    } on EchecSynchronisation catch (e) {
      // Révoqué : les données viennent d'être effacées, rien à écrire.
      if (e.cause != CauseEchec.revoque) {
        await _ecrire((await etat()).copie(echec: e.cause));
      }
      return BilanSynchronisation(
        acceptes: acceptes,
        rejetes: rejetes,
        echec: e.cause,
      );
    } finally {
      _occupe = false;
    }
  }

  /// Remet un événement refusé dans la file, pour un nouvel essai.
  Future<void> renvoyer(String uuid) async {
    await _file.marquer(uuid, StatutEnvoi.enAttente);
    await _oublierRejet(uuid);
  }

  /// Abandonne une saisie refusée : elle quitte l'appareil.
  Future<void> abandonner(String uuid) async {
    await _file.retirer(uuid);
    await _oublierRejet(uuid);
  }

  /// Lit l'intervalle réglé par l'administrateur et le garde pour les
  /// prochaines ouvertures hors réseau.
  Future<int> intervalleAutomatique() async {
    final courant = await etat();
    try {
      final minutes = await _service.intervalleAutomatique();
      if (minutes != courant.intervalleMin) {
        await _ecrire(courant.copie(intervalleMin: minutes));
      }
      return minutes;
    } on EchecSynchronisation {
      return courant.intervalleMin;
    }
  }

  /// Jeu de référence reçu du serveur, ou `null` s'il n'a jamais été reçu.
  Future<Object?> reference(String typeDonnee) async {
    final brut = await _documents.lire(typeDocumentsReference, typeDonnee);
    return brut == null ? null : jsonDecode(brut);
  }

  /// Les versions précédentes de l'application gardaient les événements
  /// envoyés dans la file : ils en sortent maintenant (AC-2).
  Future<void> _purgerAnciensEnvois() async {
    for (final e in await _file.lister()) {
      if (e.statut == StatutEnvoi.accepte || e.statut == StatutEnvoi.dejaRecu) {
        await _file.retirer(e.uuid);
      }
    }
  }

  Future<LotEnvoi?> _prochainLot() async {
    final file = await _file.lister();
    final enCours = await _documents.lireObjet(typeDocumentsSynchro, _cleLot);
    if (enCours != null) {
      final reprise = {
        for (final u in enCours['uuids'] as List<dynamic>) u as String,
      };
      final evenements = evenementsDuLot(file, reprise: reprise);
      if (evenements.isNotEmpty) {
        return _lot(enCours['id_lot'] as String, evenements);
      }
      await _documents.supprimer(typeDocumentsSynchro, _cleLot);
    }
    final evenements = evenementsDuLot(file);
    if (evenements.isEmpty) return null;
    final idLot = _genererIdLot();
    await _documents.ecrireObjet(typeDocumentsSynchro, _cleLot, {
      'id_lot': idLot,
      'uuids': [for (final e in evenements) e.uuid],
    });
    return _lot(idLot, evenements);
  }

  LotEnvoi _lot(String idLot, List<EvenementEnFile> evenements) => LotEnvoi(
    idLot: idLot,
    horodatageEnvoi: _horloge(),
    evenements: [for (final e in evenements) EvenementLot.depuis(e)],
  );

  Future<({int acceptes, int rejetes})> _rapprocher(
    List<ResultatDistant> resultats,
  ) async {
    final rejets = {...(await etat()).rejets};
    var acceptes = 0;
    var rejetes = 0;
    for (final resultat in resultats) {
      if (resultat.purge) {
        await _file.retirer(resultat.uuidEvenement);
        rejets.remove(resultat.uuidEvenement);
        acceptes++;
      } else if (resultat.statut == StatutEnvoi.rejete) {
        await _file.marquer(resultat.uuidEvenement, StatutEnvoi.rejete);
        rejets[resultat.uuidEvenement] = RejetEvenement(
          code: resultat.codeRejet,
          motif: resultat.motifRejet,
        );
        rejetes++;
      }
    }
    await _ecrire((await etat()).copie(rejets: rejets));
    return (acceptes: acceptes, rejetes: rejetes);
  }

  Future<void> _telechargerReferences() async {
    final brut = await _documents.lireObjet(typeDocumentsSynchro, _cleVersions);
    final versions = <String, int>{
      for (final v in (brut ?? const {}).entries)
        v.key: (v.value as num).toInt(),
    };
    final jeux = await _service.references(versions);
    if (jeux.isEmpty) return;
    for (final jeu in jeux) {
      await _documents.ecrire(
        typeDocumentsReference,
        jeu.typeDonnee,
        jsonEncode(jeu.donnees),
      );
      versions[jeu.typeDonnee] = jeu.version;
    }
    await _documents.ecrireObjet(typeDocumentsSynchro, _cleVersions, versions);
  }

  Future<void> _oublierRejet(String uuid) async {
    final courant = await etat();
    if (!courant.rejets.containsKey(uuid)) return;
    await _ecrire(courant.copie(rejets: {...courant.rejets}..remove(uuid)));
  }
}

/// Transport : le serveur, ou la simulation tant que `API_SIMULEE` est vrai.
final serviceSynchronisationProvider = Provider<ServiceSynchronisation>((ref) {
  if (Env.apiSimulee) return const ServiceSynchronisationSimule();
  return ServiceSynchronisationHttp(ref.read(dioProvider));
});

final moteurSynchronisationProvider = Provider<MoteurSynchronisation>(
  (ref) => MoteurSynchronisation(
    ref.read(magasinDocumentsProvider),
    ref.read(depotFileEnvoiProvider),
    ref.read(serviceSynchronisationProvider),
  ),
);

final etatSynchronisationProvider = FutureProvider<EtatSynchronisation>(
  (ref) => ref.read(moteurSynchronisationProvider).etat(),
);
