# Re-revue indépendante T-02 : corrections B1, M1-M4, I1

**Verdict : PASSE**

B1 est corrigé, et je l'ai vérifié sur le vrai chemin : bundle de prod (`vite preview`), Chrome, déploiement DEV. Au 6e envoi, l'écran affiche exactement le message D-027. La détection ne dépend que de `err.data`. Le gate est vert. Les frontières Convex n'ont pas bougé. Il reste deux points mineurs non bloquants (R1 et R2 ci-dessous).

- Branche relue : `t-02`, commits `6b9e35e` (feat) et `7255186` (fix). Le diff du fix a été relu en entier, hors lockfile et `_generated`.
- Date : 04/12/2026, Node `v24` (`T-02-rereview-evidence/node-version.txt`).
- `T-02-fix-evidence/` n'a pas été repris : tout a été refait.

---

## a) Gate

| Contrôle | Résultat | Artefact |
|---|---|---|
| `npm ci` | OK, EXIT=0 | `T-02-rereview-evidence/npm-ci.txt` |
| `npm run typecheck` | OK, EXIT=0 | `typecheck.txt` |
| `npm run test` | 14/14, 3 fichiers, EXIT=0 | `test.txt` |
| `npm run build` | OK, EXIT=0, 0 ligne warn/error | `build.txt` |
| `npx convex dev --once` (DEV) | « Convex functions ready », EXIT=0 | `convex-dev-once.txt` (masqué) |

## b) B1 : la détection de `TROP_DE_DEMANDES`

**Corrigé.** La nouvelle fonction est `err instanceof ConvexError && err.data?.code === 'TROP_DE_DEMANDES'` (`src/routes/index.tsx:19-24`).

Pour tester le cas « trop de demandes », j'ai posé temporairement sur DEV `AUTH_RESEND_KEY` (clé factice) et `MAIL_FROM` (adresse `example.invalid`). Sans eux, on n'atteint jamais la limite. Je les ai retirés à la fin : `env-noms-apres-nettoyage.txt` ne liste plus que `JWKS`, `JWT_PRIVATE_KEY` et `SITE_URL`, comme avant.

| Preuve | Constat |
|---|---|
| `b1-ws-trop-de-demandes.txt` (vrai client WebSocket `ConvexClient`, `auth:signIn` ×6, fonction extraite du fichier source tel quel) | Appels 1 à 5 : `Error` « Resend : API key is invalid », détection = false. Appel 6 : `ConvexError`, `data={"code":"TROP_DE_DEMANDES"}`, **détection = true**. |
| même fichier, simulation prod | J'ai remplacé le message par « … Server Error » (le message ne contient plus le code) en gardant `data` : **détection = true**. La détection ne dépend que de `err.data`. Contrôles négatifs : une `Error` dont le message contient le code, une `ConvexError` `EMAIL_INVALIDE`, une `ConvexError` chaîne, `null` et `undefined` donnent tous false. |
| `b1-ui-trop-de-demandes.txt`, `burst-envoi-6.png` (bundle de prod, Chrome 375×667, 6 envois du même email) | Envois 1 à 5 : « Impossible d'envoyer le code. Vérifie ton email et réessaie. » (échec Resend). **Envoi 6 : « Trop de demandes. Attends 10 minutes puis redemande un code. »**, identique au caractère près au texte de D-027. Pas de scroll (667 = 667). `instanceof` fonctionne donc bien avec la classe `ConvexError` du bundle. |
| `b1-ws-sans-cle.txt`, `b1-ui-sans-cle.txt`, `once-envoi-1.png` (état DEV réel, sans clé Resend) | Le serveur lève une `Error` simple « AUTH_RESEND_KEY manquante… » (masquée en « Server Error » côté client). L'utilisateur voit **« Impossible d'envoyer le code. Vérifie ton email et réessaie. »** |

**Est-ce acceptable sans clé ?** Oui, ce n'est pas bloquant. L'envoi n'est pas silencieux (le plan l'exige), aucun jeton n'est consommé (l'erreur arrive avant la limite) et l'erreur est explicite dans les logs Convex. Le texte « vérifie ton email » induit en erreur sur la cause, mais ce cas ne doit pas exister en prod. À retenir pour Brice : en prod, si tout le monde voit ce message, regarder d'abord les logs Convex (clé ou `MAIL_FROM`).

Constat lié, conforme à D-027 : un échec Resend (clé invalide, panne) **consomme** un jeton, puisqu'il arrive après la limite. Pendant une panne Resend, une personne qui réessaie 5 fois est bloquée 10 minutes. C'est cohérent avec « la limite compte les demandes ». Je le signale sans le bloquer.

## c) M1 : `consent.set`

**Corrigé.** Le code est à `src/routes/index.tsx:42-64`.
- Plus d'erreur avalée : chaque échec fait un `console.error`.
- Un seul nouvel essai (deux `try` imbriqués, sans boucle), puis navigation dans tous les cas.
- Pas de double appel : `consentSent.current = true` est posé avant l'appel asynchrone. Les re-rendus et les changements de dépendances (`optIn`, `isLoading`…) repassent par `if (consentSent.current) return`. L'app n'utilise pas `StrictMode` (`git grep` vide sur `src/`). Même avec `StrictMode`, la ref survit au double montage simulé et le second passage s'arrête.
- Limites, non bloquantes : le nouvel essai est immédiat, sans délai. Après deux échecs, l'opt-in est perdu, avec seulement une trace console. Le client Convex WebSocket rejoue de lui-même les mutations après une coupure réseau, donc un vrai double échec est peu probable.
- **Non vérifié en navigateur** : il faut une connexion réelle, donc un vrai email.

## d) M2 : test du branchement vers la limite

