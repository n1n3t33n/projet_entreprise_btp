/*
  Contenu du tutoriel, rôle par rôle.

  Chaque rôle reçoit 5 à 8 étapes et quelques missions, choisies d'après le
  tableau des profils du cahier des charges : on ne montre que ce qui lui sert.

  Deux règles à respecter en modifiant ce fichier :
  - une mission ne demande jamais d'enregistrer une donnée « pour essayer ». Les
    registres sont immuables (RG-A5) : un faux mouvement y resterait ;
  - une étape dont l'écran est fermé au rôle (matrice des droits) est retirée
    d'elle-même, voir `parcoursAccessible`.
*/

import type { Role } from '@/app/role-context'
import type { IdEcran } from '@/config/navigation'
import type { EtapeVisite, ParcoursRole } from '@/features/tutoriel/types/domaine'
import { tr } from '@/i18n/tr'

const MENU: EtapeVisite = {
  id: 'menu',
  titre: tr('Votre menu'),
  texte: tr(
    'Il ne montre que les écrans ouverts à votre rôle. Sur un petit écran, il s’ouvre en haut à gauche.',
  ),
  repere: 'menu',
}

const AFFICHAGE: EtapeVisite = {
  id: 'affichage',
  titre: tr('Langue et apparence'),
  texte: tr(
    'Passez du français à l’anglais ou à l’italien, et choisissez un affichage clair ou sombre. Sur téléphone, ces choix sont dans le menu.',
  ),
  repere: 'affichage',
}

const AIDE: EtapeVisite = {
  id: 'aide',
  titre: tr('L’aide reste ici'),
  texte: tr(
    'Ce bouton rouvre la visite quand vous voulez et garde la liste de vos premières missions.',
  ),
  repere: 'aide',
}

function bienvenue(texte: string): EtapeVisite {
  return { id: 'bienvenue', titre: tr('Bienvenue sur ChantierSync'), texte }
}

