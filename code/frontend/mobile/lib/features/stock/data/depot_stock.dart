import '../../../core/outils/identifiants.dart';
import '../../../core/stockage/magasin_documents.dart';
import '../../auth/domain/profil_utilisateur.dart';
import '../../sync/data/depot_file_envoi.dart';
import '../../sync/data/lecteur_references.dart';
import '../../sync/data/lot_envoi.dart';
import '../domain/modeles.dart';
import 'donnees_demo.dart';
import 'service_inventaire.dart';
import 'stock_serveur.dart';

/// Levée quand une personne tente de valider sa propre opération : celui qui
/// réalise ne valide pas (séparation des fonctions, charte § 10).
class SeparationFonctionsException implements Exception {
  const SeparationFonctionsException();
}

/// Dépôt du stock sur l'appareil.
///
/// Chaque saisie est journalisée localement (base chiffrée) et ajoute un
/// événement à la file d'envoi, au format du contrat (F-14) : l'application
/// fonctionne sans réseau, le serveur reçoit les événements à la prochaine
/// synchronisation.
///
/// Deux sources :
///  * **serveur** (`references` fourni) : le stock du magasin et les sorties
///    à valider reçus à la synchronisation, augmentés des saisies pas encore
///    confirmées ; l'inventaire se fait en ligne (`inventaires`) ;
///  * **démonstration** (`references` absent) : un jeu local, modifié en
///    place par chaque saisie.
class DepotStock {
  DepotStock(
    this._documents,
    this._file, {
    DateTime Function()? horloge,
    LecteurReferences? references,
    ServiceInventaire? inventaires,
  }) : _horloge = horloge ?? DateTime.now,
       _references = references,
       _inventaires = inventaires;

  final MagasinDocuments _documents;
  final DepotFileEnvoi _file;
  final DateTime Function() _horloge;
  final LecteurReferences? _references;
  final ServiceInventaire? _inventaires;

  static const String _type = 'stock';
  static const String _cleJustifications = 'justifications_inventaire';
  static const String _cleInventaireServeur = 'inventaire_serveur';

  bool get _modeServeur => _references != null;

  /// Magasin du téléphone : le premier magasin couvert par les droits de
  /// l'opérateur (v1 : un magasin par chantier pilote).
  Future<MagasinServeur?> _magasin() async {
    final references = _references;
    if (references == null) return null;
    final magasins = await references.liste(JeuxReference.magasinsStock);
    return magasins.isEmpty ? null : MagasinServeur.fromJson(magasins.first);
  }

  Future<List<ArticleStock>> articles() async {
    final references = _references;
    if (references != null) {
      final magasin = await _magasin();
      if (magasin == null) {
        // Sans magasin (technicien) : le catalogue, pour désigner l'article
        // manquant d'un blocage.
        final catalogue = await references.liste(JeuxReference.articles);
        return [for (final a in catalogue) articleDuCatalogue(a)];
      }
      return appliquerMouvementsEnAttente(
        magasin.articles,
        await _file.lister(),
        _horloge(),
      );
    }
    final brut = await _documents.lireListe(_type, 'articles');
    if (brut != null) return brut.map(ArticleStock.fromJson).toList();
    final demo = articlesDemo(_horloge());
    await _ecrireArticles(demo);
    return demo;
  }

  /// Logements proposés comme destination d'une sortie.
  Future<List<Destination>> destinations() async {
    if (_modeServeur) return (await _magasin())?.destinations ?? const [];
    return [for (final d in destinationsDemo) Destination(id: d, libelle: d)];
  }

