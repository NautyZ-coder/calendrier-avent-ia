# memory.md — Calendrier de l'Avent de l'IA

## État (04/12/2026, fin de session)
- Reel annonce monté (CapCut « Portrait 0047 », mot-clé CALENDRIER). Pas encore publié.
- Repo public `NautyZ-coder/calendrier-avent-ia`, `main` poussé (squash par tranche ; branches locales `t-01`/`t-02` jamais poussées : `t-01` contient l'adresse d'envoi dans son historique).
- T-01 livré : landing + mentions (D-028), AC-001 vérifié sur preview Vercel (protégée : test via en-tête OIDC, voir lessons).
- T-02 livré sur `main` : OTP Convex Auth + limites (D-027) + consent.set + /calendrier protégé. Re-revue PASSE. Convex DEV créé (équipe brice-chekhab, projet calendrier-avent-ia), `VITE_CONVEX_URL` posé sur Vercel (preview). Variables Convex DEV : SITE_URL, JWT_PRIVATE_KEY, JWKS — PAS encore AUTH_RESEND_KEY / MAIL_FROM.
- Décisions ajoutées : D-026, D-027, D-028 (conservation, validée par Brice).

## Décisions prises par défaut (Brice a dit « fais le projet » sans trancher) — à confirmer
- Objectif : liste email avec consentement (D-021), pas abonnés.
- Rattrapage : les cases passées s'ouvrent à l'inscription (D-015).
- 24 cases du 1er au 24/12 (D-020) — se rouvre si les 24 cadeaux ne sont pas prêts.
- Pas de tirage au sort final (non-objectif).
- Domaine `avent.bricechekhab.com` (D-024), repo public `NautyZ-coder/calendrier-avent-ia` (D-018).

## Prochaine action
1. Brice : révoquer le jeton CLI Convex exposé en session (`npx convex logout` + `login`, et révocation dans le dashboard).
2. Brice : compte Resend → `npx convex env set AUTH_RESEND_KEY` + `MAIL_FROM` (expéditeur de test `onboarding@resend.dev` tant que le domaine n'est pas vérifié).
3. Claude Code : parcours vrai email (AC-002/003/004/005b/019/020, étape code sans scroll), puis nettoyage des users `*@example.invalid` en DEV.
4. Claude Code : ship-story T-03a (tirage + cases ouvrables), puis T-03b.
5. Avant T-06 : suites de revue dans `agent-output/.../tasks.md`.
