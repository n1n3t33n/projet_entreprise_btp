// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'traductions.dart';

// ignore_for_file: type=lint

/// The translations for Italian (`it`).
class TraductionsIt extends Traductions {
  TraductionsIt([String locale = 'it']) : super(locale);

  @override
  String get ongletStock => 'Magazzino';

  @override
  String get ongletFiches => 'Schede';

  @override
  String get ongletAValider => 'Da validare';

  @override
  String get ongletHistorique => 'Storico';

  @override
  String get ongletSynchro => 'Sincro';

  @override
  String get ongletProfil => 'Profilo';

  @override
  String get roleMagasinier => 'Magazziniere';

  @override
  String get roleTechnicien => 'Tecnico';

  @override
  String get roleChefChantier => 'Capocantiere';

  @override
  String get roleGestionnaireStock => 'Responsabile di magazzino';

  @override
  String get roleResponsableTechnique => 'Responsabile tecnico';

  @override
  String get annuler => 'Annulla';

  @override
  String get changer => 'Cambia';

  @override
  String get seConnecter => 'Accedi';

  @override
  String get synchroniser => 'Sincronizza';

  @override
  String get diminuer => 'Diminuisci';

  @override
  String get augmenter => 'Aumenta';

  @override
  String get champObligatoire => 'Questo campo è obbligatorio.';

  @override
  String get modeHorsLigneSecurise => 'MODALITÀ OFFLINE SICURA';

  @override
  String get pinTitre => 'CODICE PIN CANTIERE';

  @override
  String get pinAide => 'Inserisci il tuo codice di 6 cifre';

  @override
  String get pinIncorrect => 'Codice errato. Riprova.';

  @override
  String get pinIncomplet => 'Il codice ha 6 cifre.';

  @override
  String get pinRaz => 'Svuota';

  @override
  String get pinEffacer => 'Cancella l\'ultima cifra';

  @override
  String pinSaisi(int remplis, int total) {
    return '$remplis cifre inserite su $total';
  }

  @override
  String get deverrouillageActif => 'Sblocco offline attivo';

  @override
  String get donneesSurAppareil => 'Dati protetti sul dispositivo';

  @override
  String donneesSynchroniseesLe(String date) {
    return 'Ultimo accesso online: $date';
  }

  @override
  String get piedHorsLigne => 'ChantierSync · Modalità offline';

  @override
  String appareil(String id) {
    return 'Dispositivo $id';
  }

  @override
  String get retirerCompteTitre => 'Rimuovere questo account dal dispositivo?';

  @override
  String get retirerCompteTexte =>
      'I dati salvati su questo dispositivo saranno cancellati. Per tornare servirà un accesso online.';

  @override
  String get retirerCompteAction => 'Rimuovi l\'account';