  /// Mouvements, du plus récent au plus ancien : ceux saisis sur l'appareil,
  /// et, contre le serveur, les sorties qu'il soumet à validation.
  Future<List<MouvementStock>> mouvements() async {
    final brut = await _documents.lireListe(_type, 'mouvements');
    final journal = brut != null
        ? brut.map(MouvementStock.fromJson).toList()
        : (_modeServeur ? <MouvementStock>[] : mouvementsDemo(_horloge()));
    if (brut == null) await _ecrireMouvements(journal);
    final references = _references;
    if (references == null) {
      return journal..sort((a, b) => b.date.compareTo(a.date));
    }
    final parUuid = {for (final m in journal) m.uuid: m};
    final aValider = await references.liste(JeuxReference.mouvementsAValider);
    if (aValider.isNotEmpty) {
      final magasin = await _magasin();
      final articles = {
        for (final a in magasin?.articles ?? const <ArticleStock>[])
          a.idArticle ?? a.code: a,
      };
      final logements = {
        for (final d in magasin?.destinations ?? const <Destination>[])
          d.id: d.libelle,
      };
      for (final m in aValider) {
        final recu = mouvementDepuisServeur(
          m,
          articles: articles,
          logements: logements,
        );
        parUuid[recu.uuid] = recu;
      }
    }
    final decisions = decisionsEnAttente(await _file.lister());
    return [
      for (final m in parUuid.values)
        switch (decisions[m.uuid]) {
          true => m.avecStatut(StatutMouvement.valide),
          false => m.avecStatut(StatutMouvement.rejete),
          null => m,
        },
    ]..sort((a, b) => b.date.compareTo(a.date));
  }

  /// Enregistre un mouvement : journalise et met en file d'envoi ; en
  /// démonstration, met aussi le stock à jour. Un stock peut devenir
  /// négatif : c'est signalé, jamais bloqué. Les photos restent sur
  /// l'appareil (le contrat n'en porte pas).
  Future<MouvementStock> enregistrer({
    required ArticleStock article,
    required TypeMouvement type,
    required SensMouvement sens,
    required num quantite,
    required ProfilUtilisateur auteur,
    String? destination,
    String? idLogement,
    String? beneficiaire,
    String? reference,
    String? motif,
    List<String> photos = const [],
  }) async {
    final maintenant = _horloge();
    final existants = await _journal();
    final uuid = genererUuid();
    final mouvement = MouvementStock(
      uuid: uuid,
      numero: _modeServeur
          ? numeroLisible(type, uuid)
          : '${_prefixe(type)}-${880 + existants.length}',
      codeArticle: article.code,
      designation: article.designation,
      unite: article.unite,
      type: type,
      sens: sens,
      quantite: quantite,
      date: maintenant,
      idAuteur: auteur.idUtilisateur,
      nomAuteur: auteur.nomComplet,
      statut: _statutInitial(type),
      destination: destination,
      reference: reference,
      motif: motif,
      idLogement: idLogement,
    );

    if (!_modeServeur) {
      await _appliquer(article.code, mouvement.quantiteSignee, maintenant);
    }
    await _ecrireMouvements([mouvement, ...existants]);
    await _file.enfiler(
      uuid: mouvement.uuid,
      type: TypesEvenementStock.mouvement,
      chargeUtile: {
        ...chargeMouvement(
          article: article,
          type: type,
          quantite: quantite,
          date: maintenant,
          idLogement: idLogement,
          beneficiaire: beneficiaire,
          motif: motif,
          referenceExterne: reference,
        ),
        if (photos.isNotEmpty) cleLocale: {'photos': photos},
        'cree_le': maintenant.toIso8601String(),
        'resume':
            '${mouvement.numero} · ${article.designation} · '
            '${formaterQuantite(quantite, article.unite)}',
      },
    );
    return mouvement;
  }

  /// Statut affiché d'une saisie avant la réponse du serveur. Contre lui,
  /// ce sont ses règles de validation qui décident (EF-STK-09) : la saisie
  /// est simplement « enregistrée ». En démonstration, sorties et pertes
  /// attendent une validation.
  StatutMouvement _statutInitial(TypeMouvement type) {
    if (type == TypeMouvement.ajustement) return StatutMouvement.valide;
    if (_modeServeur) return StatutMouvement.enregistre;
    final aValider =
        type == TypeMouvement.sortieLogement || type == TypeMouvement.perte;
    return aValider ? StatutMouvement.aValider : StatutMouvement.enregistre;
  }

