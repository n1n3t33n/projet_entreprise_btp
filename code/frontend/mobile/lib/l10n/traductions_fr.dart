// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'traductions.dart';

// ignore_for_file: type=lint

/// The translations for French (`fr`).
class TraductionsFr extends Traductions {
  TraductionsFr([String locale = 'fr']) : super(locale);

  @override
  String get ongletStock => 'Stock';

  @override
  String get ongletFiches => 'Fiches';

  @override
  String get ongletAValider => 'À valider';

  @override
  String get ongletHistorique => 'Historique';

  @override
  String get ongletSynchro => 'Synchro';

  @override
  String get ongletProfil => 'Profil';

  @override
  String get roleMagasinier => 'Magasinier';

  @override
  String get roleTechnicien => 'Technicien';

  @override
  String get roleChefChantier => 'Chef de chantier';

  @override
  String get roleGestionnaireStock => 'Gestionnaire de stock';

  @override
  String get roleResponsableTechnique => 'Responsable technique';

  @override
  String get annuler => 'Annuler';

  @override
  String get changer => 'Changer';

  @override
  String get seConnecter => 'Se connecter';

  @override
  String get synchroniser => 'Synchroniser';

  @override
  String get diminuer => 'Diminuer';

  @override
  String get augmenter => 'Augmenter';

  @override
  String get champObligatoire => 'Ce champ est obligatoire.';

  @override
  String get modeHorsLigneSecurise => 'MODE HORS-LIGNE SÉCURISÉ';

  @override
  String get pinTitre => 'CODE PIN CHANTIER';

  @override
  String get pinAide => 'Saisissez votre code à 6 chiffres';

  @override
  String get pinIncorrect => 'Code incorrect. Réessayez.';

  @override
  String get pinIncomplet => 'Le code compte 6 chiffres.';

  @override
  String get pinRaz => 'Vider';

  @override
  String get pinEffacer => 'Effacer le dernier chiffre';

  @override
  String pinSaisi(int remplis, int total) {
    return '$remplis chiffres saisis sur $total';
  }

  @override
  String get deverrouillageActif => 'Déverrouillage hors-ligne actif';

  @override
  String get donneesSurAppareil => 'Données sécurisées sur l\'appareil';

  @override
  String donneesSynchroniseesLe(String date) {
    return 'Dernière connexion en ligne : $date';
  }

  @override
  String get piedHorsLigne => 'ChantierSync · Mode hors-ligne';

  @override
  String appareil(String id) {
    return 'Appareil $id';
  }

  @override
  String get retirerCompteTitre => 'Retirer ce compte de l\'appareil ?';

  @override
  String get retirerCompteTexte =>
      'Les données enregistrées sur cet appareil seront effacées. Une connexion en ligne sera nécessaire pour revenir.';

  @override
  String get retirerCompteAction => 'Retirer le compte';

