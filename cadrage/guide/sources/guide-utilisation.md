# Guide d'utilisation — ChantierSync

<p class="garde">Italia Construction · Schiavone Group — chantier de Grand-Bassam<br>
Poste de pilotage web et application mobile de chantier · version du 17 décembre 2026</p>

Ce guide s'adresse aux personnes qui utilisent ChantierSync au quotidien :
direction, administrateur, responsable technique, commercial, acquéreur sur
le poste de pilotage web ; magasinier, gestionnaire de stock, technicien,
chef de chantier et responsable technique sur l'application mobile.

> **État actuel.** Les deux applications fonctionnent aujourd'hui avec des
> **données de démonstration simulées** (chantier fictif de Grand-Bassam).
> Le serveur réel est prêt, mais les écrans ne lui sont pas encore branchés :
> ce branchement est la prochaine étape du projet. Les écrans, les parcours
> et les règles décrits ici resteront les mêmes une fois branchés.

**Sommaire**

[TOC]

## 1. Présentation

ChantierSync suit deux choses sur un chantier de logements :

- **le stock du magasin** : chaque entrée et chaque sortie de matériel est
  enregistrée, avec sa destination (logement, corps d'état), pour savoir à
  tout moment ce qui reste et ce qui a été consommé ;
- **l'avancement des travaux** : chaque logement suit une liste d'étapes
  (fondations, élévation des murs, dalle…). Les techniciens déclarent les
  étapes faites, le chef de chantier les contrôle, et l'avancement se calcule
  tout seul.

Deux outils se partagent le travail :

| Outil | Pour qui | Où |
| --- | --- | --- |
| **Poste de pilotage web** | direction, administrateur, responsable technique, commercial, acquéreur | au bureau, dans un navigateur |
| **Application mobile** | magasinier, gestionnaire de stock, technicien, chef de chantier, responsable technique | sur le chantier, **même sans réseau** |

Trois principes valent partout :

1. **Rien ne s'efface.** Un mouvement de stock ou un changement d'étape ne
   peut être ni modifié ni supprimé. Une erreur se corrige par une opération
   inverse (un « contre-mouvement »), et les deux restent visibles.
2. **Celui qui saisit ne valide pas.** Quand une opération doit être validée
   (grosse sortie de stock, étape terminée, écart d'inventaire), c'est
   toujours une autre personne qui la valide.
3. **Chacun ne voit que ce qui le concerne.** Les écrans affichés dépendent
   du rôle de la personne connectée et de son périmètre (chantier, magasin,
   logement).

## 2. Comptes de démonstration

**Mot de passe de tous les comptes : celui que l'équipe vous a communiqué.** Il n'est écrit dans aucun document ; en mode simulation, choisir un compte dans l'encart « Comptes de démonstration » le remplit.

### Poste de pilotage web

| Identifiant | Rôle | Écrans ouverts au départ |
| --- | --- | --- |
| `a.kouassi` | Direction | Tableau de bord, Avancement, Journal d'exécution, Stock |
| `y.bamba` | Administrateur | Référentiels, Paramétrage, Administration, Synchronisation, Équipes (composition) |
| `k.n-guessan` | Responsable technique | Tableau de bord, Avancement, Journal, Stock, Référentiels, Gammes, Équipes, Paramétrage, Synchronisation |
| `s.traore` | Commercial | Avancement |
| `m.diallo` | Acquéreur (logement A01) | Espace acquéreur |
| `chef` | Chef de chantier | Équipes (le reste se fait sur le mobile) |

Ces accès sont réglables par l'administrateur (voir § 3.11, matrice des
droits).

### Application mobile

| Identifiant | Rôle | Onglets |
| --- | --- | --- |
| `magasinier` | Magasinier | Stock, Historique, Synchro, Profil |
| `gestionnaire` | Gestionnaire de stock | Stock, À valider, Historique, Profil |
| `technicien` | Technicien | Fiches, Historique, Synchro, Profil |
| `chef` | Chef de chantier | À valider, Fiches, Stock, Profil |
| `responsable` | Responsable technique | À valider, Fiches, Stock, Profil |

En mode démonstration, l'écran de connexion de chaque application propose
la liste de ces comptes : il suffit d'en choisir un pour remplir le
formulaire.

## 3. Poste de pilotage web

### 3.1 Se connecter

Ouvrez l'adresse du poste de pilotage (en local : `http://localhost:5173`).
Saisissez votre identifiant et votre mot de passe, puis **Se connecter**.

<figure><img src="images/web/01-connexion.png"><figcaption>Écran de connexion. L'encart « Comptes de démonstration » n'apparaît qu'avec les données simulées.</figcaption></figure>

- Après plusieurs mots de passe erronés, le compte est **verrouillé
  quelques minutes** : patientez, puis réessayez.
- Mot de passe oublié : voyez l'administrateur du chantier. Il n'existe pas
  de compte partagé.

### 3.2 Se repérer dans l'interface

- **À gauche**, le menu ne montre que les écrans ouverts à votre rôle ; en
  bas, votre nom, votre rôle, votre périmètre et **Se déconnecter**.
  Un écran découpé en sous-sections (Stock, Référentiels, Administration…)
  les montre sous son nom quand il est ouvert ; la petite flèche à droite de
  chaque écran déplie ou replie ses sous-sections, et le menu s'en souvient
  à la visite suivante.
- **En haut**, la langue (**FR**, **EN**, **IT**), le thème (clair,
  automatique, sombre), votre rôle et le chantier.
- **La cloche**, en haut à droite, porte le nombre de notifications non
  lues (étape à contrôler, étape bloquée, rapport disponible, alerte de
  stock…). Elle ouvre la liste, les plus récentes d'abord : cliquer une
  notification la marque lue et ouvre l'écran concerné ; **Tout marquer lu**
  remet le compteur à zéro. Le compteur se met à jour tout seul, au rythme
  fixé par l'administrateur (réglage « Actualisation des notifications »).
- Les tableaux se trient en cliquant sur le titre d'une colonne, et se
  filtrent avec le champ de recherche et les boutons de filtre placés
  au-dessus.
- **Sur un petit écran**, le menu s'ouvre avec le bouton en haut à gauche ;
  la langue et le thème s'y trouvent aussi.

**Visite guidée.** À votre première connexion, une courte visite éclaire les
écrans de votre rôle, un par un. Vous pouvez la passer ou la quitter à tout
moment. Elle se termine par vos **premières missions** : de petits exercices
à cocher, qui ne modifient aucune donnée.

Le bouton **Aide** (point d'interrogation, en haut à droite) rouvre la visite
et la liste des missions quand vous voulez. Votre progression est gardée dans
le navigateur utilisé : sur un autre ordinateur, la visite est proposée à
nouveau.

### 3.3 Tableau de bord

Vue d'ensemble du chantier, en lecture seule : avancement global (part
**validée** en vert, part **déclarée** en bleu clair), étapes validées,
reste à contrôler, étapes en retard et bloquées, puis l'avancement détaillé
par zone, par corps d'état et par logement.

<figure><img src="images/web/02-tableau-de-bord.png"><figcaption>Tableau de bord du responsable technique.</figcaption></figure>

**Tableau de bord de l'administrateur.** C'est la page qui s'ouvre à sa
connexion. Il ne montre que les accès :
- les comptes actifs ;
- les téléphones actifs et révoqués ;
- les téléphones **à relancer**, sans synchronisation depuis plus de
  24 heures ;
- les échecs de connexion de la semaine ;
- les dernières actions du journal d'audit ;
- les comptes par rôle ;
- l'usage du pilote sur 7 jours.

Chaque carte mène à l'onglet détaillé de l'Administration. On n'y voit
aucune donnée de stock ni d'avancement : l'administrateur gère les accès,
pas le métier.

**Rapport hebdomadaire** (direction et responsable technique) — en bas du
tableau de bord, les chiffres de la dernière semaine complète, du lundi au
dimanche : étapes validées, bloquées, en retard ; entrées, sorties et
alertes de stock ; appareils actifs. **Exporter (CSV)** télécharge le même
tableau, qui s'ouvre directement dans un tableur. Chaque lundi, une
notification annonce le rapport de la semaine écoulée.

> L'avancement est **pondéré** : chaque étape a un poids dans sa gamme, et le
> pourcentage est la somme des poids des étapes terminées sur la somme des
> poids du périmètre.

### 3.4 Avancement

Suivi logement par logement : nombre de logements, étapes à valider,
bloquées et en retard. L'onglet **Suivi par logement** se filtre par zone
(îlot) ou par numéro ; cliquer sur un logement ouvre sa fiche avec toutes
ses étapes. L'onglet **À valider** liste les étapes déclarées terminées qui
attendent un contrôle.

Dans la fiche d'une étape, le responsable technique peut :
- **Valider l'étape** ou la **Rejeter** avec un motif (elle repart « en
  cours »). Celui qui a déclaré l'étape terminée ne peut pas la valider
  lui-même : l'écran l'indique et le serveur le refuse aussi.
