import '../domain/modeles.dart';

// Fiche de route de démonstration du chantier de Grand-Bassam : toutes les
// situations y figurent (étape en cours, bloquée, à valider, validée).

const String lotDemo = 'Îlot B — Gros œuvre';

const List<Equipe> equipesDemo = [
  Equipe(
    nom: 'Équipe Coffrage',
    idChef: 'u-tech-3',
    nomChef: "Idriss N'Guessan",
    effectif: 6,
    charge: 0.4,
  ),
  Equipe(
    nom: 'Équipe Ferraillage',
    idChef: 'u-tech-2',
    nomChef: 'Bakary Diallo',
    effectif: 5,
    charge: 0.55,
  ),
  Equipe(
    nom: 'Équipe Polyvalente Nord',
    idChef: 'u-tech-4',
    nomChef: 'Sékou Diabaté',
    effectif: 4,
    charge: 0.8,
  ),
];

List<EtapeTravaux> etapesDemo(DateTime maintenant) {
  EtapeTravaux e(
    String id,
    String libelle,
    String detail,
    String corps,
    String zone,
    StatutEtape statut,
    String idResp,
    String nomResp,
    String equipe,
    num cible,
    num fait,
    String unite, {
    List<String> controles = const ['Équipements de protection vérifiés'],
    List<bool>? faits,
    String? horaire,
    int secondes = 0,
    DateTime? debut,
    String? idDeclarant,
    String? nomDeclarant,
    Blocage? blocage,
  }) => EtapeTravaux(
    id: id,
    libelle: libelle,
    detail: detail,
    corpsEtat: corps,
    zone: zone,
    statut: statut,
    equipe: equipe,
    idResponsable: idResp,
    nomResponsable: nomResp,
    metreCible: cible,
    metreFait: fait,
    uniteMetre: unite,
    controles: controles,
    controlesFaits: faits ?? List.filled(controles.length, fait >= cible),
    controleRequis: true,
    secondesPointees: secondes,
    horaire: horaire,
    debutPointage: debut,
    idAuteurDeclaration: idDeclarant,
    nomAuteurDeclaration: nomDeclarant,
    blocage: blocage,
  );

  const adama = ('u-technicien', 'Kouassi Adama', 'Équipe Maçonnerie');
  const diallo = ('u-tech-2', 'Bakary Diallo', 'Équipe Ferraillage');
  const go = 'Gros œuvre';
  const so = 'Second œuvre';

  return [
    e(
      '103',
      'Coulage des semelles filantes B1',
      'Béton B25 pompé, 18 m³.',
      go,
      'Îlot B · Zone B1',
      StatutEtape.validee,
      adama.$1,
      adama.$2,
      adama.$3,
      18,
      18,
      'm³',
      horaire: '07:30 – 10:00',
      secondes: 9000,
      idDeclarant: adama.$1,
      nomDeclarant: adama.$2,
    ),
    e(
      '104',
      'Pose du ferraillage des poteaux P1 à P8',
      "Armatures HA, contrôle de l'enrobage avant fermeture des banches.",
      go,
      'Îlot B · Bâtiment B, rez-de-chaussée',
      StatutEtape.enCours,
      adama.$1,
      adama.$2,
      adama.$3,
      8,
      6,
      'poteaux',
      controles: const [
        'Équipements de protection vérifiés',
        "Cales d'enrobage de 30 mm en place",
      ],
      faits: const [true, false],
      horaire: '10:15 – 13:00',
      secondes: 5040,
      debut: maintenant.subtract(const Duration(minutes: 12)),
    ),
    e(
      '105',
      'Coulage de la dalle du logement B2',
      'Dalle pleine de 16 cm.',
      go,
      'Îlot B · Logement B2',
      StatutEtape.bloquee,
      adama.$1,
      adama.$2,
      adama.$3,
      42,
      0,
      'm²',
      horaire: '13:00 – 16:00',
      blocage: Blocage(
        codeMotif: CodesMotif.manqueMateriel,
        libelleMotif: 'Manque de matériel',
        gravite: GraviteBlocage.arretTotal,
        retard: RetardEstime.demiJournee,
        date: maintenant.subtract(const Duration(hours: 1)),
        observations: 'Livraison de ciment retardée.',
        codeArticle: 'CIM-045',
        designationArticle: 'Ciment CPJ 45 — sac 50 kg',
      ),
    ),
    e(
      '106',
      'Décoffrage des voiles du niveau R+1',
      'Étaiement de sécurité contrôlé.',
      go,
      'Îlot B · Niveau R+1',
      StatutEtape.aFaire,
      adama.$1,
      adama.$2,
      adama.$3,
      6,
      0,
      'voiles',
      horaire: '14:30 – 16:30',
    ),
    e(
      '107',
      'Ferraillage des longrines L1 à L4',
      'Aciers HA Ø12 et Ø14.',
      go,
      'Îlot A · Fondations',
      StatutEtape.termineeDeclaree,
      diallo.$1,
      diallo.$2,
      diallo.$3,
      12,
      12,
      'ml',
      controles: const [
        'Équipements de protection vérifiés',
        'Ligatures doublées aux jonctions',
        'Fond de coffrage propre',
      ],
      secondes: 11400,
      idDeclarant: diallo.$1,
      nomDeclarant: diallo.$2,
    ),
    e(
      '108',
      'Maçonnerie des murs du logement A01',
      'Parpaings creux de 15.',
      go,
      'Îlot A · Logement A01',
      StatutEtape.termineeDeclaree,
      adama.$1,
      adama.$2,
      adama.$3,
      64,
      64,
      'm²',
      controles: const [
        'Équipements de protection vérifiés',
        'Aplomb et alignement contrôlés',
      ],
      secondes: 21600,
      idDeclarant: adama.$1,
      nomDeclarant: adama.$2,
    ),
    e(
      '109',
      'Pose des cloisons du logement A02',
      'Plaques sur ossature métallique.',
      so,
      'Îlot A · Logement A02',
      StatutEtape.aFaire,
      diallo.$1,
      diallo.$2,
      diallo.$3,
      38,
      0,
      'm²',
    ),
    e(
      '110',
      'Enduit de façade du logement A01',
      'Deux couches.',
      so,
      'Îlot A · Logement A01',
      StatutEtape.validee,
      diallo.$1,
      diallo.$2,
      diallo.$3,
      90,
      90,
      'm²',
      secondes: 18000,
      idDeclarant: diallo.$1,
      nomDeclarant: diallo.$2,
    ),
    e(
      '111',
      'Réseaux électriques du logement A01',
      'Gaines et boîtiers encastrés.',
      so,
      'Îlot A · Logement A01',
      StatutEtape.enCours,
      diallo.$1,
      diallo.$2,
      diallo.$3,
      10,
      3,
      'pièces',
      faits: const [true],
      secondes: 3600,
    ),
  ];
}

