# Decision log — Calendrier de l'Avent de l'IA

_Toute décision prise pendant l'implémentation et absente d'ici est une dérive. On l'ajoute ici AVANT de coder._

## Défauts de la stack (préchargés, non re-débattus)

- **D-001 Routing** — TanStack Router, routes fichier. Gardes d'accès côté client (voir D-007 : l'auth Convex est côté client).
- **D-002 Données** — requêtes Convex réactives depuis les composants, pas de couche de fetch séparée.
- **D-003 Logique métier** — dans les fonctions Convex (calcul des cases ouvertes, tirage). Le client appelle et affiche.
- **D-004 Schéma** — `convex/schema.ts` avec validators `v.*` et index pour chaque accès fréquent.
- **D-005 Frontière publique** — `query`/`mutation`/`action` = endpoints Internet. Seed, envoi des rappels, tirage = `internal*`.
- **D-006 Transactions** — le tirage d'un calendrier se fait dans UNE mutation (ACID). Pas de retry maison.
- **D-008 Email transactionnel** — composant `@convex-dev/resend` pour les rappels, **`testMode: false` en prod** (le composant démarre en mode test et n'envoie alors qu'aux adresses de test Resend). Le code de connexion passe par le provider Resend de Convex Auth (D-007).
- **D-009 Rate limiting** — `@convex-dev/rate-limiter`, deux limites : **5 demandes de code / email / 10 min** et **300 demandes / heure au global**. Point d'accroche : dans `@convex-dev/auth@0.0.99`, `sendVerificationRequest` reçoit `ctx` en 2e argument (vérifié par la revue du 04/12) → la limite s'applique **là**, côté serveur, avant l'appel à Resend : incontournable même en appelant `signIn` directement. Pas de mutation `codes.gate`. Si en T-02 ce `ctx` ne permet pas d'appeler le rate limiter, on s'arrête et on rouvre cette décision.
- **D-010 Asynchrone** — un **cron** quotidien pour les rappels ; l'envoi en masse passe par la file du composant Resend (elle gère retries/backoff). Pas de Workflow.
- **D-011 Fichiers** — aucun upload en v1. Les cadeaux sont des liens.
- **D-012 Versions** — **épinglées** (pas de `^`), relevées sur npm le 04/12/2026 : `@tanstack/react-start@1.170.0`, `convex@1.51.1`, `@convex-dev/auth@0.0.99` (**ligne v1** = tag `v1-latest` ; surtout PAS `latest` = 2.1.0, réécriture sans provider Resend/OTP prêt à l'emploi), `@convex-dev/resend@0.2.10`, `@convex-dev/rate-limiter@0.4.3`, `resend@6.41.0`, `@oslojs/crypto@1.0.1`. Pas de React Server Components.
- **D-013 Déploiement** — backend Convex cloud (prod), front sur Vercel. Variables listées dans D-019.

## Décisions spécifiques

### D-007 — Auth
**Choix :** Convex Auth, provider Email **OTP via Resend** (code à 8 chiffres, valable 15 min). `ConvexAuthProvider` côté client.
**Alternatives écartées :** lien magique (s'ouvre dans Safari/Gmail, pas dans le navigateur Instagram où la personne a commencé → session perdue) ; email sans vérification (n'importe qui ouvre le calendrier de n'importe qui et la liste email est pleine de fautes de frappe) ; Google OAuth (bloqué dans les navigateurs intégrés).
**Conséquence :** pas de SSR authentifié ; les pages connectées se rendent côté client.
**Se rouvre si :** le taux d'abandon entre « code envoyé » et « code saisi » dépasse 40 %.

### D-014 — Un calendrier par utilisateur, tiré une fois
**Choix :** à la première connexion, une mutation interne crée `calendars` (1 par user) avec `order: Id<"gifts">[]` de longueur 24 = permutation aléatoire (Fisher-Yates, `Math.random` côté mutation Convex, déterministe dans la transaction) de tous les cadeaux actifs. Le tirage ne bouge plus jamais.
**Alternatives écartées :** même cadeau pour tous le même jour (Brice a dit « chacun son calendrier, tiré aléatoirement ») ; tirage à l'ouverture de chaque case (non reproductible, deux onglets = deux cadeaux).
**Conséquence :** si un cadeau est ajouté après l'inscription de quelqu'un, il n'apparaît pas chez lui. Le tirage exige **exactement 24 cadeaux actifs**, sinon l'inscription est refusée (« Le calendrier ouvre très bientôt »). Un cadeau déjà tiré puis passé `active=false` reste affiché chez ceux qui l'ont (on ne casse pas un calendrier existant). Le mélange est une fonction pure `shuffle(ids, rng)` testée à part.
**Se rouvre si :** Brice veut ajouter des cadeaux en cours de mois.

### D-015 — Règle d'ouverture des cases
**Choix :** case N ouvrable si `maintenant >= N décembre 2026 00:00 Europe/Paris`. Calculé **côté serveur** dans la query. Rattrapage : toutes les cases passées sont ouvrables dès l'inscription. Après le 24, tout reste ouvert jusqu'au 31/01/2027, puis l'app affiche « c'est fini ».
**Alternatives écartées :** heure locale du navigateur (triche en changeant l'heure) ; heure de Bali (l'audience est en France).
**Conséquence :** le contenu d'une case fermée n'est **jamais** renvoyé par le serveur (pas de titre, pas de lien, seulement `{day, locked: true}`).
**Se rouvre si :** une part importante de l'audience est hors Europe.

### D-016 — « Ouvrir » une case = un événement enregistré
**Choix :** mutation `openDay(day)` qui vérifie D-015, enregistre `openedAt` dans `opens` (index `by_user_day`, idempotent : une 2e ouverture ne crée pas de 2e ligne), puis la query renvoie le contenu. Trois états renvoyés par `calendar.get` : `{day, locked: true}`, `{day, openable: true}` (ouvrable pas encore ouverte, **sans titre ni url**), `{day, opened: true, gift}`. Après le 31/01/2027 (`isOver`), `openDay` est refusé et l'inscription aussi.
**Alternatives écartées :** tout afficher dès que c'est ouvrable (on perd la mesure d'ouverture et l'effet surprise).
**Conséquence :** l'animation d'ouverture côté client suit la réponse de la mutation.
**Se rouvre si :** —

### D-017 — Contenu des cadeaux hors du repo
**Choix :** table `gifts` {slug, type: "ressource"|"projet"|"acces", title, teaser, body, url, active}. Remplie par `npx convex run seed:gifts` à partir de `gifts.local.json` **ignoré par git**. Le repo contient `gifts.example.json`.
**Alternatives écartées :** contenu en dur dans le code (le repo est public : tout le monde verrait les 24 cadeaux) ; écran admin (non-objectif).
**Conséquence :** modifier un cadeau = éditer le JSON + relancer le seed (upsert par `slug`, ne casse pas les tirages existants).
**Se rouvre si :** Brice veut éditer depuis Notion.

### D-018 — Repo public, open source
**Choix :** repo GitHub public `NautyZ-coder/calendrier-avent-ia`, licence MIT. Aucun secret, aucun contenu de cadeau, aucun email dans le repo.
**Alternatives écartées :** repo privé + copie publique (comme la Roulette) — inutile ici puisque le contenu est déjà hors repo.
**Se rouvre si :** —

### D-019 — Variables d'environnement
Convex : `AUTH_RESEND_KEY`, `RESEND_API_KEY`, `SITE_URL`, `JWT_PRIVATE_KEY` + `JWKS` (générés par `npx @convex-dev/auth`), `MAIL_FROM` (ex. `Brice <calendrier@` + domaine vérifié `>` — valeur réelle uniquement dans Convex), `UNSUBSCRIBE_SECRET` (32 octets aléatoires, D-021).
Vercel : `VITE_CONVEX_URL`.
Domaine d'envoi Resend vérifié sur `bricechekhab.com` (SPF/DKIM) **avant** l'ouverture.

### D-020 — Calendrier : 24 cases, du 1er au 24 décembre 2026
**Choix :** 24 cases, rattrapage des cases passées (on lance après le 1er).
**Se rouvre si :** Brice n'a pas 24 cadeaux le jour de la mise en ligne (hypothèse fragile du PRD) → calendrier plus court.

### D-021 — Consentement et rappels (RGPD)
**Choix :** case à cocher **non pré-cochée** « Je veux recevoir le rappel du jour et les emails de Brice ». Sans elle, la personne a quand même son calendrier mais aucun rappel. Champs `users.marketingOptIn` (bool) + `marketingOptInAt`.
- **Trajet :** la valeur de la case est gardée en mémoire côté client entre l'étape email et l'étape code ; une fois connecté, le client appelle `consent.set({optIn})`. Règle serveur : **à la création du compte**, on écrit la valeur reçue ; **à une reconnexion**, une case cochée peut passer `false → true` (action explicite de la personne, même après `/stop`), mais rien ne repasse jamais à `false` automatiquement.
- **Désinscription :** lien `/stop?u=<userId>&t=<hmac>` où `t = HMAC-SHA256(userId, UNSUBSCRIBE_SECRET)` en hex. La page `/stop` affiche un bouton « Je me désinscris » (clic requis, pour que les scanners de liens des messageries ne désinscrivent pas tout seuls) qui appelle `consent.unsubscribe({u, t})` ; un `t` faux est refusé.
- **Suppression de compte / de l'email (droit RGPD) :** pas d'écran en v1. Sur demande (message Instagram à @brice_lowcode, ou réponse à n'importe quel email du calendrier — pas d'adresse en clair dans le repo, D-018), Brice supprime le user dans le dashboard Convex. Écrit dans les mentions. _(Modifié le 04/12/2026, revue T-01 N2.)_
**Alternatives écartées :** consentement implicite (illégal en France pour de la prospection) ; token aléatoire stocké en base (marche aussi, mais un secret + HMAC évite une écriture par user et suffit ici).
**Se rouvre si :** —

### D-022 — Rappel quotidien
**Choix :** cron Convex quotidien à 07:00 UTC (08:00 Paris) ; la fonction ne fait rien hors du 1 au 24/12. Elle lance une **action interne qui parcourt les users opt-in par pages de 100** (`paginate` sur l'index `by_optin`) et met chaque email en file du composant Resend, page par page (pas tout dans une seule transaction). Contenu : « Case N ouverte » + lien vers le site + lien de désinscription. Pas le contenu du cadeau dans l'email (on fait revenir sur le site).
**Se rouvre si :** les envois dépassent le quota Resend.

### D-023 — Design
**Choix :** design system de `ressources.bricechekhab.com` (déjà repris par la Roulette) : papier `#f9f9f8`, encre `#171619`, clay `#4a2d63`, lilas `#e9e2f7`/`#d8cfe8`, Bricolage Grotesque 800 / Hanken Grotesk / JetBrains Mono. Grille de 24 cases, numéros mélangés (comme les motions du reel). Mobile d'abord.
**Se rouvre si :** Brice veut la DA des cartons (Fraunces + lavande).

### D-024 — Domaine
**Choix :** `avent.bricechekhab.com` (CNAME vers Vercel).
**Se rouvre si :** Brice préfère un chemin sur `ressources.bricechekhab.com`.

### D-026 — Socle front (ajouté en T-01, 04/12/2026)
**Choix :** complète D-012, versions épinglées sans `^` (relevées sur npm, `research/T-01.md`) : `@tanstack/react-router@1.170.46`, `react`/`react-dom@19.3.1`, `vite@8.4.1`, `@vitejs/plugin-react@6.3.1`, `typescript@6.0.3` (pas 7.x), `@types/react@19.3.3`, `@types/react-dom@19.3.0`, `@types/node@22.20.7`, `nitro@3.0.261103-rc` (repli `3.0.260610-beta` si le build échoue), `vitest@5.1.2` (quand il y aura des tests), `@fontsource/*@5.3.0`. Node `24.x`. Déploiement Vercel via `nitro/vite`, ordre `tanstackStart(), nitro(), viteReact()`. Styles : un seul fichier CSS avec les variables D-023, pas de Tailwind. Polices auto-hébergées via `@fontsource` (sous-ensemble latin) : pas de requête vers Google (RGPD, latence 4G). `convex` n'est ajouté qu'en T-02.
**Alternatives écartées :** Google Fonts en `<link>` (IP des visiteurs envoyée à Google) ; Tailwind (inutile pour 3 écrans).
**Se rouvre si :** le build Vercel échoue avec nitro RC.

### D-027 — Précisions T-02 issues de la lecture du code de `@convex-dev/auth@0.0.99` (04/12/2026, `research/T-02.md`)
- **D-009, algorithme :** limite par email = **seau à jetons capacité 5, recharge 1 jeton / 10 min** (clé = email normalisé). Dans toute fenêtre de moins de 10 min, au plus 5 demandes passent : AC-004 est respecté à la lettre (la fenêtre fixe laissait passer 10 demandes à cheval sur deux fenêtres). Limite globale = **fenêtre fixe 300 / heure**. Les deux sont vérifiées dans une seule `internalMutation` appelée depuis `sendVerificationRequest(params, ctx)` ; si l'une refuse, aucune n'est consommée.
- **Effets de bord acceptés :** (1) le code est créé avant `sendVerificationRequest` et remplace l'ancien → une demande refusée invalide le code précédent ; le message de refus dit « Trop de demandes. Attends 10 minutes puis redemande un code. » (2) le user est créé à l'étape « envoi du code », même si la limite refuse : des comptes non vérifiés peuvent exister ; ils n'ont ni calendrier ni opt-in et ne reçoivent rien.
- **D-021, détection de la création :** le user existe toujours au moment de `consent.set`. « Création » = `marketingOptIn === undefined` → on écrit la valeur reçue (+ `marketingOptInAt` si `true`). Sinon seul `false → true` est appliqué.
- **Emails normalisés** (`trim().toLowerCase()`) côté client **et** vérifiés côté serveur dans le provider, sinon `Foo@x.fr` et `foo@x.fr` font deux comptes.
- **Garde `/calendrier` :** redirige vers `/` seulement quand `isLoading === false && !isAuthenticated`.
- **Versions ajoutées à D-012 :** `@auth/core@0.41.3`, `convex-test@0.0.76`.
**Se rouvre si :** une version ultérieure de la ligne v1 expose un point d'accroche avant la création du code.

### D-028 — Durée de conservation des données (04/12/2026, revue T-01 B1, tranché par Brice)
**Choix :** inscrits **avec** consentement (`marketingOptIn = true`) : email gardé jusqu'à la désinscription, et au plus **3 ans après le dernier contact** venant de la personne (repère CNIL pour la prospection). Inscrits **sans** consentement (ou désinscrits) : compte, calendrier et ouvertures supprimés **après la fermeture du calendrier, le 31/01/2027**. La page mentions cite trois finalités : code de connexion, rappel quotidien, emails de Brice (ces deux dernières seulement si la case est cochée), et ces durées.
**Alternatives écartées :** tout supprimer fin janvier (on perd la liste email, objectif du projet) ; garder les opt-in sans limite (non conforme au repère CNIL).
**Conséquence :** une purge manuelle (ou script interne) début février 2027, à planifier hors v1.
**Se rouvre si :** —

### D-025 — Arrivée depuis Instagram
**Choix :** la landing tient sans scroll sur un écran 375×667, champ email `type=email` + `autocomplete=email`, champ code `inputmode=numeric autocomplete=one-time-code`. La session est stockée par Convex Auth (localStorage) : si la personne ferme l'app Instagram et revient par le lien, elle doit refaire un code — accepté.
**Se rouvre si :** trop de gens se plaignent de devoir se reconnecter.
