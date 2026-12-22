import '../../sync/data/depot_file_envoi.dart';
import '../domain/modeles.dart';

// Passerelle entre le stock du téléphone et le contrat du serveur
// (`stock/api/synchronisation.py`, `LigneStockDto`, `MouvementStockDto`) :
// traduction des jeux de référence reçus, charges utiles des deux types
// d'événement rejoués par lot, et effet des saisies pas encore confirmées.
// Fonctions pures, sans état.

/// Types d'événement du stock connus du serveur (F-14).
abstract final class TypesEvenementStock {
  static const String mouvement = 'MOUVEMENT_STOCK';
  static const String decision = 'DECISION_MOUVEMENT';
}

num _nombre(Object? valeur) => switch (valeur) {
  final num n => n,
  final String s => num.tryParse(s) ?? 0,
  _ => 0,
};

/// Magasin reçu du serveur (jeu `magasins_stock`).
class MagasinServeur {
  const MagasinServeur({
    required this.idMagasin,
    required this.nom,
    required this.articles,
    required this.destinations,
  });

  factory MagasinServeur.fromJson(Map<String, dynamic> j) {
    final idMagasin = j['id_magasin'] as String;
    return MagasinServeur(
      idMagasin: idMagasin,
      nom: j['nom'] as String? ?? '',
      articles: [
        for (final ligne in (j['lignes'] as List<dynamic>? ?? const []))
          articleDepuisLigne(ligne as Map<String, dynamic>, idMagasin),
      ],
      destinations: [
        for (final l in (j['logements'] as List<dynamic>? ?? const []))
          Destination(
            id: (l as Map<String, dynamic>)['id_logement'] as String,
            libelle: l['numero'] as String? ?? '',
          ),
      ],
    );
  }

  final String idMagasin;
  final String nom;
  final List<ArticleStock> articles;
  final List<Destination> destinations;
}

/// Ligne de stock d'un magasin (`LigneStockDto`). Le MPD ne connaît ni
/// capacité ni emplacement : la jauge s'échelonne alors sur les seuils.
ArticleStock articleDepuisLigne(Map<String, dynamic> j, String idMagasin) {
  final article = j['article'] as Map<String, dynamic>;
  final seuil = j['seuil'] as Map<String, dynamic>? ?? const {};
  final stock = j['stock'] as Map<String, dynamic>? ?? const {};
  final unite = article['unite_base'] as Map<String, dynamic>? ?? const {};
  return ArticleStock(
    idArticle: article['id_article'] as String,
    idMagasin: idMagasin,
    code: article['code'] as String,
    designation: article['designation'] as String? ?? '',
    famille: j['libelle_famille'] as String? ?? '',
    unite: unite['libelle'] as String? ?? '',
    quantite: _nombre(stock['quantite']),
    seuilMinimal: _nombre(seuil['seuil_minimal']),
    seuilCritique: _nombre(seuil['seuil_critique']),
    capacite: 0,
    emplacement: '',
    codeBarre: article['code_barre'] as String? ?? '',
    majLe:
        DateTime.tryParse(stock['date_calcul'] as String? ?? '') ??
        DateTime.fromMillisecondsSinceEpoch(0),
  );
}

/// Article du catalogue (`ArticleDto`), sans stock : sert à désigner
/// l'article manquant d'un blocage quand l'opérateur ne voit aucun magasin.
ArticleStock articleDuCatalogue(Map<String, dynamic> j) => ArticleStock(
  idArticle: j['id_article'] as String,
  code: j['code'] as String,
  designation: j['designation'] as String? ?? '',
  famille: '',
  unite: j['unite_mesure_code_unite'] as String? ?? '',
  quantite: 0,
  seuilMinimal: 0,
  seuilCritique: 0,
  capacite: 0,
  emplacement: '',
  codeBarre: j['code_barre'] as String? ?? '',
  majLe: DateTime.fromMillisecondsSinceEpoch(0),
);

/// Sortie en attente de décision (`MouvementStockDto`).
MouvementStock mouvementDepuisServeur(
  Map<String, dynamic> j, {
  required Map<String, ArticleStock> articles,
  required Map<String, String> logements,
}) {
  final uuid = j['uuid'] as String;
  final type = TypeMouvement.parCode(
    j['type_mouvement_code_type_mouvement'] as String? ?? '',
  );
  final article = articles[j['article_id_article']];
  final statut = j['statut_validation'] as String? ?? '';
  return MouvementStock(
    uuid: uuid,
    numero: numeroLisible(type, uuid),
    codeArticle: article?.code ?? '',
    designation: article?.designation ?? '',
    unite: article?.unite ?? j['code_unite'] as String? ?? '',
    type: type,
    sens: _nombre(j['sens']) < 0 ? SensMouvement.sortie : SensMouvement.entree,
    quantite: _nombre(j['quantite_saisie']),
    date:
        DateTime.tryParse(j['date_operation'] as String? ?? '')?.toLocal() ??
        DateTime.fromMillisecondsSinceEpoch(0),
    idAuteur: j['utilisateur_id_utilisateur'] as String? ?? '',
    nomAuteur: j['nom_auteur'] as String? ?? '',
    // EN_ALERTE : sortie à valider dont la relance a été envoyée (Q-F).
    statut: statut == 'EN_ALERTE'
        ? StatutMouvement.aValider
        : StatutMouvement.parCode(statut),
    destination: logements[j['logement_id_logement']],
    reference: j['reference_externe'] as String?,
    motif: j['motif'] as String?,
    idLogement: j['logement_id_logement'] as String?,
  );
}

