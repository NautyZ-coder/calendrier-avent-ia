# Revue du découpage — Calendrier de l'Avent de l'IA

_Relecteur indépendant, 04/12/2026. Fichiers lus : prd.md, decisions.md, acceptance.md, tasks.md._

## Constats

1. **BLOQUANT — Graphe de dépendances faux (T-00 → T-02/T-05, T-06 → T-04).** T-00 dit bloquer seulement T-04 et T-06. Or AC-002 (code reçu, expéditeur = `MAIL_FROM`) exige une clé Resend et un domaine `bricechekhab.com` vérifié : sans eux, Resend n'envoie qu'à l'adresse du compte, depuis `onboarding@resend.dev`. T-02 et T-05 ne peuvent donc pas passer leurs AC sans T-00. De son côté, T-04 fait le « seed en prod » alors que le déploiement Convex prod n'arrive qu'en T-06.
   *Correction :* découper T-00 en T-00a (clé Resend + domaine vérifié, qui bloque T-02 et T-05) et T-00b (24 cadeaux, qui bloque T-04). Sortir le seed prod de T-04 pour le mettre dans T-06, ou faire dépendre T-04 d'un `npx convex deploy` explicite.

2. **BLOQUANT — Consentement : le trajet de la case jusqu'à `users.marketingOptIn` n'est pas décidé.** Avec Convex Auth OTP, la valeur doit passer par les params de `signIn`, puis par `profile` ou par `createOrUpdateUser`. Rien n'est décidé non plus pour la reconnexion : si la personne était opt-in et se reconnecte sans cocher, est-ce qu'on écrase à false ? Et dans l'autre sens, est-ce qu'on la réabonne alors qu'elle était passée par `/stop` ? C'est un point RGPD, et T-02 le suppose réglé.
   *Correction :* ajouter à D-021 la règle « le consentement ne s'écrit qu'à la création du user ; à la reconnexion, une case cochée peut passer à true, mais rien ne repasse jamais à false ». Ajouter un AC « inscrit sans cocher → `marketingOptIn=false` en base ; reconnexion sans cocher → valeur inchangée ».

3. **BLOQUANT — Rate limit (D-009) : point d'accroche et valeurs absents.** Le client appelle directement `api.auth.signIn`, qui est généré par Convex Auth. Dans la doc OTP, `sendVerificationRequest({identifier, provider, token})` ne reçoit pas de `ctx`, alors que `@convex-dev/rate-limiter` a besoin d'un ctx de mutation ou d'action. Où se branche la limite ? La valeur « 5 / 10 min / email » n'existe que dans AC-004 (règle spécifiée hors du log) et la limite « globale » n'a pas de valeur.
   *Correction :* compléter D-009 avec le point d'accroche, à vérifier dans la version épinglée : 2e argument `ctx` de `sendVerificationRequest`, ou action wrapper qui vérifie la limite avant `signIn`. Ajouter les deux valeurs (email et globale) et un AC pour la limite globale.

4. **BLOQUANT — Token de désinscription « signé » sans secret ni format.** D-021 parle d'un lien signé, mais D-019 ne liste aucun secret de signature. Le format n'est pas décidé non plus (HMAC sur userId ? token aléatoire stocké en base ?), alors qu'AC-015 teste justement qu'un token modifié est refusé.
   *Correction :* décider le format dans D-021 (recommandé : token aléatoire stocké sur le user, sans secret à gérer, ou HMAC avec `UNSUBSCRIBE_SECRET` ajouté à D-019). Préciser aussi que `/stop` demande un clic de confirmation, pour que les scanners de liens des messageries ne désinscrivent pas tout seuls.

5. **MINEUR — T-03 trop gros pour « tient dans une PR ».** La tranche porte le seed, le tirage, `isUnlocked`, `calendar.get`, `openDay`, `opens`, l'UI d'une case ouverte et 9 AC. Le 5/5 est gonflé. *Correction :* T-03a « ma grille tirée, avec les cases passées ouvrables et les futures verrouillées » (AC-006 à 010, AC-016) ; T-03b « j'ouvre une case et elle le reste » (AC-011, 012, 013).