List<EvenementEtape> evenementsDemo(DateTime maintenant) {
  var n = 0;
  EvenementEtape ev(
    String id,
    String libelle,
    TypeEvenement type,
    int minutes,
    String auteur, [
    String? detail,
  ]) => EvenementEtape(
    uuid: 'demo-ev-${n++}',
    idEtape: id,
    libelleEtape: libelle,
    type: type,
    date: maintenant.subtract(Duration(minutes: minutes)),
    nomAuteur: auteur,
    detail: detail,
  );

  const p104 = 'Pose du ferraillage des poteaux P1 à P8';
  const p103 = 'Coulage des semelles filantes B1';
  const p105 = 'Coulage de la dalle du logement B2';
  return [
    ev(
      '105',
      p105,
      TypeEvenement.blocage,
      60,
      'Kouassi Adama',
      'Ciment CPJ 45 — sac 50 kg',
    ),
    ev(
      '104',
      p104,
      TypeEvenement.pointage,
      70,
      'Kouassi Adama',
      '6 / 8 poteaux',
    ),
    ev('104', p104, TypeEvenement.reprise, 95, 'Kouassi Adama'),
    ev('104', p104, TypeEvenement.pause, 150, 'Kouassi Adama'),
    ev('104', p104, TypeEvenement.demarrage, 240, 'Kouassi Adama'),
    ev('103', p103, TypeEvenement.validation, 250, 'Mamadou Traoré'),
    ev('103', p103, TypeEvenement.fin, 270, 'Kouassi Adama', '18 / 18 m³'),
    ev('103', p103, TypeEvenement.demarrage, 420, 'Kouassi Adama'),
  ];
}

/// Motifs de blocage de démonstration : ceux du référentiel de démonstration
/// du serveur (`referentiels/demo.py`).
const List<MotifBlocage> motifsBlocageDemo = [
  MotifBlocage(
    code: CodesMotif.manqueMateriel,
    libelle: 'Manque de matériel',
    requiertArticle: true,
  ),
  MotifBlocage(
    code: CodesMotif.attenteClient,
    libelle: 'Attente de décision client',
  ),
  MotifBlocage(code: CodesMotif.intemperies, libelle: 'Intempéries'),
  MotifBlocage(
    code: CodesMotif.defautTechnique,
    libelle: 'Défaut technique à reprendre',
  ),
  MotifBlocage(
    code: CodesMotif.accesImpossible,
    libelle: 'Accès au logement impossible',
  ),
];
