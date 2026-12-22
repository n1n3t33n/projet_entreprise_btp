-- ============================================================================
-- ChantierSync — rôles PostgreSQL sur Supabase (hébergement provisoire).
--
-- Variante de 00_roles_et_bases.sql pour une base hébergée où l'on n'est pas
-- superutilisateur : le rôle « postgres » de Supabase peut créer des rôles,
-- mais on garde la base « postgres » du projet (pas de CREATE DATABASE). Les
-- mots de passe arrivent en variables psql, jamais écrits ici :
--
--   psql "<chaîne de connexion postgres du relais, mode session>" \
--        -v mdp_application="..." -v mdp_migration="..." \
--        -f code/backend/sql/10_roles_supabase.sql
--
-- Lancé par l'action GitHub « Démonstration hébergée » (préparer la base).
-- Rejouable : ne recrée pas ce qui existe et réaligne les mots de passe.
--
-- Mêmes trois rôles qu'en local (RG-S8, arbitrage Q4) : l'application n'est
-- jamais propriétaire des tables, donc ne peut ni désactiver un déclencheur
-- d'immuabilité ni s'accorder un droit retiré. Le rôle propriétaire n'a pas
-- CREATEDB : aucun test ne tourne sur cette base.
--
-- Les tables appartiennent au propriétaire : elles ne reçoivent pas les
-- droits automatiques que Supabase donne aux rôles de son Data API (anon,
-- authenticated) sur les objets créés par « postgres ». Couper aussi le
-- Data API dans le tableau de bord (code/deploiement/HEBERGEMENT-PROVISOIRE.md).
-- ============================================================================

\set ON_ERROR_STOP on

-- --- Rôles ------------------------------------------------------------------
SELECT 'CREATE ROLE chantiersync_proprietaire NOLOGIN'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chantiersync_proprietaire')
\gexec
SELECT format('CREATE ROLE chantiersync_application LOGIN PASSWORD %L', :'mdp_application')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chantiersync_application')
\gexec
SELECT format('CREATE ROLE chantiersync_migration LOGIN PASSWORD %L', :'mdp_migration')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chantiersync_migration')
\gexec

SELECT format('ALTER ROLE chantiersync_application LOGIN PASSWORD %L', :'mdp_application')
\gexec
SELECT format('ALTER ROLE chantiersync_migration LOGIN PASSWORD %L', :'mdp_migration')
\gexec

ALTER ROLE chantiersync_application NOCREATEDB NOCREATEROLE NOINHERIT;
ALTER ROLE chantiersync_migration NOCREATEDB NOCREATEROLE;
GRANT chantiersync_proprietaire TO chantiersync_migration;
GRANT chantiersync_application TO chantiersync_migration;

-- --- Base et schéma ---------------------------------------------------------
GRANT CONNECT, TEMPORARY ON DATABASE postgres TO chantiersync_migration;
GRANT CONNECT ON DATABASE postgres TO chantiersync_application;

-- Le schéma « public » appartient à Supabase : le propriétaire de nos tables
-- y crée ses objets, et redistribue l'usage du schéma au rôle applicatif
-- (migration socle 0001), d'où l'option de transmission.
GRANT USAGE, CREATE ON SCHEMA public TO chantiersync_proprietaire WITH GRANT OPTION;
GRANT USAGE ON SCHEMA public TO chantiersync_application;
