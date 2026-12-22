// Traductions anglaises du tutoriel de démarrage, indexées par le texte français.

export const TUTORIEL_EN: Record<string, string> = {
  // Bulle et panneau d'aide
  'Étape {n} sur {total}': 'Step {n} of {total}',
  Commencer: 'Start',
  'Passer la visite': 'Skip the tour',
  'Quitter la visite': 'Leave the tour',
  'Voir mes missions': 'See my missions',
  'Aide et prise en main': 'Help and getting started',
  'Découvrez vos écrans à votre rythme.': 'Discover your screens at your own pace.',
  'Revoir la visite guidée': 'Replay the guided tour',
  'Vos premières missions': 'Your first missions',
  '{faites} sur {total}': '{faites} of {total}',
  'Tout est fait : vous connaissez l’essentiel.': 'All done: you know the essentials.',
  'Cochez chaque mission une fois réalisée. Aucune ne modifie les données.':
    'Tick each mission once done. None of them changes any data.',
  'Y aller': 'Go there',
  'Y aller : {mission}': 'Go there: {mission}',

  // Étapes communes
  'Bienvenue sur ChantierSync': 'Welcome to ChantierSync',
  'Votre menu': 'Your menu',
  'Il ne montre que les écrans ouverts à votre rôle. Sur un petit écran, il s’ouvre en haut à gauche.':
    'It only shows the screens open to your role. On a small screen, it opens at the top left.',
  'Langue et apparence': 'Language and appearance',
  'Passez du français à l’anglais ou à l’italien, et choisissez un affichage clair ou sombre. Sur téléphone, ces choix sont dans le menu.':
    'Switch between French, English and Italian, and choose a light or dark display. On a phone, these choices are in the menu.',
  'L’aide reste ici': 'Help stays here',
  'Ce bouton rouvre la visite quand vous voulez et garde la liste de vos premières missions.':
    'This button reopens the tour whenever you like and keeps the list of your first missions.',

  // Direction
  'En une minute, voyons où lire l’état du chantier. Vous consultez tout sans risque : votre rôle ne modifie rien.':
    'In one minute, let’s see where to read the state of the site. Browse freely: your role cannot change anything.',
  'Où en est le chantier': 'Where the site stands',
  'En vert, le travail contrôlé et validé. En bleu clair, le travail déclaré qui attend encore un contrôle.':
    'In green, work that has been checked and approved. In light blue, reported work still waiting for a check.',
  'Les chiffres à surveiller': 'Figures to watch',
  'Retards et blocages : touchez un chiffre pour voir les logements concernés.':
    'Delays and blockages: select a figure to see the housing units concerned.',
  'Logement par logement': 'Unit by unit',
  'Filtrez par zone ou par numéro, puis ouvrez un logement pour voir toutes ses étapes.':
    'Filter by zone or number, then open a unit to see all its steps.',
  'Qui a fait quoi, et quand': 'Who did what, and when',
  'Chaque changement d’étape est inscrit ici pour toujours. Les filtres retrouvent une personne, une zone ou une période.':
    'Every step change is recorded here for good. Filters find a person, a zone or a period.',
  'L’état du magasin': 'The state of the store',
  'Repérez d’un coup d’œil les articles à surveiller et ceux qui manquent.':
    'Spot at a glance the items to watch and the ones that have run out.',
  'Trouver les logements en retard': 'Find the units running late',
  'Au tableau de bord, touchez le chiffre « Étapes en retard ».':
    'On the dashboard, select the figure for late steps.',
  'Ouvrir la fiche d’un logement': 'Open a housing unit',
  'Choisissez une ligne du suivi pour voir ses étapes et leurs dates.':
    'Choose a row in the list to see its steps and their dates.',
  'Filtrer le journal sur une zone': 'Filter the log by zone',
  'Choisissez une zone : seules ses lignes restent affichées.':
    'Choose a zone: only its entries stay on screen.',
  'Repérer les articles en rupture': 'Spot the items out of stock',
  'Touchez le chiffre « En rupture » en haut de l’écran Stock.':
    'Select the out-of-stock figure at the top of the Stock screen.',

  // Responsable technique
  'En deux minutes, voyons où contrôler les étapes, suivre le stock et répartir le travail.':
    'In two minutes, let’s see where to check steps, follow the stock and share out the work.',
  'Vos priorités du jour': 'Your priorities today',
  'Étapes à contrôler, en retard ou bloquées : chaque chiffre ouvre la liste correspondante.':
    'Steps to check, late or blocked: each figure opens the matching list.',
  'Contrôler une étape': 'Check a step',
  'Les étapes déclarées terminées attendent ici. « Examiner » permet de valider, ou de rejeter avec un motif.':
    'Steps reported as finished wait here. Examine one to approve it, or reject it with a reason.',
  'Valider les sorties du magasin': 'Approve store issues',
  'Une sortie au-delà d’une règle de validation attend votre accord. Celui qui l’a saisie ne peut pas la valider lui-même.':
    'An issue above a validation rule awaits your approval. Whoever entered it cannot approve it.',
  'La recette de chaque logement': 'The recipe for each housing unit',
  'Une gamme liste les étapes d’un type de logement et le poids de chacune. Le total doit faire 100 %.':
    'A work method lists the steps for a type of unit and the weight of each one. The total must be 100%.',
  'Répartir le travail': 'Share out the work',
  'Confiez des étapes à un technicien : elles apparaissent sur sa fiche de route, sur son téléphone.':
    'Assign steps to a technician: they appear on the work sheet on their phone.',
  'Examiner une étape à valider': 'Examine a step to approve',
  'Ouvrez une étape et lisez son historique avant de décider.':
    'Open a step and read its history before deciding.',
  'Lire l’historique d’un article': 'Read an item’s history',
  'Touchez « Voir » sur un article pour retrouver tous ses mouvements.':
    'Open an item to find all its movements.',
  'Vérifier le total d’une gamme': 'Check the total of a work method',
  'Ouvrez une gamme : le total des poids doit faire 100 %.':
    'Open a work method: the weights must add up to 100%.',
  'Voir le travail confié à un technicien': 'See the work assigned to a technician',
  'Choisissez un membre pour lire ses affectations en cours.':
    'Choose a member to read their current assignments.',
  'Lire les règles de validation': 'Read the approval rules',
  'Elles disent à partir de quel seuil une sortie demande un accord.':
    'They say from which threshold goods out need an approval.',

  // Administrateur
  'En deux minutes, voyons où gérer les comptes, les droits, les téléphones et les réglages.':
    'In two minutes, let’s see where to manage accounts, permissions, phones and settings.',
  'Un compte par personne': 'One account per person',
  'Créez, modifiez ou désactivez un compte. Son rôle et son périmètre décident de ce qu’il voit.':
    'Create, change or deactivate an account. Its role and scope decide what it can see.',
  'Qui voit quel écran': 'Who sees which screen',
  'Cochez une case pour ouvrir un écran à un rôle. Le menu des personnes concernées suit aussitôt.':
    'Tick a box to open a screen to a role. The menu of the people concerned follows at once.',
  'Les téléphones du chantier': 'The phones on site',
  'Un téléphone perdu ou volé ? Révoquez-le ici : il ne pourra plus rien envoyer ni recevoir.':
    'A lost or stolen phone? Revoke it here: it can no longer send or receive anything.',
  'Les réglages communs': 'Shared settings',
  'Ces valeurs valent pour tout le monde. « Rétablir » revient toujours à la valeur d’origine.':
    'These values apply to everyone. You can always go back to the original value.',
  'Ce qui demande un accord': 'What needs an approval',
  'Ces règles fixent les opérations à faire valider par une autre personne, et à partir de quel seuil.':
    'These rules set which operations another person must approve, and from which threshold.',
  'Retrouver un compte et son périmètre': 'Find an account and its scope',
  'Ouvrez un compte pour lire son rôle et le chantier auquel il a accès.':
    'Open an account to read its role and the site it can access.',
  'Lire les écrans ouverts à la direction': 'Read the screens open to management',
  'Suivez la colonne « Direction » de la matrice des droits.':
    'Follow the Management column in the permissions matrix.',
  'Trouver un téléphone à relancer': 'Find a phone to chase up',
  'Cherchez celui dont la dernière synchronisation est la plus ancienne.':
    'Look for the one with the oldest last synchronisation.',
  'Consulter le journal d’audit': 'Read the audit log',
  'Chaque action d’administration y est inscrite avec son auteur.':
    'Every administration action is recorded there with its author.',

  // Commercial
  'En une minute, voyons comment renseigner un client sur l’avancement de son logement.':
    'In one minute, let’s see how to tell a customer how their home is progressing.',
  'Validé ou seulement déclaré': 'Approved, or only reported',
  'Annoncez plutôt la part validée, en vert : elle a été contrôlée. La part déclarée peut encore changer.':
    'Quote the approved share, in green: it has been checked. The reported share can still change.',
  'Trouver un logement': 'Find a housing unit',
  'Cherchez-le par son numéro ou sa zone, puis ouvrez-le pour voir ses étapes.':
    'Search by number or zone, then open it to see its steps.',
  'Retrouver un logement par son numéro': 'Find a housing unit by its number',
  'Tapez par exemple A01 dans le champ de recherche.': 'For example, type A01 in the search field.',
  'Lister les logements en retard': 'List the units running late',
  'Touchez le chiffre « Étapes en retard ».': 'Select the figure for late steps.',

  // Acquéreur
  'En une minute, voyons comment suivre la construction de votre logement.':
    'In one minute, let’s see how to follow the construction of your home.',
  'Où en est votre logement': 'How your home is progressing',
  'La part validée a été contrôlée sur place. La date de livraison prévue est indiquée au-dessus.':
    'The approved share has been checked on site. The planned handover date is shown above it.',
  'Étape par étape': 'Step by step',
  'Chaque grande étape affiche son état et la date à laquelle elle a été franchie.':
    'Each main step shows its status and the date it was completed.',
  'Trouver la date de livraison prévue': 'Find the planned handover date',
  'Elle est écrite sous « Avancement global ».': 'It is written under the overall progress title.',
  'Trouver la dernière étape franchie': 'Find the last completed step',
  'Regardez la colonne « Franchie le ».': 'Look at the completion date column.',
  'Sur le poste de pilotage, vous composez les équipes et répartissez le travail. Le reste se fait sur votre téléphone.':
    'On the control desk, you build the teams and share out the work. Everything else happens on your phone.',
  'Composer les équipes': 'Build the teams',
  'Ajoutez une personne, nommez le chef d’équipe ou retirez quelqu’un : l’historique de l’équipe est gardé.':
    'Add someone, name the team leader or remove someone: the team history is kept.',
  'Confiez des étapes à un membre : elles apparaissent sur sa fiche de route, sur son téléphone.':
    'Give steps to a member: they appear on their route sheet, on their phone.',
  'Lire la composition d’une équipe': "Read a team's members",
  'Choisissez une équipe : ses membres en cours s’affichent en premier.':
    'Pick a team: its current members are listed first.',
}
