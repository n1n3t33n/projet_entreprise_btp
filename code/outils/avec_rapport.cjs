/*
  Lance une commande de test puis régénère le rapport de tests
  (outils/rapport_tests.py), que la commande réussisse ou non.

  Utilisé par les scripts npm du web :
    "test":     "node ../../outils/avec_rapport.cjs vitest run …"
    "test:e2e": "node ../../outils/avec_rapport.cjs playwright test"

  Le code de sortie rendu est celui de la commande de test : un échec de test
  reste un échec. Si aucun Python n'est trouvé, le rapport n'est pas régénéré
  et un avertissement l'indique (jamais en silence).
*/
const { spawnSync } = require('node:child_process')
const { existsSync } = require('node:fs')
const path = require('node:path')

const OUTILS = __dirname
const SCRIPT_RAPPORT = path.join(OUTILS, 'rapport_tests.py')

/** Interpréteurs Python essayés dans l'ordre : variable PYTHON, venv du dépôt, PATH. */
function interpretesPython() {
  const venv =
    process.platform === 'win32'
      ? path.join(OUTILS, '..', 'venv', 'Scripts', 'python.exe')
      : path.join(OUTILS, '..', 'venv', 'bin', 'python')
  return [process.env.PYTHON, existsSync(venv) ? venv : null, 'python', 'python3', 'py'].filter(Boolean)
}

function regenererRapport() {
  for (const python of interpretesPython()) {
    const resultat = spawnSync(python, [SCRIPT_RAPPORT], { stdio: 'inherit' })
    if (!resultat.error && resultat.status === 0) return
  }
  console.warn('Avertissement : rapport de tests non régénéré (aucun Python utilisable trouvé).')
}

const [commande, ...argumentsCommande] = process.argv.slice(2)
if (!commande) {
  console.error('Usage : node avec_rapport.cjs <commande> [arguments…]')
  process.exit(2)
}
const essai = spawnSync(commande, argumentsCommande, { stdio: 'inherit', shell: true })
regenererRapport()
process.exit(essai.status ?? 1)