- **Déclarer cette étape bloquée** (étape à faire ou en cours), avec un motif.
  Pour un **manque de matériel**, l'article manquant est obligatoire : le
  gestionnaire de stock est prévenu.

L'historique de l'étape indique, pour une déclaration faite par un chef pour
le compte d'un technicien, « *auteur* pour *technicien* ». Si le serveur
refuse une action (étape déjà traitée, séparation des tâches), son message
s'affiche tel quel.

<figure><img src="images/web/03-avancement.png"><figcaption>Avancement des travaux.</figcaption></figure>

### 3.5 Journal d'exécution

Historique **immuable** de tous les changements de statut des étapes : qui a
fait quoi, sur quel logement, quand. Pour chaque ligne : l'heure de
réception par le serveur, l'heure de saisie sur le téléphone (et le
**décalage** entre les deux quand la saisie a été faite hors réseau),
l'étape, l'ancien et le nouveau statut, l'auteur. Filtres : intervenant,
zone, statut atteint, période.

<figure><img src="images/web/04-journal.png"><figcaption>Journal d'exécution, filtrable.</figcaption></figure>

### 3.6 Stock

Onglet **Articles** : le stock du magasin, article par article, avec son
niveau par rapport aux seuils :

| Niveau | Signification |
| --- | --- |
| Vide | plus rien en stock |
| Critique | sous le seuil d'alerte |
| Mini | seuil d'alerte atteint |
| Plein | au-delà du seuil de confort |
| Stock négatif | anomalie : plus de sorties enregistrées que d'entrées |

