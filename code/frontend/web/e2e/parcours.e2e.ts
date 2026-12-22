import { expect, test } from '@playwright/test'
import { MOT_DE_PASSE_DEMONSTRATION } from '../src/lib/mocks/auth-grand-bassam'
import { COMPTE_TERRAIN, COMPTES, seConnecter } from './aide'

test.describe('connexion', () => {
  test('un mauvais mot de passe est refusé sans quitter l’écran', async ({ page }) => {
    await page.goto('/connexion')
    await page.getByLabel('Identifiant').fill(COMPTES.direction)
    await page.getByLabel('Mot de passe').fill('mot-de-passe-faux')
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page).toHaveURL(/\/connexion/)
  })

  test('un compte de terrain est renvoyé vers l’application mobile', async ({ page }) => {
    await page.goto('/connexion')
    await page.getByLabel('Identifiant').fill(COMPTE_TERRAIN)
    await page.getByLabel('Mot de passe').fill(MOT_DE_PASSE_DEMONSTRATION)
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page.getByRole('alert')).toContainText('application mobile')
    await expect(page).toHaveURL(/\/connexion/)
  })

  test('une session refusée par le serveur ramène à la connexion, avec une explication', async ({
    page,
  }) => {
    await seConnecter(page, COMPTES.direction)
    // Le jeton de l'onglet n'est plus reconnu (session expirée côté serveur).
    await page.evaluate(() => {
      const cle = 'chantiersync.session'
      const session = JSON.parse(window.sessionStorage.getItem(cle) ?? '{}') as {
        jeton?: string
      }
      window.sessionStorage.setItem(cle, JSON.stringify({ ...session, jeton: 'JETON-PERIME-1' }))
    })
    // Les requêtes de l'écran, relancées au rechargement, sont refusées.
    await page.reload()
    await expect(page).toHaveURL(/\/connexion/)
    await expect(page.getByRole('status')).toContainText('session a pris fin')
  })

  test('une page protégée renvoie vers la connexion', async ({ page }) => {
    await page.goto('/stock')
    await expect(page).toHaveURL(/\/connexion/)
  })

  test('un compte valide ouvre le poste de pilotage', async ({ page }) => {
    await seConnecter(page, COMPTES.direction)
    await expect(page.getByRole('navigation').first()).toBeVisible()
  })
})