  /// Approuve ou refuse un mouvement en attente. L'auteur du mouvement ne
  /// peut pas décider lui-même ; un refus est motivé. Un refus ne remet rien
  /// en stock (RG-S8) : la correction passe par un contre-mouvement.
  Future<void> decider(
    String uuid, {
    required bool accepte,
    required ProfilUtilisateur validateur,
    String? motif,
  }) async {
    final mouvement = (await mouvements())
        .where((m) => m.uuid == uuid)
        .firstOrNull;
    if (mouvement == null || mouvement.statut != StatutMouvement.aValider) {
      return;
    }
    if (mouvement.idAuteur == validateur.idUtilisateur) {
      throw const SeparationFonctionsException();
    }

    final maintenant = _horloge();
    final journal = await _journal();
    if (journal.any((m) => m.uuid == uuid)) {
      final statut = accepte ? StatutMouvement.valide : StatutMouvement.rejete;
      await _ecrireMouvements([
        for (final m in journal) m.uuid == uuid ? m.avecStatut(statut) : m,
      ]);
    }
    await _file.enfiler(
      uuid: genererUuid(),
      type: TypesEvenementStock.decision,
      chargeUtile: {
        ...chargeDecisionMouvement(uuid, accepte: accepte, motif: motif),
        'cree_le': maintenant.toIso8601String(),
        'resume': '${mouvement.numero} · ${mouvement.designation}',
      },
    );
  }

  // --- Inventaire tournant ------------------------------------------------

  /// Contre le serveur, la lecture ne bloque jamais les écrans hors ligne :
  /// la dernière copie reçue est gardée et resservie si le serveur ne répond
  /// pas. Seules les écritures (compter, soumettre, valider) exigent le
  /// réseau.
  Future<Inventaire> inventaire() async {
    final service = _inventaires;
    if (service != null) {
      final magasin = await _magasin();
      if (magasin == null) return inventaireAbsent('');
      Map<String, dynamic>? detail;
      try {
        detail = await service.courant(magasin.idMagasin);
        await _documents.ecrireObjet(_type, _cleInventaireServeur, {
          'detail': detail,
        });
      } on EchecInventaire {
        final copie = await _documents.lireObjet(_type, _cleInventaireServeur);
        detail = copie?['detail'] as Map<String, dynamic>?;
      }
      if (detail == null) return inventaireAbsent(magasin.nom);
      return inventaireDepuisServeur(
        detail,
        justifications: await _justifications(),
      );
    }
    final brut = await _documents.lireObjet(_type, 'inventaire');
    if (brut != null) return Inventaire.fromJson(brut);
    final demo = inventaireDemo(await articles());
    await _documents.ecrireObjet(_type, 'inventaire', demo.toJson());
    return demo;
  }

  /// Ouvre un inventaire dans le magasin (serveur seulement) : le stock
  /// théorique de chaque ligne est figé à cet instant.
  Future<void> ouvrirInventaire() async {
    final service = _inventaires;
    final magasin = await _magasin();
    if (service == null || magasin == null) return;
    await service.ouvrir(magasin.idMagasin);
  }

  /// Enregistre le comptage d'une ligne d'inventaire. Un écart exige une
  /// justification (contrôlé par l'écran).
  Future<Inventaire> compter(
    String codeArticle,
    num quantite, {
    required ProfilUtilisateur compteur,
    String? justification,
  }) async {
    final inventaire = await this.inventaire();
    final service = _inventaires;
    if (service != null) {
      final ligne = inventaire.lignes
          .where((l) => l.codeArticle == codeArticle)
          .firstOrNull;
      final idLigne = ligne?.idLigne;
      if (idLigne == null) return inventaire;
      await service.compter(inventaire.id, idLigne, quantite);
      await _noterJustification(idLigne, justification);
      return this.inventaire();
    }
    final suivant = inventaire.copie(
      idCompteur: compteur.idUtilisateur,
      lignes: [
        for (final ligne in inventaire.lignes)
          ligne.codeArticle == codeArticle
              ? ligne.comptee(quantite, justification)
              : ligne,
      ],
    );
    await _documents.ecrireObjet(_type, 'inventaire', suivant.toJson());
    return suivant;
  }

  /// Soumet l'inventaire compté à la validation du gestionnaire.
  Future<Inventaire> soumettreInventaire() async {
    final inventaire = await this.inventaire();
    final service = _inventaires;
    if (service != null) {
      await service.soumettre(inventaire.id);
      return this.inventaire();
    }
    final suivant = inventaire.copie(statut: StatutInventaire.aValider);
    await _documents.ecrireObjet(_type, 'inventaire', suivant.toJson());
    return suivant;
  }