Au-dessus de la liste, le bandeau **Alertes de stock** compte les alertes
ouvertes par nature (stock négatif, sous le seuil critique, sous le seuil
minimal, sortie restée sans décision) ; chaque pastille ouvre la liste
filtrée correspondante.

**Voir** ouvre la fiche de l'article et l'historique de ses mouvements. Un
mouvement annulé y apparaît à côté de son **contre-mouvement** : les deux
restent visibles. Une horloge signale un mouvement saisi sur un téléphone
dont l'heure différait de celle du serveur.

Les boutons s'affichent selon les droits du compte. Sur le poste web, le
responsable technique dispose de l'onglet **Sorties à valider** : il liste
les sorties qui dépassent une règle de validation. Elles sont déjà déduites
du stock et attendent une décision : **Examiner**, puis **Valider la sortie**
ou **Refuser** avec un motif. Celui qui a saisi une sortie ne peut pas la
valider lui-même.

L'onglet **Écarts d'inventaire** (responsable technique et gestionnaire de
stock) reprend les comptages faits sur le terrain. Pour chaque article
compté : quantité théorique, quantité comptée et écart. **Examiner**, puis
**Valider l'écart** (le stock est ajusté ; au-delà du seuil réglé, une
seconde validation est demandée) ou **Refuser** avec un motif (la ligne
repart au comptage). Celui qui a compté ne valide pas son propre écart. Le
chef de chantier ne valide pas les écarts d'inventaire (matrice 5.2).

La saisie des entrées et sorties et leur annulation se font sur
l'application mobile (magasinier, gestionnaire de stock). Les boutons
**Nouvelle entrée**, **Nouvelle sortie** et **Annuler** n'apparaissent sur le
web que pour un compte qui détient ces droits ; un double envoi n'y est
jamais compté deux fois.

La direction consulte le stock et ses alertes sans rien modifier. L'onglet
**Magasins & familles** présente l'arborescence des magasins. L'inventaire
se fait sur l'application mobile.

<figure><img src="images/web/05-stock.png"><figcaption>Stock du magasin central.</figcaption></figure>

### 3.7 Référentiels

Les données de base du chantier, en trois onglets :

- **Catalogue** : les articles (code, désignation, catégorie, unité,
  origine achat ou production interne, actif ou non). **Nouvel article** et
  **Modifier** ouvrent le formulaire.
- **Magasins** : les magasins rattachés au chantier.
- **Chantiers & zones** : chantiers, zones (îlots) et logements. Un logement
  est **À venir**, **En cours** ou **Livré**.

Chacun ne voit que les boutons des actions que le serveur lui accorde : le
catalogue et les magasins se tiennent depuis le compte administrateur, la
structure (chantier, zones, logements) depuis le compte administrateur ou
celui du responsable technique.

<figure><img src="images/web/06-referentiels.png"><figcaption>Catalogue d'articles.</figcaption></figure>

### 3.8 Gammes

Une **gamme** est la liste ordonnée des étapes d'un type de logement (villa
3 pièces, duplex…), avec le poids de chaque étape. Elle vit en versions :

1. **Brouillon** : on ajoute, ordonne et pondère les étapes ; le total des
   poids doit faire **100 %** (un total différent est signalé en orange).