6. **MINEUR — AC-006 n'est pas déterministe.** Avec 24 cadeaux et 5 comptes, « au moins 4 cadeaux différents en case 1 » échoue à tort dans environ 4 % des cas (simulation). Et rien ne vérifie que `order` est bien une permutation. *Correction :* tester une fonction pure `shuffle(ids, rng)` (24 ids distincts, tous présents ; deux graines différentes donnent deux ordres différents), puis un contrôle en prod qui vérifie que `order` contient 24 ids distincts.

7. **MINEUR — Des AC « en prod » sont rattachés à des tranches qui ne déploient pas en prod.** AC-001 est « en prod » alors que T-01 déploie en preview. AC-014 dit « vérifier le lendemain en prod », mais T-05 ne déploie pas. *Correction :* en T-01 et T-05, vérifier en preview ou en dev, et laisser la revérification prod à T-06 (qui la prévoit déjà).

8. **MINEUR — Fait sur `@convex-dev/resend` à vérifier.** Le composant démarre en `testMode: true` par défaut et n'envoie alors qu'aux adresses de test Resend. *Correction :* ajouter `testMode: false` en prod dans D-008, sinon AC-014 échoue en silence.

9. **MINEUR — Le cron (D-022) ne dit pas comment il parcourt les inscrits.** Une seule mutation qui lit tous les opt-in et met tous les emails en file peut dépasser les limites de lecture et d'écriture d'une transaction Convex. *Correction :* paginer, par exemple une action qui boucle sur `paginate` et met les emails en file lot par lot, et inscrire ce choix dans D-022.

10. **MINEUR — Trous dans le cycle de vie des cadeaux (D-014/D-017).** Le comportement n'est pas défini si plus de 24 cadeaux sont actifs. Il ne l'est pas non plus si un cadeau déjà tiré passe à `active=false` ou disparaît du JSON : case vide ? erreur ? *Correction :* fixer dans D-014 « exactement 24 actifs, sinon refus » et dire que `calendar.get` affiche un cadeau tiré même s'il est désactivé (ou lui substitue un fallback).

11. **MINEUR — État « ouvrable mais pas encore ouverte » non spécifié côté serveur.** D-016 veut garder la surprise, mais AC-010 ne couvre que l'état verrouillé. *Correction :* AC : avant `openDay`, `calendar.get` renvoie `{day, openable: true}` sans titre ni url.

12. **MINEUR — Déconnexion absente de toutes les tranches**, alors qu'AC-007 en a besoin (« se déconnecter »). *Correction :* ajouter un bouton de déconnexion à T-02.

13. **MINEUR — Corrections jamais couvertes.** Impossible de s'abonner aux rappels après coup (case non cochée), de se réabonner après `/stop` ou de supprimer son compte et son email (droit RGPD). *Correction :* si c'est un non-objectif v1, l'écrire dans le PRD et indiquer la procédure manuelle : suppression par Brice dans le dashboard Convex, sur demande par email.

14. **MINEUR — Fin de campagne sans AC.** Rien ne vérifie « tout ouvert jusqu'au 31/01/2027, puis "c'est fini" » (D-015), ni le comportement de l'inscription et d'`openDay` après cette date. *Correction :* ajouter un test unitaire de `isUnlocked` / `isOver` avec un `now` au 01/02/2027. Ajouter aussi un cas limite à AC-009 : 09/12 23:59:59 contre 10/12 00:00:00, heure de Paris.

15. **MINEUR — T-01 est surtout un échafaudage.** Une landing avec un bouton inactif n'apporte aucune valeur à l'utilisateur. *Correction :* acceptable comme tracer bullet de déploiement si c'est dit tel quel, sinon fusionner T-01 dans T-02.

16. **MINEUR — AC-016 est couvert deux fois (T-03 et T-04).** *Correction :* T-04 vérifie seulement « 24 actifs en prod, 0 lien 404 » ; AC-016 reste à T-03.

17. **MINEUR — Vérif d'AC-013 en partie non falsifiable.** « Lecture du code » ne donne pas de PASS/FAIL. *Correction :* « les validators `args` de `calendar.get` et `openDay` ne contiennent aucun champ `userId` », plus l'appel depuis le compte B qui ne renvoie que ses propres cases.

Aucune boucle de dépendance stricte. D-015 et D-022 sont cohérents : en décembre, 07:00 UTC correspond bien à 08:00 à Paris.

Verdict : BLOQUANT

## Re-revue

_Relecture des 4 fichiers corrigés, 04/12/2026._

