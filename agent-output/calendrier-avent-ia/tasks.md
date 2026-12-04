# Tranches livrables — v1

_Une tranche = une branche = une PR = de la valeur observable. Score /5 (critère falsifiable · tient dans une PR · valeur observable · dépendances explicites · aucune décision hors log)._

## À faire par Brice (hors code)
- [ ] **T-00a — Comptes et clés** : compte Convex (projet `calendrier-avent-ia`), compte Resend + domaine `bricechekhab.com` vérifié (SPF/DKIM) + clé API, compte Vercel relié à GitHub, CNAME `avent.bricechekhab.com`. — *bloque T-02 et T-05 (sans domaine vérifié, Resend n'envoie qu'à l'adresse du compte)*
- [ ] **T-00b — Les 24 cadeaux** : remplir `gifts.local.json` (slug, type, titre, teaser, texte, lien) en partant de `gifts.example.json`. — *bloque T-04*

## Code
- [ ] **T-01** Tracer bullet de déploiement : la landing en preview (accroche, email, consentement, mentions, bouton inactif), design D-023, repo public + README + licence MIT + `.gitignore` (dont `gifts.local.json`). Assumé comme tranche de mise en place : sa valeur est que tout le reste se déploie dès la PR 1. — couvre AC-001 (preview), AC-017 — dépend de : rien — **5/5**

- [ ] **T-02** Je m'inscris avec un code reçu par email et je vois ma grille : Convex Auth OTP Resend (D-007), limites D-009 branchées dans `sendVerificationRequest`, consentement D-021 (`consent.set`), route `/calendrier` protégée avec 24 cases fermées, bouton se déconnecter. — couvre AC-002, AC-003, AC-004, AC-004b, AC-005, AC-005b, AC-019, AC-020 — dépend de T-01, T-00a — **5/5**

- [ ] **T-03a** Ma grille est tirée pour moi, avec les cases passées ouvrables et les futures verrouillées : table `gifts` + `gifts.example.json` + seed interne (upsert par slug, D-017) en dev, `shuffle` pur + tests, tirage à la 1re connexion (exactement 24 actifs, D-014), `isUnlocked`/`isOver` purs + tests (D-015), `calendar.get` à trois états (D-016). — couvre AC-006, AC-006b, AC-007, AC-008, AC-009, AC-009b (partie fonctions), AC-010, AC-016 — dépend de T-02 — **5/5**

- [ ] **T-03b** J'ouvre une case et elle le reste : mutation `openDay` + table `opens` idempotente (D-016), animation d'ouverture, affichage du cadeau (type, titre, texte, lien nouvel onglet), écran « c'est fini » après `isOver`. — couvre AC-009b (partie interface), AC-011, AC-012, AC-013 — dépend de T-03a — **5/5**

- [ ] **T-04** Les vrais cadeaux en dev : seed de `gifts.local.json` sur le déploiement dev, script `checks:gifts` (24 actifs + liens en 200). — couvre AC-021 (en dev) — dépend de T-03a, T-00b — **5/5**

- [ ] **T-05** Le rappel du matin et la désinscription : composant Resend (`testMode: false` hors dev, D-008), cron 07:00 UTC + action paginée (D-022), HMAC `UNSUBSCRIBE_SECRET` + page `/stop` avec clic de confirmation (D-021). — couvre AC-014 (dev), AC-015 — dépend de T-02, T-00a — **5/5**

- [ ] **T-06** Ouverture publique : `npx convex deploy` (prod) + variables D-019, seed de `gifts.local.json` en prod, Vercel prod sur `avent.bricechekhab.com` (D-024), revérification de AC-001 à AC-021 en prod, parcours dans Instagram. — couvre AC-018, AC-021 (prod), AC-014 (prod) — dépend de T-03b, T-04, T-05 — **5/5**

## Suites des revues (non bloquantes, à faire avant T-06)
- [ ] **T-00c Mentions (Brice)** : bloc éditeur (statut, SIRET, adresse) + adresses des hébergeurs (LCEN) — revue T-01 N2.
- [ ] **Garanties hors UE** : relever la garantie réelle de Vercel, Convex, Resend (DPF ou clauses types, région Convex) → ligne dans `decisions.md`, puis aligner `/mentions` — re-revue T-01 N9.
- [ ] **Précisions mentions** : « consentement aux rappels et aux emails de Brice », sort du calendrier d'un opt-in après le 31/01/2027 (D-028), droit d'opposition nommé — re-revue T-01 N10.
- [ ] **Chemins locaux** dans `plans/` et `research/` à neutraliser avant de rendre le repo public — revue T-01 N3.
- [ ] **Vérif iPhone SE dans Instagram** (marge de hauteur de la landing) en T-06 — revue T-01 N7.
- [ ] **Message « clé Resend absente »** : aujourd'hui l'utilisateur lit « Vérifie ton email » ; prévoir « Le calendrier ouvre très bientôt » pour l'erreur de configuration — re-revue T-02.
- [ ] **Trous de test M2** : provider qui contournerait `verifierPuisEnvoyer`, `ctx` absent qui enverrait sans limite — re-revue T-02.
- [ ] **Nettoyer la base DEV** : users de test `*@example.invalid` (t02-probe, review.t02*, rr.t02*) — revues T-02.
- [ ] **Parcours vrai email (dès clé Resend)** : AC-001 étape code, AC-002, AC-003, AC-004 en navigateur, AC-005b, AC-019/020, M1 en réel.

## Hors app (en parallèle)
- Lien en bio + Manychat sur le mot-clé CALENDRIER (abonnés seulement) → skill `ressource-manychat`, une fois l'URL prod connue (après T-06).
