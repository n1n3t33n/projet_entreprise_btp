<#
.SYNOPSIS
  Lance tous les contrôles de ChantierSync et régénère le rapport de tests.

.DESCRIPTION
  Enchaîne, partie par partie, les contrôles décrits dans le guide de test
  (cadrage/guide/sources/guide-de-test.md, § 1). Un contrôle en échec
  n'arrête pas les suivants : on obtient la liste complète. À la fin :
    - code/rapports/controles.json  : statut et durée de chaque contrôle ;
    - code/rapports/index.html      : rapport complet (ouvrir dans un navigateur) ;
    - code/rapports/RAPPORT.md      : même rapport, lisible dans l'éditeur.
  Code de sortie : 0 si tout a réussi, 1 sinon.

.EXAMPLE
  .\outils\tester_tout.ps1                       # tout
  .\outils\tester_tout.ps1 -Parties backend      # serveur seul
  .\outils\tester_tout.ps1 -Parties web,mobile -SansE2E
#>
param(
  [ValidateSet('backend', 'web', 'mobile')]
  [string[]]$Parties = @('backend', 'web', 'mobile'),
  # Saute les parcours Playwright (plus longs, ouvrent Chrome).
  [switch]$SansE2E
)

$ErrorActionPreference = 'Continue'
$code = Split-Path -Parent $PSScriptRoot
$rapports = Join-Path $code 'rapports'
$python = Join-Path $code 'venv\Scripts\python.exe'
New-Item -ItemType Directory -Force (Join-Path $rapports 'mobile') | Out-Null

# Chaque contrôle : partie, nom affiché, dossier de travail, commande.
$controles = @(
  @{ Partie = 'backend'; Nom = 'Style (ruff)'; Dossier = 'backend'; Action = { & $python -m ruff check . } }
  @{ Partie = 'backend'; Nom = 'Mise en forme (black)'; Dossier = 'backend'; Action = { & $python -m black --check . } }
  @{ Partie = 'backend'; Nom = 'Conventions (flake8)'; Dossier = 'backend'; Action = { & $python -m flake8 } }
  @{ Partie = 'backend'; Nom = 'Types (mypy)'; Dossier = 'backend'; Action = { & $python -m mypy . } }
  @{ Partie = 'backend'; Nom = 'Sécurité du code (bandit)'; Dossier = 'backend'; Action = { & $python -m bandit -q -c pyproject.toml -r . } }
  @{ Partie = 'backend'; Nom = 'Failles des dépendances (pip-audit)'; Dossier = 'backend'; Action = { & $python -m pip_audit -r requirements\dev.txt -r requirements\production.txt --no-deps --disable-pip } }
  @{ Partie = 'backend'; Nom = 'Migrations à jour'; Dossier = 'backend'; Action = { & $python manage.py makemigrations --check --dry-run } }
  @{ Partie = 'backend'; Nom = 'Vérifications Django'; Dossier = 'backend'; Action = { & $python manage.py check } }
  @{ Partie = 'backend'; Nom = 'Tests et couverture (pytest)'; Dossier = 'backend'; Action = { & $python -m pytest --cov } }
  @{ Partie = 'backend'; Nom = 'Outil de rapport (unittest)'; Dossier = '.'; Action = { & $python -m unittest outils/test_rapport_tests.py } }
  @{ Partie = 'web'; Nom = 'Types (tsc)'; Dossier = 'frontend\web'; Action = { npx tsc -b } }
  @{ Partie = 'web'; Nom = 'Analyse statique (eslint)'; Dossier = 'frontend\web'; Action = { npm run lint } }
  @{ Partie = 'web'; Nom = 'Mise en forme (prettier)'; Dossier = 'frontend\web'; Action = { npm run format:check } }
  @{ Partie = 'web'; Nom = 'Tests unitaires (Vitest)'; Dossier = 'frontend\web'; Action = { npm test } }
  @{ Partie = 'web'; Nom = 'Construction (build)'; Dossier = 'frontend\web'; Action = { npm run build } }
  @{ Partie = 'web'; Nom = 'Parcours de bout en bout (Playwright)'; Dossier = 'frontend\web'; E2E = $true; Action = { npm run test:e2e } }
  @{ Partie = 'web'; Nom = 'Failles des dépendances (npm audit)'; Dossier = 'frontend\web'; Action = { npm audit --audit-level=moderate } }
  @{ Partie = 'mobile'; Nom = 'Analyse (flutter analyze)'; Dossier = 'frontend\mobile'; Action = { flutter analyze --no-fatal-infos } }
  @{ Partie = 'mobile'; Nom = 'Mise en forme (dart format)'; Dossier = 'frontend\mobile'; Action = { dart format --set-exit-if-changed lib test } }
  @{ Partie = 'mobile'; Nom = 'Tests (flutter test)'; Dossier = 'frontend\mobile'; Action = { flutter test --file-reporter "json:$rapports\mobile\tests.json" } }
)

$resultats = @()
foreach ($controle in $controles) {
  if ($Parties -notcontains $controle.Partie) { continue }
  if ($SansE2E -and $controle.E2E) {
    $resultats += [pscustomobject]@{ partie = $controle.Partie; nom = $controle.Nom; statut = 'ignore'; duree_s = 0 }
    continue
  }
  Write-Host ''
  Write-Host "=== [$($controle.Partie)] $($controle.Nom) ===" -ForegroundColor Cyan
  $chrono = [Diagnostics.Stopwatch]::StartNew()
  Push-Location (Join-Path $code $controle.Dossier)
  $global:LASTEXITCODE = 0
  try {
    & $controle.Action
    $reussi = ($LASTEXITCODE -eq 0)
  } catch {
    Write-Host $_ -ForegroundColor Red
    $reussi = $false
  } finally {
    Pop-Location
  }
  $chrono.Stop()
  $statut = if ($reussi) { 'reussi' } else { 'echec' }
  $resultats += [pscustomobject]@{
    partie = $controle.Partie; nom = $controle.Nom; statut = $statut
    duree_s = [math]::Round($chrono.Elapsed.TotalSeconds, 1)
  }
}

# PowerShell 5.1 rend un objet seul (pas un tableau) pour un unique élément :
# le rapport accepte les deux formes.
ConvertTo-Json -InputObject $resultats -Depth 3 | Out-File -Encoding utf8 (Join-Path $rapports 'controles.json')
& $python (Join-Path $PSScriptRoot 'rapport_tests.py')

Write-Host ''
$resultats | Format-Table partie, nom, statut, duree_s -AutoSize
$echecs = @($resultats | Where-Object { $_.statut -eq 'echec' })
if ($echecs.Count -gt 0) {
  Write-Host "$($echecs.Count) contrôle(s) en échec. Détail : code\rapports\index.html" -ForegroundColor Red
  exit 1
}
Write-Host 'Tous les contrôles ont réussi. Rapport : code\rapports\index.html' -ForegroundColor Green
exit 0