J'ai fait 5 mutations de `convex/ResendOTP.ts` (`mutants-ResendOTP.txt`). Le fichier a été restauré à l'identique (`diff -q`), `git status` ne montre aucune modification sous `convex/`, et la suite est revenue à 14/14.

| Mutant | Détecté ? |
|---|---|
| A : suppression de l'appel à `otpLimit.check` | **Oui** (2 tests rouges) |
| B : `send` avant `check` | **Oui** (2 rouges) |
| C : `sendVerificationRequest` envoie directement, sans passer par `verifierPuisEnvoyer` | **Non** (14/14 vert) |
| D : suppression du contrôle `EMAIL_INVALIDE` | **Oui** (1 rouge) |
| E : `ctx` absent → envoi sans limite | **Non** (14/14 vert) |

**Ordre conservé** : normalisation, puis `ctx`, puis limite, puis envoi. C'est le même ordre qu'avant le refactor, et l'erreur « ctx absent » est toujours levée.

**Contrôle `apiKey`/`from`** : il était déjà avant la limite dans `6b9e35e`, mais après la normalisation. Il est maintenant **avant la normalisation**. Seule conséquence : si la configuration manque, un email non normalisé reçoit « AUTH_RESEND_KEY manquante » au lieu de `EMAIL_INVALIDE`. **Une demande sans clé ne consomme aucun jeton**, ni avant ni après : vérifié en direct, aucune `TROP_DE_DEMANDES` dans `b1-ws-sans-cle.txt`. La sémantique de la limite est inchangée. Impact nul en prod.

## e) Trailers

- `7255186` (fix) : `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Conforme.
- `6b9e35e` (feat) : `Claude Sonnet 5.5`. M3 reste ouvert : non bloquant si on squash au merge avec le bon trailer, sinon il faut réécrire avant de pousser.

## f) Régressions

| Contrôle | Résultat | Artefact |
|---|---|---|
| AC-005 (bundle de prod, Chrome, session vierge) | **PASS** : URL finale `/`, grille jamais affichée | `ac005-ac001.txt`, `ac005-final.png` |
| AC-001 étape email 375×667 | **PASS** : scrollHeight 667 = innerHeight, case non pré-cochée, libellé D-021. Même chose avec le message d'erreur affiché. | `ac005-ac001.txt`, `ac001-email.png`, `burst-envoi-6.png` |
| Frontières Convex (sondes HTTP sur DEV) | `otpLimit:check` refusé depuis le public (interne). `consent:set` sans session → `ConvexError NON_CONNECTE`. `consent:set` avec un `userId` en plus → refusé par le validator. `users:me` sans session → `null`. Le fix ne touche ni `otpLimit.ts`, ni `consent.ts`, ni `users.ts`, ni `auth.ts`, ni `schema.ts`, ni `calendrier.tsx`. | `frontiere-dev.txt` |
| AC-017 | **PASS**. Le `git grep` demandé ne trouve que des motifs de recherche dans les docs et les preuves, jamais une valeur. `src/`, `convex/` et `public/` : 0 occurrence. Nom de déploiement, hôte et équipe : présents dans 0 fichier suivi et dans 0 fichier non suivi ou modifié sous `agent-output/` et `tasks/` (46 fichiers examinés, y compris les miennes). Seul le nom du *projet* Convex apparaît, et il est identique au nom du repo public. **I1 résolu** : `status.md` ne contient plus le nom du déploiement. | `ac017.txt` |

## g) Périmètre

Le fix touche : `src/routes/index.tsx` (B1, M1), `convex/ResendOTP.ts` + `ResendOTP.test.ts` (M2), suppression de `convex/README.md` et ajout de la ligne `convex/README.md` au `.gitignore` (I2, pour que la CLI ne le recommite pas), et les preuves `T-02-fix-evidence/`. **Rien d'autre.**

Les modifications non commitées de `plans/T-02.md`, `status.md` et `tasks/lessons.md` viennent du pilote, pas du fix.

---

## Résiduels non bloquants

- **R1 (mineur, test)** : le test couvre `verifierPuisEnvoyer`, pas le fait que le provider l'appelle (mutant C vert). Une régression où `sendVerificationRequest` enverrait directement passerait la suite. On peut le fermer plus tard avec un test de `ResendOTP.sendVerificationRequest` sur un `ctx` factice et un `Resend` mocké, ou en extrayant le corps entier.
- **R2 (mineur, test)** : la branche « ctx absent » n'est pas testée (mutant E vert).
- **M3** : trailer du premier commit (voir e).
- **Info** : un échec Resend consomme un jeton (voir b). Le message affiché sans clé induit en erreur sur la cause (voir b).

## NON VÉRIFIÉ (il faut un vrai email, non bloquant)

- AC-001 étape code (375×667)
- AC-002 (réception du code à 8 chiffres, expéditeur `MAIL_FROM`, 15 min)
- AC-003 (mauvais code refusé)
- AC-005b (déconnexion)
- AC-019 / AC-020 en navigateur (opt-in enregistré après connexion)
- M1 en conditions réelles (appel unique de `consent.set` après une vraie connexion)

---

## Traces laissées sur le déploiement DEV

**Users créés par cette re-revue** (à supprimer, avec leurs `authAccounts`, `authVerificationCodes` et leurs entrées dans le rate limiter) :
- `rr.t02.sanscle@example.invalid`
- `rr.t02.ui.sanscle@example.invalid`
- `rr.t02.ws@example.invalid`
- `rr.t02.ui@example.invalid`

**Variables posées puis retirées** : `AUTH_RESEND_KEY` (valeur factice) et `MAIL_FROM` (adresse `example.invalid`). Les deux sont retirées, et la liste des noms est revenue à l'état initial.

Serveur `vite preview` (port 5198) arrêté. Rien n'a été corrigé, commité ni poussé.