test.describe('sous-sections', () => {
  test('l’adresse ouvre la sous-section et l’onglet la reflète', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/stock/arborescence')
    await expect(page.getByRole('tab', { name: 'Magasins & familles' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    await page.getByRole('tab', { name: 'Articles' }).click()
    await expect(page).toHaveURL(/\/stock$/)
    await expect(page.getByRole('tab', { name: 'Articles' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  test('une sous-section inconnue retombe sur la vue par défaut', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/stock/inexistante')
    await expect(page.getByRole('tab', { name: 'Articles' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  test('le menu déplie et replie les sous-sections, et retient le choix', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/stock')
    const menu = page.getByRole('navigation', { name: 'Navigation principale' })
    const lienCatalogue = menu.getByRole('link', { name: 'Catalogue' })

    // Écran fermé : replié par défaut, le chevron le déplie sans changer de page.
    await expect(lienCatalogue).toHaveCount(0)
    await menu.getByRole('button', { name: 'Déplier les sous-sections : Référentiels' }).click()
    await expect(lienCatalogue).toBeVisible()
    await expect(page).toHaveURL(/\/stock$/)

    // Écran ouvert : déplié par défaut, il se replie à la demande.
    await menu.getByRole('button', { name: 'Replier les sous-sections : Stock' }).click()
    await expect(menu.getByRole('link', { name: 'Magasins & familles' })).toHaveCount(0)

    // Le choix survit au rechargement de la page.
    await page.reload()
    await expect(lienCatalogue).toBeVisible()
    await expect(menu.getByRole('link', { name: 'Magasins & familles' })).toHaveCount(0)
  })
})

test.describe('stock : sorties à valider', () => {
  test('le responsable technique décide d’une sortie saisie par un autre', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/stock')
    // Il valide les sorties mais ne les saisit pas (EF-STK-09).
    await expect(page.getByRole('button', { name: 'Nouvelle entrée' })).toHaveCount(0)

    await page.getByRole('tab', { name: 'Sorties à valider' }).click()
    await expect(page).toHaveURL(/\/stock\/a-valider$/)
    const ligne = page.getByRole('row').filter({ hasText: 'Magasinier (démonstration)' })
    await ligne.getByRole('button', { name: 'Examiner' }).click()

    // Un refus exige un motif : la décision n'est pas envoyée sans lui.
    const modale = page.getByRole('dialog')
    await modale.getByRole('button', { name: 'Refuser' }).click()
    await expect(modale.getByText('Indiquez le motif du refus.')).toBeVisible()

    await modale.getByRole('button', { name: 'Valider la sortie' }).click()
    await expect(page.getByText('Sortie validée')).toBeVisible()
    await expect(page.getByText('Aucune sortie en attente de validation.')).toBeVisible()
  })

  test('la direction ne voit pas la file des sorties à valider', async ({ page }) => {
    await seConnecter(page, COMPTES.direction)
    await page.goto('/stock/a-valider')
    await expect(page.getByRole('tab', { name: 'Sorties à valider' })).toHaveCount(0)
    await expect(page.getByRole('tab', { name: 'Articles' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })
})

test.describe('chiffres clés', () => {
  test('un chiffre clé ouvre sa liste filtrée', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/avancement')
    const avant = page.url()
    const kpi = page.locator('main a[href*="?"]').first()
    await expect(kpi).toBeVisible()
    await kpi.click()
    await expect(page).not.toHaveURL(avant)
    await expect(page).toHaveURL(/\?/)
  })
})

test.describe('réglages de l’application', () => {
  test('l’administrateur change un réglage, il s’applique, puis il le rétablit', async ({
    page,
  }) => {
    await seConnecter(page, COMPTES.administrateur)
    await page.goto('/administration/reglages')
    const champ = page.getByLabel('Lignes par page dans les listes')
    await expect(champ).toHaveValue('12')

    // Hors bornes : refusé sur place, rien n'est enregistré.
    await champ.fill('3')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('La valeur minimale est 5.')).toBeVisible()

    await champ.fill('5')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('Réglage enregistré')).toBeVisible()

    // La modification est tracée au journal d'audit.
    await page.getByRole('tab', { name: "Journal d'audit" }).click()
    await expect(page.getByText("Modification d'un réglage", { exact: true }).first()).toBeVisible()

    // Les listes suivent aussitôt. On passe par le menu : recharger la page
    // remettrait les données de démonstration à zéro.
    await page.getByRole('navigation').getByRole('link', { name: 'Référentiels' }).click()
    await expect(page.locator('main table tbody tr')).toHaveCount(5)

    await page.getByRole('navigation').getByRole('link', { name: 'Administration' }).click()
    await page.getByRole('tab', { name: 'Réglages' }).click()
    await page.getByRole('button', { name: 'Rétablir' }).click()
    await expect(page.getByLabel('Lignes par page dans les listes')).toHaveValue('12')
  })
})

test.describe('petit écran (360 px)', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('le menu s’ouvre par-dessus la page puis se referme au choix d’un écran', async ({
    page,
  }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    const menu = page.getByRole('dialog', { name: 'Navigation principale' })
    await expect(menu).toBeHidden()

    await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
    await expect(menu).toBeVisible()
    await menu.getByRole('link', { name: 'Stock' }).click()
    await expect(page).toHaveURL(/\/stock$/)
    await expect(menu).toBeHidden()
  })

  const ADRESSES_PAR_COMPTE = {
    [COMPTES.responsableTechnique]: [
      '/tableau-de-bord',
      '/avancement',
      '/avancement/a-valider',
      '/journal',
      '/stock',
      '/stock/arborescence',
      '/referentiels',
      '/referentiels/chantiers',
      '/gammes',
      '/equipes',
      '/equipes/affectation',
      '/parametrage',
      '/parametrage/regles',
    ],
    [COMPTES.administrateur]: [
      '/tableau-de-bord',
      '/administration',
      '/administration/comptes',
      '/administration/droits',
      '/administration/appareils',
      '/administration/reglages',
      '/administration/audit',
      '/administration/import',
      '/administration/usage',
      '/equipes',
    ],
    [COMPTES.chefChantier]: ['/equipes', '/equipes/affectation'],
  }

  for (const [compte, adresses] of Object.entries(ADRESSES_PAR_COMPTE)) {
    test(`aucune page ne déborde en largeur (${compte})`, async ({ page }) => {
      // Une quinzaine de pages à la suite : le délai par défaut (30 s) ne suffit
      // pas quand toute la suite tourne en parallèle sur une machine lente.
      test.setTimeout(90_000)
      await seConnecter(page, compte)
      for (const adresse of adresses) {
        await page.goto(adresse)
        await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible()
        await page.waitForLoadState('networkidle')
        const exces = await page.evaluate(() => {
          const main = document.querySelector('main')
          return Math.max(
            document.documentElement.scrollWidth - window.innerWidth,
            main ? main.scrollWidth - main.clientWidth : 0,
          )
        })
        expect.soft(exces, adresse).toBeLessThanOrEqual(1)
      }
    })
  }
})

test.describe('stock : écarts d’inventaire (matrice 5.2)', () => {
  test('le responsable technique valide un écart compté sur le terrain', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/stock')
    await page.getByRole('tab', { name: 'Écarts d’inventaire' }).click()
    await expect(page).toHaveURL(/\/stock\/ecarts$/)
    await expect(page.getByText(/Inventaire du .* Magasin central/)).toBeVisible()

    const examiner = page.getByRole('button', { name: 'Examiner' })
    await expect(examiner).toHaveCount(6)
    await examiner.first().click()

    // Un refus renvoie la ligne au comptage : il exige un motif.
    const modale = page.getByRole('dialog')
    await modale.getByRole('button', { name: 'Refuser' }).click()
    await expect(modale.getByText('Indiquez le motif du refus.')).toBeVisible()

    await modale.getByRole('button', { name: 'Valider l’écart' }).click()
    await expect(page.getByText('Écart validé')).toBeVisible()
    await expect(examiner).toHaveCount(5)
  })

  test('la direction ne voit pas les écarts d’inventaire', async ({ page }) => {
    await seConnecter(page, COMPTES.direction)
    await page.goto('/stock/ecarts')
    await expect(page.getByRole('tab', { name: 'Écarts d’inventaire' })).toHaveCount(0)
  })
})

test.describe('avancement : contrôle et blocage (F-13)', () => {
  test('le responsable technique valide une étape, mais pas celle qu’il a déclarée', async ({
    page,
  }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/avancement/a-valider')

    // Sa propre déclaration : la séparation des tâches lui interdit de valider (RG-D11).
    const sienne = page.getByRole('row').filter({ hasText: "Koffi N'Guessan" })
    await sienne.getByRole('button', { name: 'Examiner' }).click()
    await expect(page.getByText(/vous ne pouvez pas la valider vous-même/)).toBeVisible()
    await expect(page.getByRole('button', { name: "Valider l'étape" })).toHaveCount(0)
    await page.getByRole('button', { name: 'Fermer' }).first().click()

    const autre = page
      .getByRole('row')
      .filter({ hasNotText: "Koffi N'Guessan" })
      .filter({ has: page.getByRole('button', { name: 'Examiner' }) })
      .first()
    await autre.getByRole('button', { name: 'Examiner' }).click()
    await page.getByRole('button', { name: "Valider l'étape" }).click()
    await expect(page.getByText('Étape validée')).toBeVisible()
  })

  test('un blocage « manque de matériel » exige l’article manquant (RG-A10)', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/avancement')
    await page.getByRole('button', { name: 'Détail' }).first().click()

    const tiroir = page.getByRole('dialog')
    // Une étape « à faire » ou « en cours » peut être déclarée bloquée.
    const enCours = tiroir
      .getByRole('row')
      .filter({ hasText: /À faire|En cours/ })
      .first()
    await enCours.getByRole('button', { name: 'Détail' }).click()
    await tiroir.getByRole('button', { name: 'Déclarer cette étape bloquée' }).click()
    await tiroir.getByLabel('Motif du blocage').selectOption('MANQUE_MATERIEL')
    await tiroir.getByRole('button', { name: 'Déclarer bloquée' }).click()
    await expect(tiroir.getByText('Choisir l’article manquant.')).toBeVisible()

    const article = tiroir.getByLabel('Article manquant')
    await expect(article.locator('option')).not.toHaveCount(1)
    await article.selectOption({ index: 1 })
    await tiroir.getByRole('button', { name: 'Déclarer bloquée' }).click()
    await expect(page.getByText('Étape déclarée bloquée')).toBeVisible()
  })
})

test.describe('pilotage : notifications, rapport et usage (F-15)', () => {
  test('la cloche montre les non lues, et « tout marquer lu » les solde', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    const cloche = page.getByRole('button', { name: /^Notifications \(2\)$/ })
    await expect(cloche).toBeVisible()
    await cloche.click()
    const panneau = page.getByRole('dialog', { name: 'Notifications' })
    await expect(panneau.getByText('Étape à contrôler')).toBeVisible()
    await panneau.getByRole('button', { name: 'Tout marquer lu' }).click()
    await expect(page.getByRole('button', { name: 'Notifications', exact: true })).toBeVisible()
  })

  test('la direction lit le rapport hebdomadaire et l’exporte en CSV', async ({ page }) => {
    await seConnecter(page, COMPTES.direction)
    await page.goto('/tableau-de-bord')
    await expect(page.getByText('Semaine 2026-W51', { exact: false })).toBeVisible()
    const telechargement = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Exporter (CSV)' }).click()
    expect((await telechargement).suggestedFilename()).toBe('rapport-2026-W51.csv')
  })

  test('l’administrateur suit l’usage du pilote sur la période choisie', async ({ page }) => {
    await seConnecter(page, COMPTES.administrateur)
    await page.goto('/administration/usage')
    await expect(page.getByRole('tab', { name: 'Usage du pilote' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByText('Mouvements saisis')).toBeVisible()
    await page.getByRole('button', { name: '30 jours' }).click()
    await expect(page.getByRole('cell', { name: '227' })).toBeVisible()
  })
})

test.describe('acquéreur : rattachement et lecture (F-16)', () => {
  test('l’administrateur rattache un nouveau compte à un acquéreur libre', async ({ page }) => {
    await seConnecter(page, COMPTES.administrateur)
    await page.goto('/administration/comptes')
    await page.getByRole('button', { name: 'Nouveau compte' }).click()
    const modale = page.getByRole('dialog', { name: 'Nouveau compte' })
    await modale.getByLabel('Prénom').fill('Awa')
    await modale.getByRole('textbox', { name: 'Nom (obligatoire)', exact: true }).fill('Traoré')
    await modale.getByLabel('Identifiant de connexion').fill('a.traore')
    await modale.getByLabel('Mot de passe initial').fill('Logement-B02-2026')
    await modale.getByLabel('Rôle').selectOption({ label: 'Acquéreur' })
    const acquereur = modale.getByLabel('Acquéreur rattaché')
    // Mariam Diallo a déjà un compte : seul l’acquéreur libre est proposé (RG-D10).
    await expect(acquereur.locator('option')).toHaveText([
      '— Choisir —',
      'Awa Traoré — logement B02',
    ])
    await modale.getByRole('button', { name: 'Créer le compte' }).click()
    await expect(modale.getByText("Choisir l'acquéreur de ce compte.")).toBeVisible()
    await acquereur.selectOption({ label: 'Awa Traoré — logement B02' })
    await modale.getByRole('button', { name: 'Créer le compte' }).click()
    await expect(page.getByText('Compte créé')).toBeVisible()
  })

  test('l’acquéreur marque lue une étape franchie de son logement', async ({ page }) => {
    await seConnecter(page, COMPTES.acquereur)
    await page.goto('/espace-acquereur')
    await expect(page.getByRole('button', { name: /^Notifications \(1\)$/ })).toBeVisible()
    await page.getByRole('button', { name: 'Marquer comme lue' }).click()
    await expect(page.getByRole('button', { name: 'Marquer comme lue' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Notifications', exact: true })).toBeVisible()
  })
})

test.describe('administration : tableau de bord (accès, pas métier)', () => {
  test('dès la connexion, l’administrateur voit le résumé des accès, sans donnée métier', async ({
    page,
  }) => {
    await seConnecter(page, COMPTES.administrateur)
    // Page d'accueil : le tableau de bord, premier écran ouvert à son rôle.
    await expect(page).toHaveURL(/\/tableau-de-bord$/)
    await expect(page.getByText('Accès non autorisé')).toHaveCount(0)
    await expect(page.getByText('Comptes actifs')).toBeVisible()
    await expect(page.getByText(/^Échecs de connexion \(7\sj\)$/)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Dernières actions' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Téléphones à relancer' })).toBeVisible()
    // Aucune donnée de stock ni d’avancement (cahier § 5.1, matrice 5.2).
    await expect(page.getByText(/stock critique|avancement du chantier/i)).toHaveCount(0)
    await page.getByRole('link', { name: 'Gérer les comptes' }).click()
    await expect(page).toHaveURL(/\/administration\/comptes$/)
    await expect(page.getByRole('button', { name: 'Nouveau compte' })).toBeVisible()
  })
})

test.describe('équipes : composition et affectation (F-17)', () => {
  test('le chef de chantier arrive sur Équipes, ajoute un membre et en retire un autre', async ({
    page,
  }) => {
    await seConnecter(page, COMPTES.chefChantier)
    await expect(page).toHaveURL(/\/equipes/)
    const main = page.getByRole('main')
    await main.getByLabel('Personne').selectOption({ label: 'Bakary Cissé — Carreleur' })
    await main.getByRole('button', { name: 'Ajouter', exact: true }).click()
    await expect(page.getByText('Membre ajouté')).toBeVisible()
    await expect(main.getByRole('row', { name: /Bakary Cissé/ })).toContainText('En cours')

    // Arrivé plus tôt : son retrait prend effet dès aujourd'hui.
    const ancien = main.getByRole('row', { name: /Adama Koné/ })
    await ancien.getByRole('button', { name: 'Retirer', exact: true }).click()
    await expect(page.getByText("Membre retiré de l'équipe")).toBeVisible()
    await expect(ancien).toContainText('Terminée')
    await expect(ancien.getByRole('button')).toHaveCount(0)
  })

  test('l’administrateur compose les équipes mais ne voit pas l’affectation', async ({ page }) => {
    await seConnecter(page, COMPTES.administrateur)
    await page.goto('/equipes')
    await expect(page.getByRole('tab', { name: 'Équipes et membres' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Affectation' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Nouvelle équipe' })).toBeVisible()
  })

  test('le responsable technique affecte une étape à un membre, sans composer', async ({
    page,
  }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/equipes')
    await expect(page.getByRole('button', { name: 'Nouvelle équipe' })).toHaveCount(0)
    await page.goto('/equipes/affectation')
    const main = page.getByRole('main')
    await main.getByLabel('Membre').selectOption({ label: 'Adama Koné — Maçon' })
    await main
      .getByRole('checkbox', { name: /Sélectionner la ligne/ })
      .first()
      .check()
    await main.getByRole('button', { name: 'Affecter au membre' }).click()
    await expect(page.getByText('Étapes affectées')).toBeVisible()
    await expect(main.getByRole('cell', { name: 'Ouverte' })).toBeVisible()
    // Plus aucune case cochée : on ne réaffecte pas deux fois par mégarde.
    await expect(main.getByRole('button', { name: 'Affecter au membre' })).toBeDisabled()
    await expect(main.getByRole('checkbox', { checked: true })).toHaveCount(0)
  })
})