  /// Valide l'inventaire : c'est le seul chemin par lequel le stock est
  /// ajusté (charte § 10). Contre le serveur, chaque ligne comptée est
  /// acceptée et le serveur inscrit l'ajustement de son écart (RG-S9) ; en
  /// démonstration, chaque écart devient un mouvement d'ajustement local.
  Future<void> validerInventaire(ProfilUtilisateur validateur) async {
    final inventaire = await this.inventaire();
    if (inventaire.statut != StatutInventaire.aValider) return;
    final service = _inventaires;
    if (service != null) {
      try {
        for (final ligne in inventaire.lignes) {
          final idLigne = ligne.idLigne;
          if (idLigne == null || ligne.validee || !ligne.estComptee) continue;
          await service.valider(
            inventaire.id,
            idLigne,
            accepte: true,
            motif: ligne.justification,
          );
        }
      } on EchecInventaire catch (e) {
        if (e.cause == CauseEchecInventaire.separation) {
          throw const SeparationFonctionsException();
        }
        rethrow;
      }
      return;
    }
    if (inventaire.idCompteur == validateur.idUtilisateur) {
      throw const SeparationFonctionsException();
    }
    final stock = await articles();
    for (final ligne in inventaire.ecarts) {
      final article = stock.firstWhere((a) => a.code == ligne.codeArticle);
      await _ajusterLocalement(article, ligne, validateur, inventaire.id);
    }
    await _documents.ecrireObjet(
      _type,
      'inventaire',
      inventaire.copie(statut: StatutInventaire.valide).toJson(),
    );
  }

  /// Démonstration : l'ajustement est inscrit au journal et au stock, sans
  /// événement — le serveur inscrit lui-même ses ajustements (RG-S9).
  Future<void> _ajusterLocalement(
    ArticleStock article,
    LigneInventaire ligne,
    ProfilUtilisateur validateur,
    String reference,
  ) async {
    final maintenant = _horloge();
    final existants = await _journal();
    final mouvement = MouvementStock(
      uuid: genererUuid(),
      numero: '${_prefixe(TypeMouvement.ajustement)}-${880 + existants.length}',
      codeArticle: article.code,
      designation: article.designation,
      unite: article.unite,
      type: TypeMouvement.ajustement,
      sens: ligne.ecart < 0 ? SensMouvement.sortie : SensMouvement.entree,
      quantite: ligne.ecart.abs(),
      date: maintenant,
      idAuteur: validateur.idUtilisateur,
      nomAuteur: validateur.nomComplet,
      statut: StatutMouvement.valide,
      reference: reference,
      motif: ligne.justification,
    );
    await _appliquer(article.code, mouvement.quantiteSignee, maintenant);
    await _ecrireMouvements([mouvement, ...existants]);
  }

  Future<Map<String, String>> _justifications() async {
    final brut = await _documents.lireObjet(_type, _cleJustifications);
    return {
      for (final e in (brut ?? const <String, dynamic>{}).entries)
        if (e.value is String) e.key: e.value as String,
    };
  }

  Future<void> _noterJustification(String idLigne, String? texte) async {
    final actuelles = await _justifications();
    if (texte == null || texte.isEmpty) {
      actuelles.remove(idLigne);
    } else {
      actuelles[idLigne] = texte;
    }
    await _documents.ecrireObjet(_type, _cleJustifications, actuelles);
  }

  // --- Stockage local -----------------------------------------------------

  /// Journal des saisies de l'appareil, sans les sorties reçues du serveur.
  Future<List<MouvementStock>> _journal() async {
    final brut = await _documents.lireListe(_type, 'mouvements');
    if (brut != null) return brut.map(MouvementStock.fromJson).toList();
    return _modeServeur ? <MouvementStock>[] : mouvementsDemo(_horloge());
  }

  Future<void> _appliquer(String code, num variation, DateTime date) async {
    final stock = await articles();
    await _ecrireArticles([
      for (final a in stock)
        a.code == code ? a.avecQuantite(a.quantite + variation, date) : a,
    ]);
  }

  Future<void> _ecrireArticles(List<ArticleStock> liste) => _documents
      .ecrireListe(_type, 'articles', [for (final a in liste) a.toJson()]);

  Future<void> _ecrireMouvements(List<MouvementStock> liste) => _documents
      .ecrireListe(_type, 'mouvements', [for (final m in liste) m.toJson()]);

  String _prefixe(TypeMouvement type) => switch (type) {
    TypeMouvement.reception => 'RC',
    TypeMouvement.sortieLogement => 'SR',
    TypeMouvement.retour => 'RT',
    TypeMouvement.perte => 'PR',
    TypeMouvement.ajustement => 'AJ',
  };
}