/// Repère court d'un mouvement (« SR-1A2B ») : le serveur n'attribue pas de
/// numéro de bon, et l'UUID n'est pas lisible.
String numeroLisible(TypeMouvement type, String uuid) {
  final prefixe = switch (type) {
    TypeMouvement.reception => 'RC',
    TypeMouvement.sortieLogement => 'SR',
    TypeMouvement.retour => 'RT',
    TypeMouvement.perte => 'PR',
    TypeMouvement.ajustement => 'AJ',
  };
  final court = uuid.replaceAll('-', '');
  final fin = court.length < 4 ? court.length : 4;
  return '$prefixe-${court.substring(0, fin).toUpperCase()}';
}

/// Corps de `POST /mouvements` (`MouvementEntreeSerializer`). L'unité est
/// celle de l'article : le serveur la prend par défaut.
Map<String, dynamic> chargeMouvement({
  required ArticleStock article,
  required TypeMouvement type,
  required num quantite,
  required DateTime date,
  String? idLogement,
  String? beneficiaire,
  String? motif,
  String? referenceExterne,
}) => {
  'magasin_id_magasin': article.idMagasin ?? '',
  'article_id_article': article.idArticle ?? article.code,
  'type_mouvement_code_type_mouvement': type.code,
  'quantite_saisie': quantite,
  'date_operation': date.toUtc().toIso8601String(),
  'logement_id_logement': ?idLogement,
  'beneficiaire': ?_texte(beneficiaire),
  'motif': ?_texte(motif),
  'reference_externe': ?_texte(referenceExterne),
};

/// `uuid_mouvement` et corps de `POST /mouvements/{uuid}/validation` :
/// `ACCEPTE` ou `REFUSE`, motif obligatoire pour un refus (ET-2).
Map<String, dynamic> chargeDecisionMouvement(
  String uuidMouvement, {
  required bool accepte,
  String? motif,
}) => {
  'uuid_mouvement': uuidMouvement,
  'decision': accepte ? 'ACCEPTE' : 'REFUSE',
  'motif': ?_texte(motif),
};

String? _texte(String? valeur) {
  final propre = valeur?.trim() ?? '';
  return propre.isEmpty ? null : propre;
}

/// Stock reçu du serveur, augmenté des mouvements saisis et pas encore
/// confirmés : l'écran montre tout de suite la quantité attendue. Un
/// mouvement refusé n'est pas compté (le serveur ne l'a pas inscrit).
List<ArticleStock> appliquerMouvementsEnAttente(
  List<ArticleStock> articles,
  List<EvenementEnFile> file,
  DateTime maintenant,
) {
  final variations = <String, num>{};
  for (final e in file) {
    if (!e.enAttente || e.type != TypesEvenementStock.mouvement) continue;
    final charge = e.chargeUtile;
    final type = TypeMouvement.parCode(
      charge['type_mouvement_code_type_mouvement'] as String? ?? '',
    );
    final cle =
        '${charge['magasin_id_magasin']}/${charge['article_id_article']}';
    variations[cle] =
        (variations[cle] ?? 0) + type.sens * _nombre(charge['quantite_saisie']);
  }
  if (variations.isEmpty) return articles;
  return [
    for (final a in articles)
      switch (variations['${a.idMagasin}/${a.idArticle}']) {
        final num v => a.avecQuantite(a.quantite + v, maintenant),
        null => a,
      },
  ];
}

/// Décisions saisies sur l'appareil et pas encore confirmées, par mouvement
/// (`true` : acceptée) : la sortie quitte la liste à valider sans attendre.
Map<String, bool> decisionsEnAttente(List<EvenementEnFile> file) => {
  for (final e in file)
    if (e.enAttente && e.type == TypesEvenementStock.decision)
      e.chargeUtile['uuid_mouvement'] as String:
          e.chargeUtile['decision'] == 'ACCEPTE',
};

/// Inventaire reçu du serveur (`InventaireDetailDto`). Le MPD ne garde pas
/// de justification sur la ligne : celles affichées sont saisies sur cet
/// appareil et transmises comme motif à la validation de l'écart.
Inventaire inventaireDepuisServeur(
  Map<String, dynamic> j, {
  Map<String, String> justifications = const {},
}) => Inventaire(
  id: j['id_inventaire'] as String,
  zone: j['libelle_magasin'] as String? ?? '',
  statut: switch (j['statut']) {
    'A_VALIDER' => StatutInventaire.aValider,
    'VALIDE' => StatutInventaire.valide,
    _ => StatutInventaire.enCours,
  },
  lignes: [
    for (final brut in (j['lignes'] as List<dynamic>? ?? const []))
      if (brut case final Map<String, dynamic> l)
        LigneInventaire(
          idLigne: l['id_ligne'] as String,
          codeArticle: l['code_article'] as String? ?? '',
          designation: l['designation'] as String? ?? '',
          unite: l['code_unite'] as String? ?? '',
          emplacement: '',
          theorique: _nombre(l['quantite_theorique']),
          compte: l['quantite_comptee'] == null
              ? null
              : _nombre(l['quantite_comptee']),
          justification: justifications[l['id_ligne']],
          validee: l['statut'] == 'VALIDEE',
        ),
  ],
);

/// Aucun inventaire ouvert dans le magasin.
Inventaire inventaireAbsent(String zone) => Inventaire(
  id: '',
  zone: zone,
  lignes: const [],
  statut: StatutInventaire.enCours,
);