2. **Active** : la version publiée sert à créer les étapes des logements.
   Publier une nouvelle version n'efface pas l'ancienne.
3. **Archivée** : la version n'est plus proposée.

L'onglet **Corps d'état** liste les métiers (maçonnerie, plomberie…).

<figure><img src="images/web/07-gammes.png"><figcaption>Gammes opératoires : une version en brouillon à 106 %, à corriger avant publication.</figcaption></figure>

### 3.9 Équipes

Onglet **Équipes et membres** : composition de chaque équipe (chef d'équipe,
membres, dates d'arrivée et de départ, historique compris).
L'administrateur et le chef de chantier :

- créent une équipe (**Nouvelle équipe** : un code court, par exemple
  `GO-A`, qui ne change plus ensuite, et un libellé), la renomment ou la
  désactivent (**Modifier l'équipe**) ;
- ajoutent une personne (**Ajouter un membre** : tout compte actif du
  chantier, sauf un acquéreur), la nomment chef d'équipe (**Nommer chef**)
  ou la retirent (**Retirer**). Si les réglages n'autorisent qu'un chef par
  équipe, il faut d'abord retirer ce rôle au chef en place (**Retirer chef**)
  avant d'en nommer un autre. Un retrait ne supprime rien : la ligne
  passe à « Terminée » et reste dans l'historique. Une personne arrivée le
  jour même et retirée aussitôt reste membre jusqu'au soir (« Fin prévue »).

Le chef d'équipe peut déclarer une étape pour ses équipiers sur le mobile.

Onglet **Affectation** (responsable technique, chef de chantier ; pas
l'administrateur, car c'est une donnée métier) : choisir l'équipe puis le
membre ; ses fiches de route s'affichent avec leurs étapes. Pour confier du
travail, choisir un logement, cocher les étapes encore à faire, indiquer au
besoin une date prévue, puis **Affecter au membre**. Les étapes rejoignent la
fiche du cycle en cours du membre (cycle fixé par le paramètre du chantier) et
apparaissent sur son téléphone à la synchronisation suivante. Une étape déjà
déclarée ou validée ne se réaffecte pas.

<figure><img src="images/web/08-equipes.png"><figcaption>Équipes et affectation.</figcaption></figure>

### 3.10 Paramétrage

- **Paramètres** : réglages du chantier (par exemple autoriser un stock
  négatif, délai d'alerte de synchronisation en heures, devise). **Modifier**
  change une valeur ; **Nouveau paramètre** en ajoute un. Quand le
  programme compte plusieurs chantiers, un sélecteur choisit celui dont on
  lit et modifie les paramètres.
- **Règles de validation** : quelles opérations demandent une validation,
  et à partir de quel seuil (par exemple les sorties de stock au-delà d'une
  certaine quantité).

<figure><img src="images/web/09-parametrage.png"><figcaption>Paramètres du chantier.</figcaption></figure>

### 3.11 Administration

Réservé à l'administrateur, en sept onglets.

**Comptes utilisateurs** — créer un compte (**Nouveau compte**), le
modifier ou le désactiver. Chaque compte a un rôle et un périmètre (tout le
programme, un chantier ou un magasin). Un compte **acquéreur** se rattache
en plus à son acquéreur (champ **Acquéreur rattaché**) : c'est ce lien qui
lui ouvre le logement acheté, et lui seul. Un acquéreur n'a qu'un compte :
la liste ne propose que les acquéreurs qui n'en ont pas encore.

<figure><img src="images/web/10-administration.png"><figcaption>Comptes utilisateurs.</figcaption></figure>

**Matrice des droits** — cochez les écrans ouverts à chaque rôle, puis
**Enregistrer**. Le menu des personnes concernées suit aussitôt.

<figure><img src="images/web/11-matrice-droits.png"><figcaption>Matrice des droits : un écran par ligne, un rôle par colonne.</figcaption></figure>

**Appareils** — les téléphones enrôlés, leur propriétaire, leur dernière
synchronisation et leur statut. **Révoquer** bloque immédiatement un
téléphone perdu ou volé : il ne peut plus rien envoyer ni recevoir.

<figure><img src="images/web/12-appareils.png"><figcaption>Supervision des appareils.</figcaption></figure>

**Réglages** — les valeurs communes à toute l'application : durée des
messages, nombre de lignes par page, durée d'une session… Chaque réglage
s'enregistre seul, dans les bornes affichées sous le champ. **Rétablir**
revient à la valeur d'origine. L'étiquette « Pas encore en service » signale
un réglage qui n'a pas encore d'effet. La famille **Organisation du travail**
porte le choix **Plusieurs chefs par équipe** : « Oui » par défaut ; avec
« Non », une équipe n'a qu'un chef d'équipe à la fois. Les équipes qui en ont
déjà plusieurs les gardent, mais aucun nouveau chef n'y est nommé tant qu'un
chef reste en poste.

<figure><img src="images/web/16-reglages.png"><figcaption>Réglages de l'application.</figcaption></figure>

**Journal d'audit** — trace des actions d'administration (création de
compte, changement de droits, révocation…), filtrable par auteur, date et
action.

**Import CSV** — charger en une fois un référentiel (chantiers, magasins,
catalogue des articles ou stock de départ) : choisissez le référentiel ;
l'écran affiche les colonnes attendues (les obligatoires sont marquées *) et
**Partir de l'exemple** remplit un fichier modèle. Collez votre fichier,
**Analyser le fichier** contrôle chaque ligne, puis **Importer** enregistre
les lignes valides. Un fichier dont l'en-tête est faux est refusé en entier,
avec la raison (colonne inconnue ou manquante).

<figure><img src="images/web/14-import-csv.png"><figcaption>Import CSV : analyse ligne par ligne avant import.</figcaption></figure>

**Usage du pilote** — mesure l'adoption de l'outil sur 7, 30 ou 90 jours :
mouvements de stock saisis, étapes déclarées (dont celles déclarées pour le
compte d'un autre), appareils actifs. Ce ne sont que des totaux : aucune
donnée de stock ou d'avancement détaillée n'y apparaît.

### 3.12 Espace acquéreur

L'acquéreur ne voit que **son logement** : l'avancement global (validé et
annoncé), la livraison prévue et la liste des grandes étapes avec la date à
laquelle chacune a été franchie. Il est prévenu à chaque étape validée
(carte **Étapes franchies** et cloche) ; **Marquer comme lue** retire la
mention « Nouveau ». Il ne voit jamais les noms des ouvriers, les commentaires internes ni les
motifs de blocage.

<figure><img src="images/web/15-espace-acquereur.png"><figcaption>Espace acquéreur de Mariam Diallo (logement A01).</figcaption></figure>

### 3.13 Synchronisation

L'écran **Synchronisation** du web est en préparation. En attendant, la
supervision des téléphones se fait dans **Administration › Appareils**.

## 4. Application mobile

### 4.1 Première connexion et code PIN

1. Connectez-vous **avec du réseau**, avec votre identifiant et votre mot de
   passe.
2. Choisissez un **code PIN à 6 chiffres**. Il sert ensuite à ouvrir
   l'application, même sans réseau.
3. Les fois suivantes, saisissez seulement votre PIN.

<figure class="paire"><img src="images/mobile/connexion.png"><img src="images/mobile/pin_clair.png"><figcaption>Connexion en ligne, puis déverrouillage par code PIN.</figcaption></figure>

> Sans aucune synchronisation réussie pendant **14 jours**, l'application
> exige une nouvelle connexion en ligne. Un téléphone révoqué par
> l'administrateur est bloqué dès qu'il contacte le serveur.

### 4.2 Travailler sans réseau

Tout ce que vous saisissez est **enregistré sur le téléphone** (« Enregistré
sur l'appareil »), puis envoyé automatiquement : à l'ouverture de
l'application, au retour au premier plan, puis toutes les 15 minutes (rythme
réglé par l'administrateur). Le bouton **Synchroniser maintenant** de l'onglet
**Synchro** envoie sans attendre. Le bandeau en haut de l'écran d'accueil
indique l'état :

- **Données à jour** : tout est envoyé ;
- **en attente** : des saisies attendent le réseau ;
- **erreur** : une saisie a été refusée par le serveur. Elle apparaît dans
  l'onglet **Synchro** avec son motif ; les autres saisies ne sont pas
  bloquées. Une fois la situation corrigée, **Renvoyer** la fait repartir ;
  **Abandonner** la retire du téléphone sans l'envoyer.

Ne désinstallez pas l'application tant que des saisies sont en attente.

### 4.3 Magasinier

L'accueil montre le stock du magasin, les articles sous le seuil, l'alerte
des stocks négatifs, les raccourcis (**Sortie rapide**, **Réception**,
**Inventaire tournant**) et l'inventaire en cours.

<figure class="paire"><img src="images/mobile/a1_magasinier.png"><img src="images/mobile/e5_sortie.png"><figcaption>Accueil du magasinier et sortie rapide.</figcaption></figure>

**Sortir du matériel** (Sortie rapide) :

1. Choisissez l'**article** (ou scannez son code-barres avec la caméra).
2. Réglez la **quantité** ; « Stock après saisie » montre ce qui restera.
3. Choisissez la **destination** (logement ou zone de pose) et le **corps
   d'état** ; l'**équipe bénéficiaire** est facultative.
4. **Valider la sortie**. Au-delà du seuil fixé dans les règles de
   validation, la sortie part en validation chez une autre personne.

**Réception** : même principe, avec la référence du bon de livraison ou du
conteneur. **Retour** et **perte ou casse** demandent un motif.

**Inventaire tournant** : pour chaque article de la zone, saisissez la
quantité comptée. En cas d'écart avec le stock attendu, choisissez une
justification (chutes de coupe, matériel au rebut, mouvement non déclaré,
comptage à refaire), puis passez à l'article suivant. L'inventaire se fait
**en ligne** : chaque comptage est enregistré aussitôt sur le serveur, qui
a figé le stock attendu à l'ouverture. S'il n'y a pas d'inventaire en cours
dans le magasin, le bouton **Ouvrir un inventaire** en démarre un ; sans
réseau, l'écran le dit et propose de réessayer.

<figure class="paire"><img src="images/mobile/e8_inventaire.png"><img src="images/mobile/e3_registre.png"><figcaption>Inventaire tournant et registre des mouvements.</figcaption></figure>

**Historique** : le registre des mouvements, filtrable. Un mouvement erroné
n'est jamais effacé : le gestionnaire de stock l'annule par un
contre-mouvement, et les deux restent visibles.

### 4.4 Gestionnaire de stock

Onglet **À valider** : les **demandes** de sortie à approuver ou refuser et
les **alertes de seuil**. Une sortie que vous avez saisie vous-même est
verrouillée : « une autre personne doit la valider ». Les écarts
d'inventaire importants passent aussi par vous.

<figure class="paire"><img src="images/mobile/a4_gestionnaire.png"><img src="images/mobile/e9_validation.png"><figcaption>Accueil du gestionnaire et validations de sorties.</figcaption></figure>

Pour **refuser** une sortie, indiquez le motif : il est obligatoire et
transmis à son auteur. Approuver demande votre code.

> Une sortie **refusée** reste déduite du stock tant qu'elle n'est pas
> annulée : pensez à l'annuler par un contre-mouvement si le matériel n'est
> pas parti.

### 4.5 Technicien

L'accueil présente **la fiche de route du jour** (étapes à faire, en cours,
terminées), les raccourcis **Pointage rapide** et **Déclarer un blocage**, et
les prochaines étapes.

<figure class="paire"><img src="images/mobile/a2_technicien.png"><img src="images/mobile/e12_etape.png"><figcaption>Fiche de route du technicien et détail d'une étape.</figcaption></figure>

Sur une étape :

1. Lancez le **pointage** (le chronomètre peut être mis en pause).
2. Faites avancer le **métré** (+1, +2 ou « Solde total »).
3. Cochez les **contrôles de sécurité** de la gamme.
4. **Déclarer l'étape terminée** : le bouton s'active quand le métré est
   atteint et tous les contrôles cochés. L'étape part au contrôle du chef.

**Déclarer un blocage** : choisissez le motif dans la liste tenue au bureau
(par exemple manque de matériel, attente de décision du client,
intempéries, défaut technique à reprendre, accès au logement impossible).
Un motif de manque de matériel demande de désigner l'article manquant.
Ajoutez si besoin une observation, puis **Transmettre l'alerte de
blocage**.

<figure class="mobile"><img src="images/mobile/e13_blocage.png"><figcaption>Déclaration d'un blocage.</figcaption></figure>

### 4.6 Chef de chantier

L'accueil **À valider en priorité** regroupe les **sorties à valider** et les
**étapes à contrôler**, puis le stock du magasin, la fiche de route et les
blocages en cours.

<figure class="paire"><img src="images/mobile/a3_chef.png"><img src="images/mobile/e14_controles.png"><figcaption>Accueil du chef de chantier et contrôle des étapes déclarées.</figcaption></figure>

- **Contrôles et réception** : pour chaque étape déclarée terminée, vérifiez
  le métré et les contrôles cochés, puis **Valider** ou **Refuser** (avec un
  motif). Une étape validée fait progresser l'avancement et prévient
  l'acquéreur.
- **Réaffecter** une étape à un autre technicien : la réaffectation reste
  tracée.
- Quand un chef déclare une étape **pour le compte d'un technicien**, elle
  apparaît comme faite par délégation dans l'historique de l'étape.

<figure class="paire"><img src="images/mobile/e15_reaffectation.png"><img src="images/mobile/e16_journal.png"><figcaption>Réaffectation d'une étape et journal.</figcaption></figure>

### 4.7 Responsable technique

Mêmes contrôles que le chef de chantier (onglet **À valider**), avec une vue
sur les fiches de route. La configuration (gammes, paramètres, règles) se
fait sur le poste de pilotage web.

<figure class="mobile"><img src="images/mobile/a5_responsable.png"><figcaption>Accueil du responsable technique.</figcaption></figure>

### 4.8 Profil

L'onglet **Profil** affiche votre compte et votre téléphone, et permet de
changer la **langue** (français, anglais, italien) et le **thème** (clair ou
sombre), ainsi que de se déconnecter ou de retirer le compte du téléphone.

La ligne **Aide et prise en main** rouvre la **visite guidée**, proposée à
votre première utilisation, et vos **premières missions** à cocher. Aucune
mission ne modifie les données. Chaque compte garde sa propre progression
sur le téléphone.

<figure class="paire"><img src="images/mobile/profil.png"><img src="images/mobile/profil_it_sombre.png"><figcaption>Profil, en français (thème clair) et en italien (thème sombre).</figcaption></figure>

## 5. Questions fréquentes

**Je me suis trompé dans une saisie de stock.**
Prévenez le gestionnaire de stock : il l'annule par un contre-mouvement. Le
mouvement d'origine et son annulation restent visibles tous les deux.

**Ma sortie n'apparaît pas dans le stock du bureau.**
Regardez le bandeau de synchronisation du téléphone : la saisie attend
peut-être le réseau. Elle part toute seule dès qu'il revient.

**Je ne peux pas valider une sortie ou une étape.**
Vous l'avez saisie vous-même : une autre personne doit la valider.

**Mon téléphone a été perdu.**
Prévenez l'administrateur : il le révoque dans Administration › Appareils.
Rien de ce qui a déjà été synchronisé n'est perdu.

**J'ai oublié mon PIN ou mon mot de passe.**
Voyez l'administrateur du chantier.

**Je ne vois pas un écran dont j'ai besoin.**
L'administrateur peut l'ouvrir à votre rôle dans la matrice des droits.

**Une étape est bloquée : comment la débloquer ?**
Quand la cause est réglée (le matériel est arrivé, l'accès est rouvert), la
personne qui travaille sur l'étape l'ouvre dans l'application mobile et
appuie sur **Lever le blocage** : le technicien ou le chef de chantier. L'étape reprend où elle s'était arrêtée
(« En cours » si un technicien y est affecté, sinon « À faire ») et la levée
est inscrite à son historique. Le poste de pilotage web montre les blocages
mais ne les lève pas.

**Un téléphone révoqué peut-il être réactivé ?**
Non. La révocation est définitive pour ce téléphone et ce compte : à la
connexion suivante, le téléphone efface ses données locales et le serveur le
refuse. Si le téléphone est retrouvé, il peut servir à un autre compte
(nouvel enrôlement à la première connexion). Pour la même personne, il faut
un autre téléphone. Rien de ce qui avait été synchronisé n'est perdu.

**Les tableaux de bord sont-ils cliquables partout ?**
Pas partout. Sont cliquables : les chiffres clés (ils ouvrent la liste
filtrée correspondante), les paliers du parcours des étapes et les
« Logements à suivre », à condition que votre rôle ait accès à l'écran visé.
Les graphiques (courbe de progression, barres par zone, radar par corps
d'état, diagramme de Venn, niveaux de stock) sont dynamiques (survol, détail,
vue en tableau) mais ne mènent nulle part : ils résument, la liste détaillée
est derrière les chiffres clés.

## 6. Qui fait quoi

Répartition tirée du cahier des charges (profils de chaque exigence) et des
cas d'utilisation. Une règle vaut pour tous : **personne ne valide ce qu'il
a lui-même saisi** (séparation des tâches).

### Poste de pilotage web

| Profil | Ce qu'il fait | Ce qu'il doit faire | Ce qu'il ne fait pas |
| --- | --- | --- | --- |
| Administrateur | crée les comptes nominatifs et leur donne un rôle ; compose les équipes (sans l'affectation du travail) ; règle les écrans de chaque rôle ; supervise et révoque les téléphones ; lit le journal d'audit ; règle l'application ; importe les données de départ (CSV) ; suit les accès et l'usage du pilote depuis son tableau de bord ; tient magasins, catalogue et structure du chantier | un compte par personne, jamais de compte partagé ; révoquer tout téléphone perdu ; saisir un nouveau mot de passe quand on le lui demande | n'accède ni aux écrans ni aux données métier (stock, inventaires, avancement, fiches de route, tableaux de bord métier) : il gère les accès, pas le métier (cahier § 5.1, matrice 5.2) ; la matrice des droits peut les lui ouvrir au besoin |
| Direction | consulte l'avancement global, le détail par corps d'état, le journal d'exécution, le stock et ses alertes ; reçoit le rapport hebdomadaire et les alertes restées sans réponse | — | ne modifie rien |
| Responsable technique | tient la structure (chantier, zones, logements), les corps d'état, les gammes (et les publie), les paramètres et les règles de validation ; valide ou refuse les sorties de stock en attente et les écarts d'inventaire, au bureau comme sur son téléphone ; suit retards et blocages ; lit le rapport hebdomadaire | publier une gamme complète (poids à 100 %) avant de lancer les logements d'un type ; motiver chaque refus de sortie | ne gère ni les comptes, ni les droits, ni le catalogue, ni les magasins ; ne saisit pas de mouvement de stock ni de seuil |
| Commercial | consulte l'avancement simplifié de chaque logement | — | ne modifie rien, ne voit ni le stock ni les équipes |
| Acquéreur | suit l'avancement de son logement et en reçoit les nouvelles | — | ne voit aucun autre logement |

### Application mobile

| Profil | Ce qu'il fait | Ce qu'il doit faire | Ce qu'il ne fait pas |
| --- | --- | --- | --- |
| Magasinier | enregistre réceptions, sorties vers un logement, retours, pertes et casses ; compte l'inventaire ; consulte le stock même sans réseau | donner un motif pour une perte ou une casse ; laisser le téléphone synchroniser | ne valide pas ses propres sorties ni les écarts d'inventaire ; ne gère pas le catalogue |
| Gestionnaire de stock | fixe les seuils d'alerte ; consulte l'historique ; exporte le stock ; valide les écarts d'inventaire ; annule une erreur par contre-mouvement (bouton prévu avec le branchement du stock) | répondre aux alertes de seuil (sinon la direction est prévenue) | ne valide pas ce qu'il a saisi lui-même |
| Technicien | suit sa fiche de route ; coche les étapes terminées ; déclare une étape bloquée (avec motif) ; ajoute commentaires et photos ; clôture sa fiche | donner le motif de tout blocage ; lever le blocage quand la cause est réglée | ne valide pas les étapes à contrôle |
| Chef de chantier | compose les équipes sur le poste de pilotage (écran Équipes) ; affecte les étapes aux techniciens ; valide ou rejette les étapes à contrôle ; valide les sorties importantes ; suit blocages et retards ; peut déclarer pour le compte d'un technicien | motiver tout rejet | ne valide pas une étape ou une sortie qu'il a déclarée lui-même ; ne valide pas les écarts d'inventaire (responsable technique, gestionnaire de stock) |
| Responsable technique | mêmes validations que le chef de chantier sur mobile, plus les écarts d'inventaire ; l'accueil « Décisions de stock » mène aux sorties et aux écarts en attente | — | ne lève pas un blocage (c'est le geste de ceux qui exécutent l'étape) ; ne valide pas ce qu'il a saisi |

### Comptes, base de données, équipes et transferts

- **Qui crée et attribue les comptes ?** L'administrateur, seul : il crée
  chaque compte, lui donne un rôle et saisit son mot de passe de départ
  (12 caractères au moins). Chaque création ou modification est inscrite au
  journal d'audit.
- **Qui a accès à la base de données ?** Personne ne la modifie directement
  dans l'usage normal : tout passe par l'application, qui contrôle les droits
  à chaque demande. Le serveur s'y connecte avec un rôle qui ne peut pas
  réécrire les journaux (mouvements de stock, exécution des étapes, audit) :
  une erreur se corrige par une nouvelle écriture visible, jamais en effaçant.
  L'administrateur dispose en plus d'une administration technique (lecture
  des tables) ; l'installation de la base relève de l'hébergeur ou du service
  informatique (guide d'administration).
- **Qui répartit les membres des équipes ?** Le cahier confie la gestion des
  équipes et le rattachement des techniciens à l'administrateur et au chef de
  chantier ; l'affectation des étapes aux techniciens revient au chef de
  chantier et au responsable technique. C'est ce que fait l'écran Équipes
  du web : l'administrateur et le chef de chantier composent les équipes ;
  le responsable technique et le chef de chantier affectent les étapes.
- **Qui fait les transferts entre magasins ?** Personne dans cette version :
  le pilote ne compte qu'un magasin, et le cahier reporte les transferts à
  une phase ultérieure. Une erreur de saisie se corrige par contre-mouvement
  (gestionnaire de stock), sans jamais effacer le mouvement d'origine.