  @override
  String retirerCompteAlerte(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other:
          'Attention : $n saisies n\'ont pas encore été envoyées et seront perdues.',
      one: 'Attention : 1 saisie n\'a pas encore été envoyée et sera perdue.',
    );
    return '$_temp0';
  }

  @override
  String get connexionAccroche =>
      'Le chantier dans la poche, même sans réseau.';

  @override
  String get identifiant => 'Identifiant';

  @override
  String get motDePasse => 'Mot de passe';

  @override
  String get afficherMotDePasse => 'Afficher le mot de passe';

  @override
  String get masquerMotDePasse => 'Masquer le mot de passe';

  @override
  String get connexionAide =>
      'Connexion en ligne requise une seule fois, puis accès par code PIN.';

  @override
  String get comptesDemoTitre => 'Comptes de démonstration';

  @override
  String get comptesDemoAide =>
      'Affichés uniquement parce que les données sont simulées. Touchez un profil pour remplir le formulaire.';

  @override
  String get erreurIdentifiants => 'Identifiant ou mot de passe incorrect.';

  @override
  String get erreurCompteInactif =>
      'Ce compte est désactivé. Contactez votre administrateur.';

  @override
  String erreurVerrouille(int secondes) {
    String _temp0 = intl.Intl.pluralLogic(
      secondes,
      locale: localeName,
      other: 'Compte verrouillé. Réessayez dans $secondes secondes.',
      one: 'Compte verrouillé. Réessayez dans 1 seconde.',
      zero: 'Compte temporairement verrouillé après plusieurs échecs.',
    );
    return '$_temp0';
  }

  @override
  String get erreurSansAccesTerrain =>
      'Ce compte n\'a pas d\'accès terrain sur l\'application mobile.';

  @override
  String get infoSessionRevoquee => 'Le compte a été retiré de cet appareil.';

  @override
  String get infoSessionExpiree =>
      'Plus de 14 jours sans connexion en ligne : reconnectez-vous pour continuer.';

  @override
  String get erreurDonneesInaccessibles =>
      'Impossible d\'ouvrir les données de l\'appareil.';

  @override
  String get erreurConnexionImpossible =>
      'Connexion impossible. Vérifiez le réseau puis réessayez.';

  @override
  String get definirCodeTitre => 'Définir mon code';

  @override
  String get definirCodeSousTitre => 'Pour ouvrir l\'application sans réseau';

  @override
  String get choisirCode => 'Choisissez un code';

  @override
  String get choisirCodeAide => '6 chiffres que vous serez seul à connaître.';

  @override
  String get confirmerCode => 'Confirmez le code';

  @override
  String get confirmerCodeAide => 'Saisissez à nouveau le même code.';

  @override
  String get codesDifferents =>
      'Les deux codes ne correspondent pas. Recommencez.';

  @override
  String get synchroAJour => 'Données à jour';

  @override
  String synchroEnAttente(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n éléments en attente d\'envoi',
      one: '1 élément en attente d\'envoi',
    );
    return '$_temp0';
  }

  @override
  String get synchroTitre => 'Synchronisation';

  @override
  String get synchroExplication =>
      'Vos saisies sont enregistrées sur l\'appareil et partent dès que la connexion revient.';

  @override
  String get fileAttenteTitre => 'File d\'attente';

  @override
  String get fileVideTitre => 'Rien à envoyer';

  @override
  String get fileVideTexte =>
      'Les saisies faites sans réseau apparaîtront ici en attendant leur envoi.';

  @override
  String get etatEnAttenteEnvoi => 'En attente';

  @override
  String get etatEnvoye => 'Envoyé';

  @override
  String get signatureTitre => 'Signature par code PIN';

  @override
  String get signatureAide => 'Votre code confirme la décision.';

  @override
  String get moduleEnPreparation => 'Cet espace est en cours d\'installation.';

  @override
  String get profilLangue => 'Langue';

  @override
  String get profilTheme => 'Apparence';

  @override
  String get themeSysteme => 'Automatique';

  @override
  String get themeClair => 'Clair';

  @override
  String get themeSombre => 'Sombre';

  @override
  String get profilSynchroAide => 'File d\'attente et état des envois';

  @override
  String get profilVerrouiller => 'Verrouiller';

  @override
  String get profilVerrouillerAide => 'Revenir à l\'écran du code PIN';

  @override
  String get profilRetirerAide => 'Efface les données de cet appareil';

  @override
  String profilAPropos(String appareil) {
    return 'Italia Construction S.A.R.L · Schiavone Group\nAppareil $appareil · version 1.0';
  }

  @override
  String get niveauVide => 'Vide';

  @override
  String get niveauCritique => 'Critique';

  @override
  String get niveauMini => 'Mini';

  @override
  String get niveauPlein => 'Plein';

  @override
  String get stockNegatif => 'Stock négatif';

  @override
  String get stockNegatifExplication =>
      'Le stock est négatif : anomalie à corriger par un inventaire.';

  @override
  String get jaugeCapacite => 'Capacité';

  @override
  String get typeReception => 'Réception';

  @override
  String get typeSortie => 'Sortie';

  @override
  String get typeRetour => 'Retour';

  @override
  String get typePerte => 'Perte ou casse';

  @override
  String get typeAjustement => 'Ajustement d\'inventaire';

  @override
  String get statutEnregistre => 'Enregistré';

  @override
  String get statutAValider => 'À valider';

  @override
  String get statutValide => 'Validé';

  @override
  String get statutRejete => 'Refusé';

  @override
  String get aLInstant => 'à l\'instant';

  @override
  String ilYAMinutes(int n) {
    return 'il y a $n min';
  }

  @override
  String ilYAHeures(int n) {
    return 'il y a $n h';
  }

  @override
  String get aujourdhui => 'Aujourd\'hui';

  @override
  String get hier => 'Hier';

  @override
  String get choisirArticleTitre => 'Choisir un article';

  @override
  String get rechercherArticle => 'Rechercher un article, un code…';

  @override
  String get aucunResultat => 'Aucun article trouvé';

  @override
  String get aucunResultatAide => 'Modifiez la recherche ou le filtre.';

  @override
  String stockActuel(String quantite) {
    return 'stock actuel : $quantite';
  }

  @override
  String get sortieTitre => 'Sortie rapide';

  @override
  String get sortieAide => 'Remettre du matériel à une équipe';

  @override
  String get receptionTitre => 'Réception';

  @override
  String get receptionAide => 'Enregistrer un bon de livraison';

  @override
  String get retourTitre => 'Retour, casse ou perte';

  @override
  String get retourAide => 'Déclarer un surplus ou un matériel abîmé';

  @override
  String get retourCourt => 'Retour / perte';

  @override
  String get saisieSousTitre => 'Enregistré sur l\'appareil';

  @override
  String get saisieArticle => 'Article';

  @override
  String get saisieQuantite => 'Quantité';

  @override
  String get saisieMention => 'Envoi automatique au retour du réseau.';

  @override
  String get saisieIncomplete =>
      'Complétez les champs obligatoires pour valider.';

  @override
  String toutLeStock(String quantite) {
    return 'Tout le stock ($quantite)';
  }

  @override
  String get stockProjete => 'Stock après saisie';

  @override
  String get sortieDestination => 'Destination';

  @override
  String get sortieLogement => 'Logement ou zone de pose';

  @override
  String get sortieCorpsEtat => 'Corps d\'état';

  @override
  String get sortieBeneficiaire => 'Équipe bénéficiaire';

  @override
  String get facultatif => 'Facultatif';

  @override
  String get receptionTracabilite => 'Bon de livraison et fournisseur';

  @override
  String get receptionBon => 'N° de bon de livraison ou de conteneur';

  @override
  String get receptionBonExemple => 'Ex. BL-2026-0589';

  @override
  String get receptionFournisseur => 'Fournisseur';

  @override
  String get receptionEtat => 'État de la livraison';

  @override
  String get receptionConforme => 'Conforme';

  @override
  String get receptionReserves => 'Réserves';

  @override
  String get observations => 'Observations';

  @override
  String get receptionObservationsExemple =>
      'Ex. deux sacs éventrés au déchargement';

  @override
  String get retourNature => 'Nature de la déclaration';

  @override
  String get natureRetour => 'Retour au magasin';

  @override
  String get natureRetourDetail => 'Surplus réintégré au stock';

  @override
  String get natureCasse => 'Casse ou avarie';

  @override
  String get natureCasseDetail => 'Matériel abîmé, inutilisable';

  @override
  String get naturePerte => 'Perte';

  @override
  String get naturePerteDetail => 'Matériel manquant, introuvable';

  @override
  String get retourMotif => 'Motif';

  @override
  String get retourMotifAide => 'Choisir un motif';

  @override
  String get retourObservationsExemple => 'Ex. palette restée sous la pluie';

  @override
  String get motifSurplus => 'Surplus de chantier';

  @override
  String get motifErreurMetre => 'Erreur de métré';

  @override
  String get motifHumidite => 'Sac éventré ou humidité';

  @override
  String get motifChoc => 'Choc ou chute';

  @override
  String get motifIntrouvable => 'Introuvable au comptage';

  @override
  String get motifAutre => 'Autre';

  @override
  String validerSortie(String quantite) {
    return 'Valider la sortie ($quantite)';
  }

  @override
  String enregistrerReception(String quantite) {
    return 'Enregistrer la réception ($quantite)';
  }

  @override
  String validerDeclaration(String quantite) {
    return 'Valider la déclaration ($quantite)';
  }

  @override
  String get mouvementEnregistre => 'Mouvement enregistré sur l\'appareil.';

  @override
  String get controleOk =>
      'Stock suffisant : la saisie laisse l\'article au-dessus de son seuil.';

  @override
  String avertissementSeuil(String reste, String seuil) {
    return 'Stock restant $reste, sous le seuil mini de $seuil.';
  }

  @override
  String get avertissementNegatif =>
      'Cette saisie rend le stock négatif. Elle sera signalée comme anomalie.';

  @override
  String get registreTitre => 'Registre du stock';

  @override
  String get registreSousTitre => 'Quantités connues de l\'appareil';

  @override
  String get references => 'références';

  @override
  String get nouveauMouvement => 'Nouveau mouvement';

  @override
  String get filtreTous => 'Tous';

  @override
  String get filtreSousSeuil => 'Sous seuil';

  @override
  String get filtreSorties => 'Sorties';

  @override
  String get filtreEntrees => 'Entrées';

  @override
  String seuilMini(String seuil) {
    return 'Seuil mini : $seuil';
  }

  @override
  String seuilMiniEcart(String seuil, String ecart) {
    return 'Seuil mini : $seuil ($ecart)';
  }

  @override
  String stockConforme(String seuil) {
    return 'Stock conforme (mini : $seuil)';
  }

  @override
  String get ficheArticleTitre => 'Fiche article';

  @override
  String disponibles(String unite) {
    return '$unite en stock';
  }

  @override
  String get mouvementsRecents => 'Mouvements récents';

  @override
  String get journalComplet => 'Journal complet';

  @override
  String get aucunMouvement => 'Aucun mouvement';

  @override
  String get aucunMouvementAide =>
      'Les sorties, réceptions et retours apparaîtront ici.';

  @override
  String get codeBarres => 'Code-barres';

  @override
  String get journalTitre => 'Journal des mouvements';

  @override
  String get journalSousTitre => 'Entrées et sorties du magasin';

  @override
  String get journalRecherche => 'Rechercher un bon, un article, une personne…';

  @override
  String get mouvementsDuJour => 'mouvements du jour';

  @override
  String get entreesDuJour => 'entrées du jour';

  @override
  String get journalNonModifiable => 'Journal horodaté et non modifiable';

  @override
  String get validationTitre => 'Validations';

  @override
  String get validationSousTitre => 'Sorties de stock et alertes';

  @override
  String get ongletDemandes => 'Demandes';

  @override
  String get ongletAlertes => 'Alertes de seuil';

  @override
  String get aucuneDemande => 'Aucune sortie à valider';

  @override
  String get aucuneDemandeAide =>
      'Les sorties saisies par les magasiniers apparaîtront ici.';

  @override
  String get aucuneAlerte => 'Aucune alerte';

  @override
  String get aucuneAlerteAide =>
      'Tous les articles sont au-dessus de leur seuil.';

  @override
  String get materiau => 'Matériau';

  @override
  String get demandeur => 'Saisi par';

  @override
  String get affectation => 'Destination';

  @override
  String get rejeter => 'Refuser';

  @override
  String get approuver => 'Approuver';

  @override
  String signatureSortie(String numero, String quantite) {
    return 'Approuver la sortie $numero ($quantite).';
  }

  @override
  String get sortieApprouvee => 'Sortie approuvée.';

  @override
  String get sortieRefusee => 'Sortie refusée : la quantité revient en stock.';

  @override
  String get separationFonctions =>
      'Vous avez saisi cette opération : une autre personne doit la valider.';

  @override
  String get stockRestant => 'Stock restant :';

  @override
  String get inventaireTitre => 'Inventaire tournant';

  @override
  String get inventaireEnCours => 'En cours';

  @override
  String inventaireProgression(int faits, int total) {
    String _temp0 = intl.Intl.pluralLogic(
      faits,
      locale: localeName,
      other: '$faits articles comptés',
      one: '1 article compté',
    );
    return '$_temp0 sur $total';
  }

  @override
  String get articleEnControle => 'Article à compter';

  @override
  String get stockTheorique => 'Stock attendu';

  @override
  String get quantiteComptee => 'Quantité comptée';

  @override
  String ecartDetecte(String ecart) {
    return 'Écart constaté : $ecart. Justification obligatoire.';
  }

  @override
  String get ecartChutes => 'Chutes de coupe';

  @override
  String get ecartRebut => 'Matériel au rebut';

  @override
  String get ecartNonDeclare => 'Mouvement non déclaré';

  @override
  String get ecartRecompter => 'Comptage à refaire';

  @override
  String get justificationObligatoire =>
      'Choisissez une justification pour l\'écart.';

  @override
  String validerArticle(String quantite) {
    return 'Valider $quantite et passer au suivant';
  }

  @override
  String get soumettreInventaire => 'Soumettre l\'inventaire à validation';

  @override
  String get inventaireSoumis => 'Inventaire transmis pour validation.';

  @override
  String get validerInventaire => 'Valider l\'inventaire';

  @override
  String get inventaireValide => 'Inventaire validé : le stock a été ajusté.';

  @override
  String get inventaireRegle =>
      'Le stock n\'est ajusté qu\'après cette validation.';

  @override
  String signatureInventaire(String id, int n) {
    return 'Valider l\'inventaire $id et ajuster le stock ($n écarts).';
  }

  @override
  String get inventaireEnAttenteValidation =>
      'Comptage terminé. L\'inventaire attend la validation du gestionnaire de stock ou du responsable technique.';

  @override
  String get inventaireArticles => 'Articles de la zone';

  @override
  String get inventaireAValider => 'Inventaire à valider';

  @override
  String inventaireEcarts(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n écarts à examiner',
      one: '1 écart à examiner',
      zero: 'Aucun écart',
    );
    return '$_temp0';
  }

  @override
  String get aCompter => 'À compter';

  @override
  String get conforme => 'Conforme';

  @override
  String get alertesPriorites => 'Alertes et priorités';

  @override
  String voirToutesAlertes(int n) {
    return 'Voir les $n alertes';
  }

  @override
  String get stockMagasin => 'Stock du magasin';

  @override
  String get sousSeuil => 'sous seuil';

  @override
  String get consulterStock => 'Consulter le stock';

  @override
  String get consulterRegistre => 'Consulter le registre';

  @override
  String get raccourcis => 'Raccourcis';

  @override
  String get reprendreComptage => 'Reprendre le comptage';

  @override
  String get suivreInventaire => 'Suivre le comptage';

  @override
  String get mouvements24h => 'mouv. sur 24 h';

  @override
  String get decisionsStock => 'Décisions de stock';

  @override
  String get sortiesAValider => 'Sorties à valider';

  @override
  String nombreDemandes(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n demandes',
      one: '1 demande',
      zero: 'À jour',
    );
    return '$_temp0';
  }

  @override
  String examinerSorties(int n) {
    return 'Examiner les $n sorties';
  }

  @override
  String get etapeAFaire => 'À faire';

  @override
  String get etapeEnCours => 'En cours';

  @override
  String get etapeADeclaree => 'À valider';

  @override
  String get etapeValidee => 'Validée';

  @override
  String get etapeBloquee => 'Bloquée';

  @override
  String get etapesFaites => 'terminées';

  @override
  String get filtreToutes => 'Toutes';

  @override
  String get evDemarrage => 'Démarrage';

  @override
  String get evPointage => 'Pointage';

  @override
  String get evPause => 'Pause';

  @override
  String get evReprise => 'Reprise';

  @override
  String get evBlocage => 'Blocage';

  @override
  String get evLeveeBlocage => 'Blocage levé';

  @override
  String get evFin => 'Fin déclarée';

  @override
  String get evValidation => 'Validation';

  @override
  String get evRejet => 'Reprise demandée';

  @override
  String get evReaffectation => 'Réaffectation';

  @override
  String get blocageRupture => 'Rupture de matériau';

  @override
  String get blocageIntemperies => 'Intempéries';

  @override
  String get blocageNonConformite => 'Non-conformité du support';

  @override
  String get blocageAcces => 'Accès au chantier bloqué';

  @override
  String get graviteArret => 'Arrêt total';

  @override
  String get graviteRalenti => 'Ralenti';

  @override
  String get graviteAlerte => 'Simple alerte';

  @override
  String get retardDeuxHeures => '2 heures';

  @override
  String get retardDemiJournee => 'Demi-journée';

  @override
  String get retardUnJour => 'Un jour ou plus';

  @override
  String get ficheRouteTitre => 'Fiche de route';

  @override
  String get progressionJour => 'Progression du jour';

  @override
  String etapesTerminees(int faits, int total) {
    return '$faits étapes terminées sur $total';
  }

  @override
  String get aucuneEtape => 'Aucune étape';

  @override
  String get aucuneEtapeAide => 'Aucune étape ne correspond pour le moment.';

  @override
  String etapeTitre(String id) {
    return 'Étape $id';
  }

  @override
  String get actionImpossible =>
      'Action impossible dans l\'état actuel de l\'étape.';

  @override
  String get demarrerEtape => 'Démarrer l\'étape';

  @override
  String validerPointage(String valeur) {
    return 'Enregistrer le pointage ($valeur)';
  }

  @override
  String get pointageEnregistre => 'Pointage enregistré sur l\'appareil.';

  @override
  String get terminerEtape => 'Déclarer l\'étape terminée';

  @override
  String get etapeDeclaree =>
      'Étape déclarée terminée : elle attend sa validation.';

  @override
  String get terminerMention => 'Une autre personne devra valider l\'étape.';

  @override
  String get terminerConditions =>
      'Pour terminer : métré atteint et tous les contrôles cochés.';

  @override
  String get leverBlocage => 'Lever le blocage';

  @override
  String get journalEtapeTitre => 'Journal d\'étape';

  @override
  String get journalEtapeSousTitre => 'Activité horodatée';

  @override
  String get localisation => 'Localisation';

  @override
  String get pointageActif => 'POINTAGE EN COURS';

  @override
  String get pointageArrete => 'POINTAGE EN PAUSE';

  @override
  String get mettreEnPause => 'Mettre en pause';

  @override
  String get reprendre => 'Reprendre';

  @override
  String get avancementMetre => 'Avancement du métré';

  @override
  String cible(String valeur) {
    return 'Cible : $valeur';
  }

  @override
  String surCible(String valeur) {
    return 'sur $valeur';
  }

  @override
  String get solde => 'Solde total';

  @override
  String get gammeSecurite => 'Gamme opératoire et sécurité';

  @override
  String get declarerBlocage => 'Déclarer un blocage';

  @override
  String get reaffecterEtape => 'Réaffecter à une autre équipe';

  @override
  String get blocageTitre => 'Déclarer un blocage';

  @override
  String get blocageMention =>
      'L\'alerte part vers le bureau dès que la connexion revient.';

  @override
  String get transmettreBlocage => 'Transmettre l\'alerte de blocage';

  @override
  String get blocageTransmis => 'Blocage enregistré : l\'étape est arrêtée.';

  @override
  String get blocageNature => 'Nature du blocage';

  @override
  String get blocageArticle => 'Désigner l\'article manquant';

  @override
  String get blocageGravite => 'Gravité';

  @override
  String get blocageRetard => 'Retard estimé';

  @override
  String get blocageObservationsExemple =>
      'Ex. livraison de ciment retardée de 3 h';

  @override
  String get controlesTitre => 'Contrôles et réception';

  @override
  String get controlesSousTitre => 'Étapes déclarées terminées';

  @override
  String signatureEtape(String id, String libelle) {
    return 'Valider l\'étape $id : $libelle.';
  }

  @override
  String get etapeValideeMessage => 'Étape validée.';

  @override
  String get etapeRefuseeMessage =>
      'Reprise demandée : l\'étape repasse en cours.';

  @override
  String get aucunControle => 'Aucune étape à valider';

  @override
  String get aucunControleAide =>
      'Les étapes déclarées terminées apparaîtront ici.';

  @override
  String declarePar(String nom) {
    return 'Déclarée terminée par $nom';
  }

  @override
  String get validerEtape => 'Valider';

  @override
  String get reaffectationTitre => 'Réaffectation';

  @override
  String get reaffectationMention =>
      'La nouvelle équipe verra l\'étape sur sa fiche de route.';

  @override
  String get confirmerReaffectation => 'Confirmer la réaffectation';

  @override
  String reaffectationFaite(String equipe) {
    return 'Étape confiée à $equipe.';
  }

  @override
  String get reaffectationMotif => 'Motif';

  @override
  String get motifRetardPlanning => 'Retard de planning';

  @override
  String get motifAbsence => 'Absence d\'ouvriers';

  @override
  String get motifCompetence => 'Compétence requise';

  @override
  String get motifSurcroit => 'Surcroît d\'activité';

  @override
  String get reaffectationEquipe => 'Nouvelle équipe';

  @override
  String equipeDetail(String chef, int n) {
    return 'Chef : $chef · $n ouvriers';
  }

  @override
  String get chargeActuelle => 'Charge';

  @override
  String get reaffectationConsigne => 'Consigne de transmission';

  @override
  String get reaffectationConsigneExemple =>
      'Ex. coffrage prêt, attendre la livraison du béton';

  @override
  String get dureePointee => 'temps pointé';

  @override
  String get evenementsTraces => 'événements tracés';

  @override
  String get aucunEvenement => 'Aucune activité';

  @override
  String get aucunEvenementAide =>
      'Les démarrages, pointages et validations apparaîtront ici.';

  @override
  String pourcentRealise(int n) {
    return '$n % réalisé';
  }

  @override
  String get ouvrirFicheRoute => 'Ouvrir la fiche de route';

  @override
  String get maFicheDuJour => 'Ma fiche de route du jour';

  @override
  String get pointageRapide => 'Pointage rapide';

  @override
  String get etapeEnCoursRapide => 'Mon étape en cours';

  @override
  String get prochainesEtapes => 'Prochaines étapes';

  @override
  String get aValiderPriorite => 'À valider en priorité';

  @override
  String nombreActions(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n actions',
      one: '1 action',
      zero: 'À jour',
    );
    return '$_temp0';
  }

  @override
  String get sortiesAValiderDetail => 'Bons de matériel du magasin';

  @override
  String get etapesAControler => 'Étapes à contrôler';

  @override
  String get etapesAControlerDetail => 'Travaux déclarés terminés';

  @override
  String nombreEtapes(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n étapes',
      one: '1 étape',
      zero: 'Aucune étape',
    );
    return '$_temp0';
  }

  @override
  String get blocagesPrioritaires => 'Blocages en cours';

  @override
  String get aucunBlocage => 'Aucune étape bloquée.';

  @override
  String get supervisionTravaux => 'Supervision des travaux et conformité';

  @override
  String get visasTechniques => 'Visas techniques';

  @override
  String get examinerEtapes => 'Examiner les étapes';

  @override
  String get syntheseChantier => 'Synthèse par corps d\'état';

  @override
  String etapesValideesSur(int faits, int total) {
    return '$faits étapes validées sur $total';
  }

  @override
  String get outilsPosteFixe => 'Outils complets sur poste fixe';

  @override
  String get outilsPosteFixeAide =>
      'Plannings, équipes et exports se pilotent depuis le poste de pilotage web.';

  @override
  String synchroTerminee(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n éléments envoyés.',
      one: '1 élément envoyé.',
      zero: 'Rien à envoyer.',
    );
    return '$_temp0';
  }

  @override
  String get derniereSynchro => 'Dernière synchronisation';

  @override
  String get jamais => 'Jamais';

  @override
  String get synchroniserMaintenant => 'Synchroniser maintenant';

  @override
  String get rejetsTitre => 'Refusées par le serveur';

  @override
  String get rejetsExplication =>
      'Ces saisies n\'ont pas été enregistrées. Corrigez la situation puis renvoyez-les, ou abandonnez-les.';

  @override
  String get renvoyer => 'Renvoyer';

  @override
  String get abandonner => 'Abandonner';

  @override
  String get abandonnerTitre => 'Abandonner cette saisie ?';

  @override
  String get abandonnerTexte =>
      'Elle sera retirée de cet appareil et ne sera jamais envoyée.';

  @override
  String get etatRefuse => 'Refusée';

  @override
  String get motifAbsent => 'Le serveur n\'a pas précisé de motif.';

  @override
  String get echecReseau =>
      'Pas de réseau : les saisies restent sur l\'appareil et partiront plus tard.';

  @override
  String get echecSession =>
      'Votre session a expiré : reconnectez-vous avec votre mot de passe pour envoyer les saisies.';

  @override
  String get echecLimite =>
      'Trop d\'envois rapprochés : nouvel essai dans une minute.';

  @override
  String get echecServeur =>
      'Le serveur n\'a pas pu recevoir l\'envoi. Nouvel essai plus tard.';

  @override
  String synchroRefusees(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n saisies refusées : voir les motifs.',
      one: '1 saisie refusée : voir le motif.',
    );
    return '$_temp0';
  }

  @override
  String bandeauRefusees(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n saisies refusées',
      one: '1 saisie refusée',
    );
    return '$_temp0';
  }

  @override
  String get scanTitre => 'Lire un code-barres';

  @override
  String get scanAide => 'Présentez le code dans le cadre';

  @override
  String get scanIndisponible =>
      'Caméra indisponible. Autorisez la caméra dans les réglages du téléphone.';

  @override
  String codeInconnu(String code) {
    return 'Aucun article ne porte le code $code.';
  }

  @override
  String get photoJustificative => 'Photo justificative';

  @override
  String get prendrePhoto => 'Prendre une photo';

  @override
  String get photoIndisponible => 'Photo non prise.';

  @override
  String get exporterJournal => 'Exporter le journal affiché';

  @override
  String get exportIndisponible => 'Export impossible sur cet appareil.';

  @override
  String get voirDetail => 'Voir le détail';

  @override
  String get parcoursEtapes => 'Parcours des étapes';

  @override
  String get parcoursEtapesAide =>
      'Une étape avance de gauche à droite ; une étape bloquée sort du parcours jusqu\'à la levée du blocage.';

  @override
  String get parcoursAFaireEnCours => 'À faire ou en cours';

  @override
  String get parcoursAControler => 'À contrôler';

  @override
  String get parcoursValidees => 'Validées';

  @override
  String get parcoursBloquees => 'Bloquées, hors du parcours';

  @override
  String get reessayer => 'Réessayer';

  @override
  String get erreurDonneesAide =>
      'Les données de l\'appareil n\'ont pas pu être lues. Réessayez ; si le problème continue, prévenez l\'administrateur.';

  @override
  String get chargementDonnees => 'Lecture des données de l\'appareil';

  @override
  String get chargementLong =>
      'C’est plus long que d’habitude : la lecture continue…';

  @override
  String visiteProgression(int n, int total) {
    return 'Étape $n sur $total';
  }

  @override
  String get visiteCommencer => 'Commencer';

  @override
  String get visitePasser => 'Passer la visite';

  @override
  String get visiteQuitter => 'Quitter la visite';

  @override
  String get visitePrecedent => 'Précédent';

  @override
  String get visiteSuivant => 'Suivant';

  @override
  String get visiteVoirMissions => 'Voir mes missions';

  @override
  String get aideTitre => 'Aide et prise en main';

  @override
  String get aideProfil => 'Revoir la visite et vos premières missions';

  @override
  String get aideRevoirVisite => 'Revoir la visite guidée';

  @override
  String get aideMissions => 'Vos premières missions';

  @override
  String aideMissionsFaites(int faites, int total) {
    return '$faites sur $total';
  }

  @override
  String get aideMissionsAide =>
      'Cochez chaque mission une fois réalisée. Aucune ne modifie les données.';

  @override
  String get aideMissionsTerminees =>
      'Tout est fait : vous connaissez l’essentiel.';

  @override
  String get aideYAller => 'Y aller';

  @override
  String aideYAllerMission(String mission) {
    return 'Y aller : $mission';
  }

  @override
  String get visiteBienvenueTitre => 'Bienvenue sur ChantierSync';

  @override
  String get visiteBienvenueMagasinier =>
      'En une minute, voyons où lire le stock et enregistrer une sortie ou une réception.';

  @override
  String get visiteBienvenueGestionnaire =>
      'En une minute, voyons où surveiller le magasin et examiner les sorties à valider.';

  @override
  String get visiteBienvenueTechnicien =>
      'En une minute, voyons où trouver votre travail du jour et signaler un problème.';

  @override
  String get visiteBienvenueChef =>
      'En une minute, voyons ce qui attend votre décision et où suivre les étapes.';

  @override
  String get visiteBienvenueResponsable =>
      'En une minute, voyons où contrôler les étapes et lire l’avancement.';

  @override
  String get visiteOngletsTitre => 'Vos onglets';

  @override
  String get visiteOngletsTexte =>
      'Touchez un onglet pour changer d’écran. Vous n’y trouvez que ce qui concerne votre rôle.';

  @override
  String get visiteSynchroTitre => 'Avec ou sans réseau';

  @override
  String get visiteSynchroTexte =>
      'Travaillez normalement, même sans connexion. Ce bandeau dit si des saisies attendent encore d’être envoyées.';

  @override
  String get visiteMagasinTitre => 'L’état du magasin';

  @override
  String get visiteMagasinTexte =>
      'Touchez un chiffre pour ouvrir la liste des articles, ou seulement ceux qui passent sous leur seuil.';

  @override
  String get visiteGestesStockTitre => 'Sortir, recevoir, compter';

  @override
  String get visiteGestesStockTexte =>
      'Un raccourci par geste. Relisez avant de valider : un mouvement enregistré ne s’efface pas.';

  @override
  String get visiteSortiesTitre => 'Les sorties à valider';

  @override
  String get visiteSortiesTexte =>
      'Les sorties qui demandent un accord attendent ici. Ouvrez-les pour les approuver ou les refuser.';

  @override
  String get visiteHistoriqueTitre => 'Tout ce qui a bougé';

  @override
  String get visiteHistoriqueTexte =>
      'Cet onglet garde chaque entrée et chaque sortie, avec son auteur et son heure.';

  @override
  String get visiteFicheTitre => 'Votre travail du jour';

  @override
  String get visiteFicheTexte =>
      'Les étapes qui vous sont confiées, et où vous en êtes. Le bouton ouvre la fiche de route complète.';

  @override
  String get visiteSignalerTitre => 'Avancer ou signaler';

  @override
  String get visiteSignalerTexte =>
      'À gauche, votre étape en cours. À droite, déclarez un blocage : matériel manquant, panne, intempéries…';

  @override
  String get visiteActiviteTitre => 'Ce qui a été fait';

  @override
  String get visiteActiviteTexte =>
      'Cet onglet garde les changements de chaque étape, avec leur heure.';

  @override
  String get visiteDecisionsTitre => 'Ce qui attend votre décision';

  @override
  String get visiteDecisionsTexte =>
      'Les sorties de matériel à valider et les étapes à contrôler. Touchez une ligne pour ouvrir la liste.';

  @override
  String get visiteParcoursTitre => 'Le parcours des étapes';

  @override
  String get visiteParcoursTexte =>
      'De la réalisation à la validation. Touchez un état pour voir les étapes concernées.';

  @override
  String get visiteStockChefTitre => 'Le stock en un geste';

  @override
  String get visiteStockChefTexte =>
      'Cet onglet montre ce qu’il reste au magasin. Regardez-le avant de lancer une étape.';

  @override
  String get visiteControlesTitre => 'Les étapes à contrôler';

  @override
  String get visiteControlesTexte =>
      'Les travaux déclarés terminés attendent ici votre contrôle.';

  @override
  String get visiteSyntheseTitre => 'L’avancement par métier';

  @override
  String get visiteSyntheseTexte =>
      'Pour chaque corps d’état, la part des étapes déjà validées.';

  @override
  String get visiteLangueTitre => 'Langue et apparence';

  @override
  String get visiteLangueTexte =>
      'Choisissez le français, l’anglais ou l’italien, et un affichage clair ou sombre.';

  @override
  String get visiteAideTitre => 'L’aide reste ici';

  @override
  String get visiteAideTexte =>
      'Cette ligne rouvre la visite quand vous voulez et garde la liste de vos premières missions.';

  @override
  String get missionSeuilTitre => 'Repérer les articles sous leur seuil';

  @override
  String get missionSeuilAide =>
      'Dans l’onglet Stock, touchez le chiffre « sous seuil ».';

  @override
  String get missionArticleTitre => 'Lire la fiche d’un article';

  @override
  String get missionArticleAide =>
      'Dans l’onglet Stock, ouvrez la liste des articles et touchez-en un.';

  @override
  String get missionMouvementTitre => 'Retrouver un mouvement';

  @override
  String get missionMouvementAide =>
      'Dans l’historique, cherchez un bon, un article ou une personne.';

  @override
  String get missionEnvoiTitre => 'Vérifier que tout est envoyé';

  @override
  String get missionEnvoiAide =>
      'L’onglet Synchro liste ce qui attend encore le réseau.';

  @override
  String get missionSortieTitre => 'Lire une sortie à valider';

  @override
  String get missionSortieAide =>
      'Dans l’onglet À valider, ouvrez les sorties et lisez-en une avant de décider.';

  @override
  String get missionFicheTitre => 'Parcourir la fiche de route';

  @override
  String get missionFicheAide =>
      'Dans l’onglet Fiches, voyez toutes les étapes et leur état.';

  @override
  String get missionEtapeTitre => 'Lire le détail d’une étape';

  @override
  String get missionEtapeAide =>
      'Touchez une étape pour voir le travail à faire et les contrôles prévus.';

  @override
  String get missionJournalTitre => 'Relire le journal d’étape';

  @override
  String get missionJournalOngletAide => 'Il s’ouvre avec l’onglet Historique.';

  @override
  String get missionJournalAccueilAide =>
      'Dans l’onglet À valider, descendez jusqu’à la synthèse et ouvrez le journal.';

  @override
  String get missionControleTitre => 'Examiner une étape à contrôler';

  @override
  String get missionControleAide =>
      'Dans l’onglet À valider, ouvrez les étapes à contrôler et lisez-en une.';

  @override
  String get missionBlocageTitre => 'Repérer les étapes bloquées';

  @override
  String get missionBlocageAide =>
      'Dans l’onglet À valider, descendez jusqu’aux blocages en cours.';

  @override
  String get motifRefusTitre => 'Motif du refus';

  @override
  String get motifRefusIndication =>
      'Obligatoire : il est transmis à l\'auteur de la saisie.';

  @override
  String get confirmerRefus => 'Confirmer le refus';

  @override
  String get blocageAttenteClient => 'Attente de décision client';

  @override
  String get inventaireAucun => 'Aucun inventaire en cours dans ce magasin.';

  @override
  String get ouvrirInventaire => 'Ouvrir un inventaire';

  @override
  String get inventaireHorsLigne =>
      'L\'inventaire se fait en ligne : vérifiez la connexion puis réessayez.';
}