const PARCOURS: Record<Role, ParcoursRole> = {
  direction: {
    etapes: [
      bienvenue(
        tr(
          'En une minute, voyons où lire l’état du chantier. Vous consultez tout sans risque : votre rôle ne modifie rien.',
        ),
      ),
      MENU,
      {
        id: 'avancement-global',
        titre: tr('Où en est le chantier'),
        texte: tr(
          'En vert, le travail contrôlé et validé. En bleu clair, le travail déclaré qui attend encore un contrôle.',
        ),
        lieu: { ecran: 'tableau-de-bord' },
        repere: 'avancement-global',
      },
      {
        id: 'chiffres-cles',
        titre: tr('Les chiffres à surveiller'),
        texte: tr('Retards et blocages : touchez un chiffre pour voir les logements concernés.'),
        lieu: { ecran: 'tableau-de-bord' },
        repere: 'chiffres-cles',
      },
      {
        id: 'suivi-logements',
        titre: tr('Logement par logement'),
        texte: tr(
          'Filtrez par zone ou par numéro, puis ouvrez un logement pour voir toutes ses étapes.',
        ),
        lieu: { ecran: 'avancement' },
        repere: 'vues-avancement',
      },
      {
        id: 'journal',
        titre: tr('Qui a fait quoi, et quand'),
        texte: tr(
          'Chaque changement d’étape est inscrit ici pour toujours. Les filtres retrouvent une personne, une zone ou une période.',
        ),
        lieu: { ecran: 'journal' },
        repere: 'filtres-journal',
      },
      {
        id: 'stock',
        titre: tr('L’état du magasin'),
        texte: tr('Repérez d’un coup d’œil les articles à surveiller et ceux qui manquent.'),
        lieu: { ecran: 'stock' },
        repere: 'chiffres-cles',
      },
      AIDE,
    ],
    missions: [
      {
        id: 'voir-retards',
        titre: tr('Trouver les logements en retard'),
        aide: tr('Au tableau de bord, touchez le chiffre « Étapes en retard ».'),
        lieu: { ecran: 'tableau-de-bord' },
      },
      {
        id: 'ouvrir-logement',
        titre: tr('Ouvrir la fiche d’un logement'),
        aide: tr('Choisissez une ligne du suivi pour voir ses étapes et leurs dates.'),
        lieu: { ecran: 'avancement' },
      },
      {
        id: 'filtrer-journal',
        titre: tr('Filtrer le journal sur une zone'),
        aide: tr('Choisissez une zone : seules ses lignes restent affichées.'),
        lieu: { ecran: 'journal' },
      },
      {
        id: 'articles-rupture',
        titre: tr('Repérer les articles en rupture'),
        aide: tr('Touchez le chiffre « En rupture » en haut de l’écran Stock.'),
        lieu: { ecran: 'stock' },
      },
    ],
  },

  responsable_technique: {
    etapes: [
      bienvenue(
        tr(
          'En deux minutes, voyons où contrôler les étapes, suivre le stock et répartir le travail.',
        ),
      ),
      MENU,
      {
        id: 'chiffres-cles',
        titre: tr('Vos priorités du jour'),
        texte: tr(
          'Étapes à contrôler, en retard ou bloquées : chaque chiffre ouvre la liste correspondante.',
        ),
        lieu: { ecran: 'tableau-de-bord' },
        repere: 'chiffres-cles',
      },
      {
        id: 'a-valider',
        titre: tr('Contrôler une étape'),
        texte: tr(
          'Les étapes déclarées terminées attendent ici. « Examiner » permet de valider, ou de rejeter avec un motif.',
        ),
        lieu: { ecran: 'avancement', section: 'a-valider' },
        repere: 'vues-avancement',
      },
      {
        id: 'sorties-a-valider',
        titre: tr('Valider les sorties du magasin'),
        texte: tr(
          'Une sortie au-delà d’une règle de validation attend votre accord. Celui qui l’a saisie ne peut pas la valider lui-même.',
        ),
        lieu: { ecran: 'stock', section: 'a-valider' },
        repere: 'vues-stock',
      },
      {
        id: 'gammes',
        titre: tr('La recette de chaque logement'),
        texte: tr(
          'Une gamme liste les étapes d’un type de logement et le poids de chacune. Le total doit faire 100 %.',
        ),
        lieu: { ecran: 'gammes' },
        repere: 'contenu',
      },
      {
        id: 'affectation',
        titre: tr('Répartir le travail'),
        texte: tr(
          'Confiez des étapes à un technicien : elles apparaissent sur sa fiche de route, sur son téléphone.',
        ),
        lieu: { ecran: 'equipes', section: 'affectation' },
        repere: 'contenu',
      },
      AIDE,
    ],
    missions: [
      {
        id: 'examiner-etape',
        titre: tr('Examiner une étape à valider'),
        aide: tr('Ouvrez une étape et lisez son historique avant de décider.'),
        lieu: { ecran: 'avancement', section: 'a-valider' },
      },
      {
        id: 'historique-article',
        titre: tr('Lire l’historique d’un article'),
        aide: tr('Touchez « Voir » sur un article pour retrouver tous ses mouvements.'),
        lieu: { ecran: 'stock' },
      },
      {
        id: 'verifier-gamme',
        titre: tr('Vérifier le total d’une gamme'),
        aide: tr('Ouvrez une gamme : le total des poids doit faire 100 %.'),
        lieu: { ecran: 'gammes' },
      },
      {
        id: 'charge-technicien',
        titre: tr('Voir le travail confié à un technicien'),
        aide: tr('Choisissez un membre pour lire ses affectations en cours.'),
        lieu: { ecran: 'equipes', section: 'affectation' },
      },
      {
        id: 'regles-validation',
        titre: tr('Lire les règles de validation'),
        aide: tr('Elles disent à partir de quel seuil une sortie demande un accord.'),
        lieu: { ecran: 'parametrage', section: 'regles' },
      },
    ],
  },

  administrateur: {
    etapes: [
      bienvenue(
        tr(
          'En deux minutes, voyons où gérer les comptes, les droits, les téléphones et les réglages.',
        ),
      ),
      MENU,
      {
        id: 'comptes',
        titre: tr('Un compte par personne'),
        texte: tr(
          'Créez, modifiez ou désactivez un compte. Son rôle et son périmètre décident de ce qu’il voit.',
        ),
        lieu: { ecran: 'administration', section: 'comptes' },
        repere: 'contenu',
      },
      {
        id: 'droits',
        titre: tr('Qui voit quel écran'),
        texte: tr(
          'Cochez une case pour ouvrir un écran à un rôle. Le menu des personnes concernées suit aussitôt.',
        ),
        lieu: { ecran: 'administration', section: 'droits' },
        repere: 'contenu',
      },
      {
        id: 'appareils',
        titre: tr('Les téléphones du chantier'),
        texte: tr(
          'Un téléphone perdu ou volé ? Révoquez-le ici : il ne pourra plus rien envoyer ni recevoir.',
        ),
        lieu: { ecran: 'administration', section: 'appareils' },
        repere: 'contenu',
      },
      {
        id: 'reglages',
        titre: tr('Les réglages communs'),
        texte: tr(
          'Ces valeurs valent pour tout le monde. « Rétablir » revient toujours à la valeur d’origine.',
        ),
        lieu: { ecran: 'administration', section: 'reglages' },
        repere: 'contenu',
      },
      {
        id: 'regles',
        titre: tr('Ce qui demande un accord'),
        texte: tr(
          'Ces règles fixent les opérations à faire valider par une autre personne, et à partir de quel seuil.',
        ),
        lieu: { ecran: 'parametrage', section: 'regles' },
        repere: 'contenu',
      },
      AIDE,
    ],
    missions: [
      {
        id: 'trouver-compte',
        titre: tr('Retrouver un compte et son périmètre'),
        aide: tr('Ouvrez un compte pour lire son rôle et le chantier auquel il a accès.'),
        lieu: { ecran: 'administration', section: 'comptes' },
      },
      {
        id: 'lire-matrice',
        titre: tr('Lire les écrans ouverts à la direction'),
        aide: tr('Suivez la colonne « Direction » de la matrice des droits.'),
        lieu: { ecran: 'administration', section: 'droits' },
      },
      {
        id: 'derniere-synchro',
        titre: tr('Trouver un téléphone à relancer'),
        aide: tr('Cherchez celui dont la dernière synchronisation est la plus ancienne.'),
        lieu: { ecran: 'administration', section: 'appareils' },
      },
      {
        id: 'lire-audit',
        titre: tr('Consulter le journal d’audit'),
        aide: tr('Chaque action d’administration y est inscrite avec son auteur.'),
        lieu: { ecran: 'administration', section: 'audit' },
      },
    ],
  },

  commercial: {
    etapes: [
      bienvenue(
        tr('En une minute, voyons comment renseigner un client sur l’avancement de son logement.'),
      ),
      {
        id: 'avancement-global',
        titre: tr('Validé ou seulement déclaré'),
        texte: tr(
          'Annoncez plutôt la part validée, en vert : elle a été contrôlée. La part déclarée peut encore changer.',
        ),
        lieu: { ecran: 'avancement' },
        repere: 'avancement-global',
      },
      {
        id: 'suivi-logements',
        titre: tr('Trouver un logement'),
        texte: tr('Cherchez-le par son numéro ou sa zone, puis ouvrez-le pour voir ses étapes.'),
        lieu: { ecran: 'avancement' },
        repere: 'vues-avancement',
      },
      AFFICHAGE,
      AIDE,
    ],
    missions: [
      {
        id: 'chercher-logement',
        titre: tr('Retrouver un logement par son numéro'),
        aide: tr('Tapez par exemple A01 dans le champ de recherche.'),
        lieu: { ecran: 'avancement' },
      },
      {
        id: 'ouvrir-logement',
        titre: tr('Ouvrir la fiche d’un logement'),
        aide: tr('Choisissez une ligne du suivi pour voir ses étapes et leurs dates.'),
        lieu: { ecran: 'avancement' },
      },
      {
        id: 'logements-en-retard',
        titre: tr('Lister les logements en retard'),
        aide: tr('Touchez le chiffre « Étapes en retard ».'),
        lieu: { ecran: 'avancement' },
      },
    ],
  },

  chef_chantier: {
    etapes: [
      bienvenue(
        tr(
          'Sur le poste de pilotage, vous composez les équipes et répartissez le travail. Le reste se fait sur votre téléphone.',
        ),
      ),
      MENU,
      {
        id: 'composition',
        titre: tr('Composer les équipes'),
        texte: tr(
          'Ajoutez une personne, nommez le chef d’équipe ou retirez quelqu’un : l’historique de l’équipe est gardé.',
        ),
        lieu: { ecran: 'equipes', section: 'membres' },
        repere: 'contenu',
      },
      {
        id: 'affectation',
        titre: tr('Répartir le travail'),
        texte: tr(
          'Confiez des étapes à un membre : elles apparaissent sur sa fiche de route, sur son téléphone.',
        ),
        lieu: { ecran: 'equipes', section: 'affectation' },
        repere: 'contenu',
      },
      AFFICHAGE,
      AIDE,
    ],
    missions: [
      {
        id: 'lire-equipe',
        titre: tr('Lire la composition d’une équipe'),
        aide: tr('Choisissez une équipe : ses membres en cours s’affichent en premier.'),
        lieu: { ecran: 'equipes', section: 'membres' },
      },
      {
        id: 'charge-technicien',
        titre: tr('Voir le travail confié à un technicien'),
        aide: tr('Choisissez un membre pour lire ses affectations en cours.'),
        lieu: { ecran: 'equipes', section: 'affectation' },
      },
    ],
  },

  acquereur: {
    etapes: [
      bienvenue(tr('En une minute, voyons comment suivre la construction de votre logement.')),
      {
        id: 'mon-avancement',
        titre: tr('Où en est votre logement'),
        texte: tr(
          'La part validée a été contrôlée sur place. La date de livraison prévue est indiquée au-dessus.',
        ),
        lieu: { ecran: 'espace-acquereur' },
        repere: 'avancement-global',
      },
      {
        id: 'mes-etapes',
        titre: tr('Étape par étape'),
        texte: tr(
          'Chaque grande étape affiche son état et la date à laquelle elle a été franchie.',
        ),
        lieu: { ecran: 'espace-acquereur' },
        repere: 'etapes-logement',
      },
      AFFICHAGE,
      AIDE,
    ],
    missions: [
      {
        id: 'lire-livraison',
        titre: tr('Trouver la date de livraison prévue'),
        aide: tr('Elle est écrite sous « Avancement global ».'),
        lieu: { ecran: 'espace-acquereur' },
      },
      {
        id: 'derniere-etape',
        titre: tr('Trouver la dernière étape franchie'),
        aide: tr('Regardez la colonne « Franchie le ».'),
        lieu: { ecran: 'espace-acquereur' },
      },
    ],
  },
}

export function parcoursPourRole(role: Role): ParcoursRole {
  return PARCOURS[role]
}

/**
 * Parcours réduit aux écrans réellement ouverts au rôle. L'administrateur peut
 * changer la matrice des droits : la visite ne doit jamais mener à un écran fermé.
 */
export function parcoursAccessible(
  role: Role,
  estOuvert: (ecran: IdEcran) => boolean,
): ParcoursRole {
  const { etapes, missions } = parcoursPourRole(role)
  return {
    etapes: etapes.filter((etape) => !etape.lieu || estOuvert(etape.lieu.ecran)),
    missions: missions.filter((mission) => estOuvert(mission.lieu.ecran)),
  }
}
