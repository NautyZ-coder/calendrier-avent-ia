# memory.md — Calendrier de l'Avent de l'IA

## État (04/12/2026)
- Reel annonce monté (CapCut « Portrait 0047 », mot-clé CALENDRIER). Pas encore publié.
- Plan v1 écrit et relu (verdict PASSE) dans `agent-output/calendrier-avent-ia/`.
- T-01 fait : landing + mentions, re-revue PASSE, commit unique `main` 2ad164a (squash : la branche locale `t-01` contient l'adresse d'envoi dans son historique → ne jamais la pousser).
- Décisions ajoutées : D-026 (socle front, versions), D-027 (précisions auth T-02 : limite email en seau à jetons, détection création par `marketingOptIn === undefined`), D-028 (conservation : opt-in jusqu'à désinscription, max 3 ans ; sinon purge 31/01/2027, validé par Brice).
- T-02 : research + plan prêts, exécution bloquée par T-00a.

## Décisions prises par défaut (Brice a dit « fais le projet » sans trancher) — à confirmer
- Objectif : liste email avec consentement (D-021), pas abonnés.
- Rattrapage : les cases passées s'ouvrent à l'inscription (D-015).
- 24 cases du 1er au 24/12 (D-020) — se rouvre si les 24 cadeaux ne sont pas prêts.
- Pas de tirage au sort final (non-objectif).
- Domaine `avent.bricechekhab.com` (D-024), repo public `NautyZ-coder/calendrier-avent-ia` (D-018).

## Prochaine action
1. Brice : accord pour créer le repo public `NautyZ-coder/calendrier-avent-ia` + preview Vercel (AC-001 en preview).
2. Brice : T-00a — compte Convex puis `npx convex dev` dans le projet, `npx @convex-dev/auth`, clé Resend dans `AUTH_RESEND_KEY` et `MAIL_FROM` (via `npx convex env set`, jamais dans le chat).
3. Claude Code : exécuter `plans/T-02.md` (ship-story phases 3 à 5).
4. Avant T-06 : suites de revue listées dans `tasks.md` (mentions éditeur, garanties hors UE).