**Les 4 bloquants de départ sont levés.**
- **Constat 1, dépendances :** T-00a bloque maintenant T-02 et T-05, et le seed prod est passé en T-06.
- **Constat 2, consentement :** D-021 décrit le trajet de la case et la règle à la reconnexion ; AC-019 et AC-020 la vérifient.
- **Constat 3, rate limit :** les deux valeurs sont dans D-009 et AC-004b couvre la limite globale. Le point d'accroche est même tranché : en `0.0.99`, `signIn.js` appelle `provider.sendVerificationRequest({...}, ctx)` et passe donc bien le `ctx` de l'action (vérifié dans le paquet npm). La branche `codes.gate` devient inutile.
- **Constat 4, désinscription :** `UNSUBSCRIBE_SECRET` est dans D-019, avec le format HMAC et un clic de confirmation.

Les mineurs 5 à 17 sont aussi traités.

**Constats restants :**

R1. **BLOQUANT (nouveau, factuel) — La version de `@convex-dev/auth` n'est pas épinglée, et `latest` casse le plan.** D-012 demande une version épinglée sans dire laquelle. Or sur npm, `latest` = **2.1.0**, une réécriture du 12/11/2026 en composants : elle n'exporte plus `@convex-dev/auth/providers/Resend` et n'a plus de provider OTP prêt à l'emploi (seulement `email-magic-link` et un challenge email `custom`). Les noms que le plan utilise appartiennent à la ligne 0.x, tag `v1-latest` = **0.0.99** du 03/12/2026 : `ConvexAuthProvider`, `generateVerificationToken`, `sendVerificationRequest`, `AUTH_RESEND_KEY`, `JWT_PRIVATE_KEY`/`JWKS`, `npx @convex-dev/auth`. Un `npm i @convex-dev/auth` installe la 2.1.0 et T-02 dérive.
*Correction :* écrire dans D-012 « `@convex-dev/auth@0.0.99` (ligne v1), pas la 2.x » et mettre le choix « ctx dans `sendVerificationRequest` » dans D-009. D-012 ne précise pas non plus les numéros des autres paquets : à noter au premier `npm i`.

R2. **MINEUR — La valeur de la case peut se perdre.** Garder la case « en mémoire côté client » ne tient pas si la page se recharge quand la personne bascule vers son app mail pour lire le code ; ça arrive dans le navigateur intégré d'Instagram. `consent.set` n'est alors jamais appelé et `marketingOptIn` reste `undefined`, alors qu'AC-019 attend `false`.
*Correction :* stocker l'email et la case en `sessionStorage`, et écrire `marketingOptIn=false` à la création du user, côté serveur dans `afterUserCreatedOrUpdated`. `consent.set` ne fait ensuite que passer à `true`.

R3. **MINEUR — Le parcours du cron est mal formulé.** D-022 dit « `paginate` dans une action interne », mais une action n'a pas accès à `ctx.db`. *Correction :* l'action appelle `ctx.runQuery` sur une query interne paginée (curseur, 100 lignes) en boucle.

R4. **MINEUR — AC-021 « 200 » est trop strict.** Les liens GitHub et Notion répondent souvent 301 ou 302. *Correction :* « statut final 2xx après redirections ».

Verdict : BLOQUANT

## Re-revue 2

_Relecture de decisions.md et acceptance.md, 04/12/2026._

**R1 est levé.** D-012 épingle toutes les versions ; les 7 existent sur npm, vérifié le 04/12, et `@convex-dev/auth@0.0.99` est bien la ligne v1. D-009 branche la limite dans `sendVerificationRequest` via `ctx` et `codes.gate` a disparu ; AC-004b suit.

**Constats restants, tous MINEURS (non bloquants) :**
- **R2, R3 et R4 ne sont pas encore traités :** la case de consentement gardée en mémoire seulement (passer en `sessionStorage` + `false` écrit côté serveur à la création) ; le cron qui doit passer par `ctx.runQuery` paginé ; AC-021 qui doit accepter un statut 2xx après redirections. À corriger pendant T-02, T-05 et T-04.
- **R5 :** T-02 dit encore « noter dans D-009 le point d'accroche retenu », alors que c'est déjà tranché. Remplacer par « vérifier que l'appel au rate limiter fonctionne bien depuis ce `ctx`, sinon rouvrir D-009 ».

Verdict : PASSE