  @override
  String retirerCompteAlerte(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other:
          'Attenzione: $n inserimenti non sono ancora stati inviati e andranno persi.',
      one:
          'Attenzione: 1 inserimento non è ancora stato inviato e andrà perso.',
    );
    return '$_temp0';
  }

  @override
  String get connexionAccroche => 'Il cantiere in tasca, anche senza rete.';

  @override
  String get identifiant => 'Nome utente';

  @override
  String get motDePasse => 'Password';

  @override
  String get afficherMotDePasse => 'Mostra la password';

  @override
  String get masquerMotDePasse => 'Nascondi la password';

  @override
  String get connexionAide =>
      'L\'accesso online serve una sola volta, poi si entra con il codice PIN.';

  @override
  String get comptesDemoTitre => 'Account dimostrativi';

  @override
  String get comptesDemoAide =>
      'Visibili solo perché i dati sono simulati. Tocca un profilo per compilare il modulo.';

  @override
  String get erreurIdentifiants => 'Nome utente o password errati.';

  @override
  String get erreurCompteInactif =>
      'Questo account è disattivato. Contatta l\'amministratore.';

  @override
  String erreurVerrouille(int secondes) {
    String _temp0 = intl.Intl.pluralLogic(
      secondes,
      locale: localeName,
      other: 'Account bloccato. Riprova tra $secondes secondi.',
      one: 'Account bloccato. Riprova tra 1 secondo.',
      zero: 'Account temporaneamente bloccato dopo vari tentativi falliti.',
    );
    return '$_temp0';
  }

  @override
  String get erreurSansAccesTerrain =>
      'Questo account non ha accesso di cantiere sull\'app mobile.';

  @override
  String get infoSessionRevoquee =>
      'L\'account è stato rimosso da questo dispositivo.';

  @override
  String get infoSessionExpiree =>
      'Più di 14 giorni senza accesso online: accedi di nuovo per continuare.';

  @override
  String get erreurDonneesInaccessibles =>
      'Impossibile aprire i dati del dispositivo.';

  @override
  String get erreurConnexionImpossible =>
      'Connessione impossibile. Controlla la rete e riprova.';

  @override
  String get definirCodeTitre => 'Imposta il mio codice';

  @override
  String get definirCodeSousTitre => 'Per aprire l\'app senza rete';

  @override
  String get choisirCode => 'Scegli un codice';

  @override
  String get choisirCodeAide => '6 cifre che conoscerai solo tu.';

  @override
  String get confirmerCode => 'Conferma il codice';

  @override
  String get confirmerCodeAide => 'Inserisci di nuovo lo stesso codice.';

  @override
  String get codesDifferents => 'I due codici non coincidono. Ricomincia.';

  @override
  String get synchroAJour => 'Dati aggiornati';

  @override
  String synchroEnAttente(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n elementi in attesa di invio',
      one: '1 elemento in attesa di invio',
    );
    return '$_temp0';
  }

  @override
  String get synchroTitre => 'Sincronizzazione';

  @override
  String get synchroExplication =>
      'I tuoi inserimenti sono salvati sul dispositivo e partono appena torna la connessione.';

  @override
  String get fileAttenteTitre => 'Coda di invio';

  @override
  String get fileVideTitre => 'Niente da inviare';

  @override
  String get fileVideTexte =>
      'Gli inserimenti fatti senza rete compariranno qui in attesa dell\'invio.';

  @override
  String get etatEnAttenteEnvoi => 'In attesa';

  @override
  String get etatEnvoye => 'Inviato';

  @override
  String get signatureTitre => 'Firma con il codice PIN';

  @override
  String get signatureAide => 'Il tuo codice conferma la decisione.';

  @override
  String get moduleEnPreparation => 'Quest\'area è in fase di allestimento.';

  @override
  String get profilLangue => 'Lingua';

  @override
  String get profilTheme => 'Aspetto';

  @override
  String get themeSysteme => 'Automatico';

  @override
  String get themeClair => 'Chiaro';

  @override
  String get themeSombre => 'Scuro';

  @override
  String get profilSynchroAide => 'Coda e stato degli invii';

  @override
  String get profilVerrouiller => 'Blocca';

  @override
  String get profilVerrouillerAide => 'Torna alla schermata del codice PIN';

  @override
  String get profilRetirerAide => 'Cancella i dati di questo dispositivo';

  @override
  String profilAPropos(String appareil) {
    return 'Italia Construction S.A.R.L · Schiavone Group\nDispositivo $appareil · versione 1.0';
  }

  @override
  String get niveauVide => 'Vuoto';

  @override
  String get niveauCritique => 'Critico';

  @override
  String get niveauMini => 'Minimo';

  @override
  String get niveauPlein => 'Pieno';

  @override
  String get stockNegatif => 'Giacenza negativa';

  @override
  String get stockNegatifExplication =>
      'La giacenza è negativa: anomalia da correggere con un inventario.';

  @override
  String get jaugeCapacite => 'Capacità';

  @override
  String get typeReception => 'Ricevimento';

  @override
  String get typeSortie => 'Uscita';

  @override
  String get typeRetour => 'Reso';

  @override
  String get typePerte => 'Perdita o rottura';

  @override
  String get typeAjustement => 'Rettifica d\'inventario';

  @override
  String get statutEnregistre => 'Registrato';

  @override
  String get statutAValider => 'Da validare';

  @override
  String get statutValide => 'Validato';

  @override
  String get statutRejete => 'Rifiutato';

  @override
  String get aLInstant => 'adesso';

  @override
  String ilYAMinutes(int n) {
    return '$n min fa';
  }

  @override
  String ilYAHeures(int n) {
    return '$n h fa';
  }

  @override
  String get aujourdhui => 'Oggi';

  @override
  String get hier => 'Ieri';

  @override
  String get choisirArticleTitre => 'Scegli un articolo';

  @override
  String get rechercherArticle => 'Cerca un articolo, un codice…';

  @override
  String get aucunResultat => 'Nessun articolo trovato';

  @override
  String get aucunResultatAide => 'Modifica la ricerca o il filtro.';

  @override
  String stockActuel(String quantite) {
    return 'giacenza attuale: $quantite';
  }

  @override
  String get sortieTitre => 'Uscita rapida';

  @override
  String get sortieAide => 'Consegnare materiale a una squadra';

  @override
  String get receptionTitre => 'Ricevimento';

  @override
  String get receptionAide => 'Registrare una bolla di consegna';

  @override
  String get retourTitre => 'Reso, rottura o perdita';

  @override
  String get retourAide => 'Dichiarare un\'eccedenza o materiale danneggiato';

  @override
  String get retourCourt => 'Reso / perdita';

  @override
  String get saisieSousTitre => 'Salvato sul dispositivo';

  @override
  String get saisieArticle => 'Articolo';

  @override
  String get saisieQuantite => 'Quantità';

  @override
  String get saisieMention => 'Invio automatico al ritorno della rete.';

  @override
  String get saisieIncomplete => 'Completa i campi obbligatori per confermare.';

  @override
  String toutLeStock(String quantite) {
    return 'Tutta la giacenza ($quantite)';
  }

  @override
  String get stockProjete => 'Giacenza dopo l\'inserimento';

  @override
  String get sortieDestination => 'Destinazione';

  @override
  String get sortieLogement => 'Alloggio o zona di posa';

  @override
  String get sortieCorpsEtat => 'Categoria di lavoro';

  @override
  String get sortieBeneficiaire => 'Squadra destinataria';

  @override
  String get facultatif => 'Facoltativo';

  @override
  String get receptionTracabilite => 'Bolla e fornitore';

  @override
  String get receptionBon => 'N. di bolla o di container';

  @override
  String get receptionBonExemple => 'Es. BL-2026-0589';

  @override
  String get receptionFournisseur => 'Fornitore';

  @override
  String get receptionEtat => 'Stato della consegna';

  @override
  String get receptionConforme => 'Conforme';

  @override
  String get receptionReserves => 'Con riserva';

  @override
  String get observations => 'Osservazioni';

  @override
  String get receptionObservationsExemple =>
      'Es. due sacchi strappati allo scarico';

  @override
  String get retourNature => 'Tipo di dichiarazione';

  @override
  String get natureRetour => 'Reso al magazzino';

  @override
  String get natureRetourDetail => 'Eccedenza rimessa a magazzino';

  @override
  String get natureCasse => 'Rottura o avaria';

  @override
  String get natureCasseDetail => 'Materiale danneggiato, inutilizzabile';

  @override
  String get naturePerte => 'Perdita';

  @override
  String get naturePerteDetail => 'Materiale mancante, introvabile';

  @override
  String get retourMotif => 'Motivo';

  @override
  String get retourMotifAide => 'Scegli un motivo';

  @override
  String get retourObservationsExemple =>
      'Es. bancale rimasto sotto la pioggia';

  @override
  String get motifSurplus => 'Eccedenza di cantiere';

  @override
  String get motifErreurMetre => 'Errore di computo';

  @override
  String get motifHumidite => 'Sacco strappato o umidità';

  @override
  String get motifChoc => 'Urto o caduta';

  @override
  String get motifIntrouvable => 'Introvabile al conteggio';

  @override
  String get motifAutre => 'Altro';

  @override
  String validerSortie(String quantite) {
    return 'Conferma l\'uscita ($quantite)';
  }

  @override
  String enregistrerReception(String quantite) {
    return 'Registra il ricevimento ($quantite)';
  }

  @override
  String validerDeclaration(String quantite) {
    return 'Conferma la dichiarazione ($quantite)';
  }

  @override
  String get mouvementEnregistre => 'Movimento salvato sul dispositivo.';

  @override
  String get controleOk =>
      'Giacenza sufficiente: l\'articolo resta sopra la soglia.';

  @override
  String avertissementSeuil(String reste, String seuil) {
    return 'Giacenza residua $reste, sotto la soglia minima di $seuil.';
  }

  @override
  String get avertissementNegatif =>
      'Questo inserimento rende negativa la giacenza. Sarà segnalato come anomalia.';

  @override
  String get registreTitre => 'Registro di magazzino';

  @override
  String get registreSousTitre => 'Quantità note al dispositivo';

  @override
  String get references => 'articoli';

  @override
  String get nouveauMouvement => 'Nuovo movimento';

  @override
  String get filtreTous => 'Tutti';

  @override
  String get filtreSousSeuil => 'Sotto soglia';

  @override
  String get filtreSorties => 'Uscite';

  @override
  String get filtreEntrees => 'Entrate';

  @override
  String seuilMini(String seuil) {
    return 'Soglia minima: $seuil';
  }

  @override
  String seuilMiniEcart(String seuil, String ecart) {
    return 'Soglia minima: $seuil ($ecart)';
  }

  @override
  String stockConforme(String seuil) {
    return 'Giacenza conforme (minimo: $seuil)';
  }

  @override
  String get ficheArticleTitre => 'Scheda articolo';

  @override
  String disponibles(String unite) {
    return '$unite a magazzino';
  }

  @override
  String get mouvementsRecents => 'Movimenti recenti';

  @override
  String get journalComplet => 'Registro completo';

  @override
  String get aucunMouvement => 'Nessun movimento';

  @override
  String get aucunMouvementAide =>
      'Uscite, ricevimenti e resi compariranno qui.';

  @override
  String get codeBarres => 'Codice a barre';

  @override
  String get journalTitre => 'Registro dei movimenti';

  @override
  String get journalSousTitre => 'Entrate e uscite del magazzino';

  @override
  String get journalRecherche => 'Cerca una bolla, un articolo, una persona…';

  @override
  String get mouvementsDuJour => 'movimenti di oggi';

  @override
  String get entreesDuJour => 'entrate di oggi';

  @override
  String get journalNonModifiable =>
      'Registro con data e ora, non modificabile';

  @override
  String get validationTitre => 'Validazioni';

  @override
  String get validationSousTitre => 'Uscite di magazzino e avvisi';

  @override
  String get ongletDemandes => 'Richieste';

  @override
  String get ongletAlertes => 'Avvisi di soglia';

  @override
  String get aucuneDemande => 'Nessuna uscita da validare';

  @override
  String get aucuneDemandeAide =>
      'Le uscite inserite dai magazzinieri compariranno qui.';

  @override
  String get aucuneAlerte => 'Nessun avviso';

  @override
  String get aucuneAlerteAide => 'Tutti gli articoli sono sopra la soglia.';

  @override
  String get materiau => 'Materiale';

  @override
  String get demandeur => 'Inserito da';

  @override
  String get affectation => 'Destinazione';

  @override
  String get rejeter => 'Rifiuta';

  @override
  String get approuver => 'Approva';

  @override
  String signatureSortie(String numero, String quantite) {
    return 'Approvare l\'uscita $numero ($quantite).';
  }

  @override
  String get sortieApprouvee => 'Uscita approvata.';

  @override
  String get sortieRefusee =>
      'Uscita rifiutata: la quantità torna a magazzino.';

  @override
  String get separationFonctions =>
      'Hai inserito questa operazione: deve validarla un\'altra persona.';

  @override
  String get stockRestant => 'Giacenza residua:';

  @override
  String get inventaireTitre => 'Inventario rotativo';

  @override
  String get inventaireEnCours => 'In corso';

  @override
  String inventaireProgression(int faits, int total) {
    String _temp0 = intl.Intl.pluralLogic(
      faits,
      locale: localeName,
      other: '$faits articoli contati',
      one: '1 articolo contato',
    );
    return '$_temp0 su $total';
  }

  @override
  String get articleEnControle => 'Articolo da contare';

  @override
  String get stockTheorique => 'Giacenza attesa';

  @override
  String get quantiteComptee => 'Quantità contata';

  @override
  String ecartDetecte(String ecart) {
    return 'Differenza rilevata: $ecart. Giustificazione obbligatoria.';
  }

  @override
  String get ecartChutes => 'Sfridi di taglio';

  @override
  String get ecartRebut => 'Materiale di scarto';

  @override
  String get ecartNonDeclare => 'Movimento non dichiarato';

  @override
  String get ecartRecompter => 'Conteggio da rifare';

  @override
  String get justificationObligatoire =>
      'Scegli una giustificazione per la differenza.';

  @override
  String validerArticle(String quantite) {
    return 'Conferma $quantite e passa al successivo';
  }

  @override
  String get soumettreInventaire => 'Invia l\'inventario alla validazione';

  @override
  String get inventaireSoumis => 'Inventario inviato per la validazione.';

  @override
  String get validerInventaire => 'Valida l\'inventario';

  @override
  String get inventaireValide =>
      'Inventario validato: la giacenza è stata rettificata.';

  @override
  String get inventaireRegle =>
      'La giacenza viene rettificata solo dopo questa validazione.';

  @override
  String signatureInventaire(String id, int n) {
    return 'Validare l\'inventario $id e rettificare la giacenza ($n differenze).';
  }

  @override
  String get inventaireEnAttenteValidation =>
      'Conteggio terminato. L\'inventario attende la validazione del responsabile di magazzino o del responsabile tecnico.';

  @override
  String get inventaireArticles => 'Articoli della zona';

  @override
  String get inventaireAValider => 'Inventario da validare';

  @override
  String inventaireEcarts(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n differenze da esaminare',
      one: '1 differenza da esaminare',
      zero: 'Nessuna differenza',
    );
    return '$_temp0';
  }

  @override
  String get aCompter => 'Da contare';

  @override
  String get conforme => 'Conforme';

  @override
  String get alertesPriorites => 'Avvisi e priorità';

  @override
  String voirToutesAlertes(int n) {
    return 'Vedi tutti i $n avvisi';
  }

  @override
  String get stockMagasin => 'Giacenze di magazzino';

  @override
  String get sousSeuil => 'sotto soglia';

  @override
  String get consulterStock => 'Consulta il magazzino';

  @override
  String get consulterRegistre => 'Apri il registro';

  @override
  String get raccourcis => 'Scorciatoie';

  @override
  String get reprendreComptage => 'Riprendi il conteggio';

  @override
  String get suivreInventaire => 'Segui il conteggio';

  @override
  String get mouvements24h => 'mov. in 24 h';

  @override
  String get decisionsStock => 'Decisioni di magazzino';

  @override
  String get sortiesAValider => 'Uscite da validare';

  @override
  String nombreDemandes(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n richieste',
      one: '1 richiesta',
      zero: 'Aggiornato',
    );
    return '$_temp0';
  }

  @override
  String examinerSorties(int n) {
    return 'Esamina le $n uscite';
  }

  @override
  String get etapeAFaire => 'Da fare';

  @override
  String get etapeEnCours => 'In corso';

  @override
  String get etapeADeclaree => 'Da validare';

  @override
  String get etapeValidee => 'Validata';

  @override
  String get etapeBloquee => 'Bloccata';

  @override
  String get etapesFaites => 'completate';

  @override
  String get filtreToutes => 'Tutte';

  @override
  String get evDemarrage => 'Avvio';

  @override
  String get evPointage => 'Avanzamento';

  @override
  String get evPause => 'Pausa';

  @override
  String get evReprise => 'Ripresa';

  @override
  String get evBlocage => 'Blocco';

  @override
  String get evLeveeBlocage => 'Blocco rimosso';

  @override
  String get evFin => 'Fine dichiarata';

  @override
  String get evValidation => 'Validazione';

  @override
  String get evRejet => 'Ripresa richiesta';

  @override
  String get evReaffectation => 'Riassegnazione';

  @override
  String get blocageRupture => 'Mancanza di materiale';

  @override
  String get blocageIntemperies => 'Maltempo';

  @override
  String get blocageNonConformite => 'Supporto non conforme';

  @override
  String get blocageAcces => 'Accesso al cantiere bloccato';

  @override
  String get graviteArret => 'Fermo totale';

  @override
  String get graviteRalenti => 'Rallentato';

  @override
  String get graviteAlerte => 'Solo avviso';

  @override
  String get retardDeuxHeures => '2 ore';

  @override
  String get retardDemiJournee => 'Mezza giornata';

  @override
  String get retardUnJour => 'Un giorno o più';

  @override
  String get ficheRouteTitre => 'Scheda di lavoro';

  @override
  String get progressionJour => 'Avanzamento di oggi';

  @override
  String etapesTerminees(int faits, int total) {
    return '$faits fasi completate su $total';
  }

  @override
  String get aucuneEtape => 'Nessuna fase';

  @override
  String get aucuneEtapeAide => 'Nessuna fase corrisponde per ora.';

  @override
  String etapeTitre(String id) {
    return 'Fase $id';
  }

  @override
  String get actionImpossible =>
      'Azione non possibile nello stato attuale della fase.';

  @override
  String get demarrerEtape => 'Avvia la fase';

  @override
  String validerPointage(String valeur) {
    return 'Salva l\'avanzamento ($valeur)';
  }

  @override
  String get pointageEnregistre => 'Avanzamento salvato sul dispositivo.';

  @override
  String get terminerEtape => 'Dichiara la fase completata';

  @override
  String get etapeDeclaree =>
      'Fase dichiarata completata: in attesa di validazione.';

  @override
  String get terminerMention => 'Un\'altra persona dovrà validare la fase.';

  @override
  String get terminerConditions =>
      'Per completare: quantità raggiunta e tutti i controlli spuntati.';

  @override
  String get leverBlocage => 'Rimuovi il blocco';

  @override
  String get journalEtapeTitre => 'Registro della fase';

  @override
  String get journalEtapeSousTitre => 'Attività con data e ora';

  @override
  String get localisation => 'Posizione';

  @override
  String get pointageActif => 'RILEVAZIONE IN CORSO';

  @override
  String get pointageArrete => 'RILEVAZIONE IN PAUSA';

  @override
  String get mettreEnPause => 'Metti in pausa';

  @override
  String get reprendre => 'Riprendi';

  @override
  String get avancementMetre => 'Avanzamento delle quantità';

  @override
  String cible(String valeur) {
    return 'Obiettivo: $valeur';
  }

  @override
  String surCible(String valeur) {
    return 'su $valeur';
  }

  @override
  String get solde => 'Tutto il resto';

  @override
  String get gammeSecurite => 'Procedura e sicurezza';

  @override
  String get declarerBlocage => 'Segnala un blocco';

  @override
  String get reaffecterEtape => 'Riassegna a un\'altra squadra';

  @override
  String get blocageTitre => 'Segnala un blocco';

  @override
  String get blocageMention =>
      'L\'avviso parte verso l\'ufficio appena torna la connessione.';

  @override
  String get transmettreBlocage => 'Invia l\'avviso di blocco';

  @override
  String get blocageTransmis => 'Blocco registrato: la fase è ferma.';

  @override
  String get blocageNature => 'Tipo di blocco';

  @override
  String get blocageArticle => 'Indica l\'articolo mancante';

  @override
  String get blocageGravite => 'Gravità';

  @override
  String get blocageRetard => 'Ritardo stimato';

  @override
  String get blocageObservationsExemple =>
      'Es. consegna del cemento in ritardo di 3 h';

  @override
  String get controlesTitre => 'Controlli e accettazione';

  @override
  String get controlesSousTitre => 'Fasi dichiarate completate';

  @override
  String signatureEtape(String id, String libelle) {
    return 'Validare la fase $id: $libelle.';
  }

  @override
  String get etapeValideeMessage => 'Fase validata.';

  @override
  String get etapeRefuseeMessage =>
      'Ripresa richiesta: la fase torna in corso.';

  @override
  String get aucunControle => 'Nessuna fase da validare';

  @override
  String get aucunControleAide =>
      'Le fasi dichiarate completate compariranno qui.';

  @override
  String declarePar(String nom) {
    return 'Dichiarata completata da $nom';
  }

  @override
  String get validerEtape => 'Valida';

  @override
  String get reaffectationTitre => 'Riassegnazione';

  @override
  String get reaffectationMention =>
      'La nuova squadra vedrà la fase sulla sua scheda.';

  @override
  String get confirmerReaffectation => 'Conferma la riassegnazione';

  @override
  String reaffectationFaite(String equipe) {
    return 'Fase affidata a $equipe.';
  }

  @override
  String get reaffectationMotif => 'Motivo';

  @override
  String get motifRetardPlanning => 'Ritardo di programma';

  @override
  String get motifAbsence => 'Assenza di operai';

  @override
  String get motifCompetence => 'Competenza richiesta';

  @override
  String get motifSurcroit => 'Picco di attività';

  @override
  String get reaffectationEquipe => 'Nuova squadra';

  @override
  String equipeDetail(String chef, int n) {
    return 'Capo: $chef · $n operai';
  }

  @override
  String get chargeActuelle => 'Carico';

  @override
  String get reaffectationConsigne => 'Nota di consegna';

  @override
  String get reaffectationConsigneExemple =>
      'Es. casseri pronti, attendere la consegna del calcestruzzo';

  @override
  String get dureePointee => 'tempo rilevato';

  @override
  String get evenementsTraces => 'eventi registrati';

  @override
  String get aucunEvenement => 'Nessuna attività';

  @override
  String get aucunEvenementAide =>
      'Avvii, avanzamenti e validazioni compariranno qui.';

  @override
  String pourcentRealise(int n) {
    return '$n% completato';
  }

  @override
  String get ouvrirFicheRoute => 'Apri la scheda di lavoro';

  @override
  String get maFicheDuJour => 'La mia scheda di oggi';

  @override
  String get pointageRapide => 'Avanzamento rapido';

  @override
  String get etapeEnCoursRapide => 'La mia fase in corso';

  @override
  String get prochainesEtapes => 'Prossime fasi';

  @override
  String get aValiderPriorite => 'Da validare per primo';

  @override
  String nombreActions(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n azioni',
      one: '1 azione',
      zero: 'Aggiornato',
    );
    return '$_temp0';
  }

  @override
  String get sortiesAValiderDetail => 'Bolle di materiale del magazzino';

  @override
  String get etapesAControler => 'Fasi da controllare';

  @override
  String get etapesAControlerDetail => 'Lavori dichiarati completati';

  @override
  String nombreEtapes(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n fasi',
      one: '1 fase',
      zero: 'Nessuna fase',
    );
    return '$_temp0';
  }

  @override
  String get blocagesPrioritaires => 'Blocchi in corso';

  @override
  String get aucunBlocage => 'Nessuna fase bloccata.';

  @override
  String get supervisionTravaux => 'Supervisione lavori e conformità';

  @override
  String get visasTechniques => 'Approvazioni tecniche';

  @override
  String get examinerEtapes => 'Esamina le fasi';

  @override
  String get syntheseChantier => 'Sintesi per categoria di lavoro';

  @override
  String etapesValideesSur(int faits, int total) {
    return '$faits fasi validate su $total';
  }

  @override
  String get outilsPosteFixe => 'Strumenti completi da postazione fissa';

  @override
  String get outilsPosteFixeAide =>
      'Pianificazioni, squadre ed esportazioni si gestiscono dalla postazione web.';

  @override
  String synchroTerminee(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n elementi inviati.',
      one: '1 elemento inviato.',
      zero: 'Niente da inviare.',
    );
    return '$_temp0';
  }

  @override
  String get derniereSynchro => 'Ultima sincronizzazione';

  @override
  String get jamais => 'Mai';

  @override
  String get synchroniserMaintenant => 'Sincronizza ora';

  @override
  String get rejetsTitre => 'Rifiutate dal server';

  @override
  String get rejetsExplication =>
      'Questi inserimenti non sono stati registrati. Correggete la situazione e rinviateli, oppure abbandonateli.';

  @override
  String get renvoyer => 'Rinviare';

  @override
  String get abandonner => 'Abbandonare';

  @override
  String get abandonnerTitre => 'Abbandonare questo inserimento?';

  @override
  String get abandonnerTexte =>
      'Sarà tolto da questo dispositivo e non sarà mai inviato.';

  @override
  String get etatRefuse => 'Rifiutato';

  @override
  String get motifAbsent => 'Il server non ha indicato un motivo.';

  @override
  String get echecReseau =>
      'Nessuna rete: gli inserimenti restano sul dispositivo e partiranno più tardi.';

  @override
  String get echecSession =>
      'La sessione è scaduta: riconnettetevi con la password per inviare gli inserimenti.';

  @override
  String get echecLimite =>
      'Troppi invii ravvicinati: nuovo tentativo tra un minuto.';

  @override
  String get echecServeur =>
      'Il server non ha potuto ricevere l\'invio. Nuovo tentativo più tardi.';

  @override
  String synchroRefusees(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n inserimenti rifiutati: vedere i motivi.',
      one: '1 inserimento rifiutato: vedere il motivo.',
    );
    return '$_temp0';
  }

  @override
  String bandeauRefusees(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n inserimenti rifiutati',
      one: '1 inserimento rifiutato',
    );
    return '$_temp0';
  }

  @override
  String get scanTitre => 'Leggi un codice a barre';

  @override
  String get scanAide => 'Inquadra il codice nel riquadro';

  @override
  String get scanIndisponible =>
      'Fotocamera non disponibile. Consenti la fotocamera nelle impostazioni del telefono.';

  @override
  String codeInconnu(String code) {
    return 'Nessun articolo ha il codice $code.';
  }

  @override
  String get photoJustificative => 'Foto giustificativa';

  @override
  String get prendrePhoto => 'Scatta una foto';

  @override
  String get photoIndisponible => 'Foto non scattata.';

  @override
  String get exporterJournal => 'Esporta il registro mostrato';

  @override
  String get exportIndisponible =>
      'Esportazione non possibile su questo dispositivo.';

  @override
  String get voirDetail => 'Vedi il dettaglio';

  @override
  String get parcoursEtapes => 'Percorso delle fasi';

  @override
  String get parcoursEtapesAide =>
      'Una fase avanza da sinistra a destra; una fase bloccata esce dal percorso finché il blocco non viene rimosso.';

  @override
  String get parcoursAFaireEnCours => 'Da fare o in corso';

  @override
  String get parcoursAControler => 'Da controllare';

  @override
  String get parcoursValidees => 'Convalidate';

  @override
  String get parcoursBloquees => 'Bloccate, fuori dal percorso';

  @override
  String get reessayer => 'Riprova';

  @override
  String get erreurDonneesAide =>
      'Non è stato possibile leggere i dati del dispositivo. Riprova; se il problema continua, avvisa l\'amministratore.';

  @override
  String get chargementDonnees => 'Lettura dei dati del dispositivo';

  @override
  String get chargementLong => 'Ci vuole più del solito: la lettura continua…';

  @override
  String visiteProgression(int n, int total) {
    return 'Passo $n di $total';
  }

  @override
  String get visiteCommencer => 'Inizia';

  @override
  String get visitePasser => 'Salta la visita';

  @override
  String get visiteQuitter => 'Esci dalla visita';

  @override
  String get visitePrecedent => 'Indietro';

  @override
  String get visiteSuivant => 'Avanti';

  @override
  String get visiteVoirMissions => 'Vedi le missioni';

  @override
  String get aideTitre => 'Aiuto e primi passi';

  @override
  String get aideProfil => 'Rivedi la visita e le tue prime missioni';

  @override
  String get aideRevoirVisite => 'Rivedi la visita guidata';

  @override
  String get aideMissions => 'Le tue prime missioni';

  @override
  String aideMissionsFaites(int faites, int total) {
    return '$faites di $total';
  }

  @override
  String get aideMissionsAide =>
      'Spunta ogni missione una volta completata. Nessuna modifica i dati.';

  @override
  String get aideMissionsTerminees => 'Tutto fatto: conosci l’essenziale.';

  @override
  String get aideYAller => 'Vai';

  @override
  String aideYAllerMission(String mission) {
    return 'Vai: $mission';
  }

  @override
  String get visiteBienvenueTitre => 'Benvenuto su ChantierSync';

  @override
  String get visiteBienvenueMagasinier =>
      'In un minuto vediamo dove leggere le scorte e registrare un’uscita o un ricevimento.';

  @override
  String get visiteBienvenueGestionnaire =>
      'In un minuto vediamo dove controllare il magazzino ed esaminare le uscite da approvare.';

  @override
  String get visiteBienvenueTechnicien =>
      'In un minuto vediamo dove trovare il lavoro di oggi e segnalare un problema.';

  @override
  String get visiteBienvenueChef =>
      'In un minuto vediamo che cosa attende la tua decisione e dove seguire le fasi.';

  @override
  String get visiteBienvenueResponsable =>
      'In un minuto vediamo dove controllare le fasi e leggere l’avanzamento.';

  @override
  String get visiteOngletsTitre => 'Le tue schede';

  @override
  String get visiteOngletsTexte =>
      'Tocca una scheda per cambiare schermata. Trovi solo ciò che riguarda il tuo ruolo.';

  @override
  String get visiteSynchroTitre => 'Con o senza rete';

  @override
  String get visiteSynchroTexte =>
      'Lavora normalmente, anche senza connessione. Questa fascia dice se ci sono dati ancora da inviare.';

  @override
  String get visiteMagasinTitre => 'Lo stato del magazzino';

  @override
  String get visiteMagasinTexte =>
      'Tocca una cifra per aprire l’elenco degli articoli, o solo quelli sotto soglia.';

  @override
  String get visiteGestesStockTitre => 'Prelevare, ricevere, contare';

  @override
  String get visiteGestesStockTexte =>
      'Una scorciatoia per ogni operazione. Rileggi prima di confermare: un movimento registrato non si cancella.';

  @override
  String get visiteSortiesTitre => 'Le uscite da approvare';

  @override
  String get visiteSortiesTexte =>
      'Le uscite che richiedono un’approvazione attendono qui. Aprile per approvarle o rifiutarle.';

  @override
  String get visiteHistoriqueTitre => 'Tutto ciò che si è mosso';

  @override
  String get visiteHistoriqueTexte =>
      'Questa scheda conserva ogni entrata e ogni uscita, con autore e ora.';

  @override
  String get visiteFicheTitre => 'Il tuo lavoro di oggi';

  @override
  String get visiteFicheTexte =>
      'Le fasi che ti sono affidate e a che punto sei. Il pulsante apre la scheda di lavoro completa.';

  @override
  String get visiteSignalerTitre => 'Avanzare o segnalare';

  @override
  String get visiteSignalerTexte =>
      'A sinistra, la fase in corso. A destra, segnala un blocco: materiale mancante, guasto, maltempo…';

  @override
  String get visiteActiviteTitre => 'Che cosa è stato fatto';

  @override
  String get visiteActiviteTexte =>
      'Questa scheda conserva le modifiche di ogni fase, con l’ora.';

  @override
  String get visiteDecisionsTitre => 'In attesa della tua decisione';

  @override
  String get visiteDecisionsTexte =>
      'Le uscite di materiale da approvare e le fasi da controllare. Tocca una riga per aprire l’elenco.';

  @override
  String get visiteParcoursTitre => 'Il percorso delle fasi';

  @override
  String get visiteParcoursTexte =>
      'Dall’esecuzione all’approvazione. Tocca uno stato per vedere le fasi interessate.';

  @override
  String get visiteStockChefTitre => 'Le scorte con un tocco';

  @override
  String get visiteStockChefTexte =>
      'Questa scheda mostra che cosa resta in magazzino. Guardala prima di avviare una fase.';

  @override
  String get visiteControlesTitre => 'Le fasi da controllare';

  @override
  String get visiteControlesTexte =>
      'I lavori dichiarati terminati attendono qui il tuo controllo.';

  @override
  String get visiteSyntheseTitre => 'L’avanzamento per mestiere';

  @override
  String get visiteSyntheseTexte =>
      'Per ogni categoria di lavori, la quota di fasi già approvate.';

  @override
  String get visiteLangueTitre => 'Lingua e aspetto';

  @override
  String get visiteLangueTexte =>
      'Scegli francese, inglese o italiano, e un aspetto chiaro o scuro.';

  @override
  String get visiteAideTitre => 'L’aiuto resta qui';

  @override
  String get visiteAideTexte =>
      'Questa riga riapre la visita quando vuoi e conserva l’elenco delle tue prime missioni.';

  @override
  String get missionSeuilTitre => 'Individuare gli articoli sotto soglia';

  @override
  String get missionSeuilAide =>
      'Nella scheda delle scorte, tocca la cifra degli articoli sotto soglia.';

  @override
  String get missionArticleTitre => 'Leggere la scheda di un articolo';

  @override
  String get missionArticleAide =>
      'Nella scheda delle scorte, apri l’elenco degli articoli e toccane uno.';

  @override
  String get missionMouvementTitre => 'Ritrovare un movimento';

  @override
  String get missionMouvementAide =>
      'Nello storico, cerca un buono, un articolo o una persona.';

  @override
  String get missionEnvoiTitre => 'Verificare che tutto sia inviato';

  @override
  String get missionEnvoiAide =>
      'La scheda di sincronizzazione elenca ciò che attende ancora la rete.';

  @override
  String get missionSortieTitre => 'Leggere un’uscita da approvare';

  @override
  String get missionSortieAide =>
      'Nella scheda delle approvazioni, apri le uscite e leggine una prima di decidere.';

  @override
  String get missionFicheTitre => 'Scorrere la scheda di lavoro';

  @override
  String get missionFicheAide =>
      'Nella scheda delle attività, guarda tutte le fasi e il loro stato.';

  @override
  String get missionEtapeTitre => 'Leggere il dettaglio di una fase';

  @override
  String get missionEtapeAide =>
      'Tocca una fase per vedere il lavoro da fare e i controlli previsti.';

  @override
  String get missionJournalTitre => 'Rileggere il registro delle fasi';

  @override
  String get missionJournalOngletAide => 'Si apre con la scheda dello storico.';

  @override
  String get missionJournalAccueilAide =>
      'Nella scheda delle approvazioni, scendi fino alla sintesi e apri il registro.';

  @override
  String get missionControleTitre => 'Esaminare una fase da controllare';

  @override
  String get missionControleAide =>
      'Nella scheda delle approvazioni, apri le fasi da controllare e leggine una.';

  @override
  String get missionBlocageTitre => 'Individuare le fasi bloccate';

  @override
  String get missionBlocageAide =>
      'Nella scheda delle approvazioni, scendi fino ai blocchi in corso.';

  @override
  String get motifRefusTitre => 'Motivo del rifiuto';

  @override
  String get motifRefusIndication =>
      'Obbligatorio: viene inviato all\'autore della registrazione.';

  @override
  String get confirmerRefus => 'Conferma il rifiuto';

  @override
  String get blocageAttenteClient => 'In attesa di decisione del cliente';

  @override
  String get inventaireAucun =>
      'Nessun inventario in corso in questo magazzino.';

  @override
  String get ouvrirInventaire => 'Avvia un inventario';

  @override
  String get inventaireHorsLigne =>
      'L\'inventario si svolge online: verifica la connessione e riprova.';
}
