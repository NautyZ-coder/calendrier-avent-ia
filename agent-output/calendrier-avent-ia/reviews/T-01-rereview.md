# Re-revue indépendante — T-01 (corrections de la revue 1)

**Verdict : PASSE** — sous une condition de merge (C1) : committer `decisions.md` (D-019, D-021, D-028) sur `t-01` avant tout merge, push ou passage du repo en public. Sans ce commit, la branche contient un texte juridique qu'aucune décision commitée ne justifie, et AC-017 échoue sur `t-01` (voir d).

- Relecteur : agent gate. N'a écrit ni le code ni les corrections. Date : 04/12/2026.
- Objet : `t-01` @ `30c2853` (`fix: mentions RGPD et retours de revue T-01`), diff `61e61f7..t-01`.
- Méthode : `git clone` local propre dans le scratchpad, `npm ci`, typecheck, build de prod, `PORT=4318 node .output/server/index.mjs`, Playwright 1.65.2 `channel: 'chrome'` (Chrome 158.0.8127.88), contextes vierges `isMobile`. Les preuves de l'exécutant (`T-01-fix-evidence/`) n'ont pas été utilisées.
- Artefacts : `reviews/T-01-rereview-evidence/`. Le script `rr.cjs` permet de rejouer (`PWDIR=<dossier playwright> node rr.cjs <dossier sortie>`). Serveur arrêté à la fin (`server-stopped.txt`).

## a) Gate statique — VERT

| Étape | Résultat | Preuve |
|---|---|---|
| `npm ci` | exit 0, 0 vulnérabilité | sortie console (clone `rereview-t01`) |
| `npm run typecheck` | `EXIT=0` | `typecheck.txt` |
| `npm run build` | `EXIT=0`, `git status` propre après build (`routeTree.gen.ts` identique) | `build.txt` |

## b) Constats de la revue 1

| Constat | Statut | Preuve | Sévérité restante |
|---|---|---|---|
| **B1** Durée/finalités | **Corrigé** | voir détail ci-dessous | — |
| **N1** Alias inutilisés | **Corrigé** | `fix-diff.patch` : `imports` retiré de `package.json`, `paths` retiré de `tsconfig.json`, `resolve.tsconfigPaths` retiré de `vite.config.ts`. `grep -rnE "from ['\"](#\|@)/" src` : aucun résultat. Typecheck et build verts sans eux. | — |
| **N2** Mentions (partie faisable sans Brice) | **Corrigé en grande partie** | Resend cité (`mentions.tsx:17`), transferts hors UE (`:19-23`), accès/rectification/suppression (`:52`), canal Instagram ou réponse à un email (`:56-57`, identique à D-021 modifié), CNIL (`:60-61`). Reste : la tâche « compléter les mentions avant T-06 » n'a pas été ajoutée à `tasks.md` (aucune occurrence). Éditeur et adresses des hébergeurs : attendent Brice. | NON BLOQUANT (T-01), BLOQUANT avant T-06 |
| **N4** 404 nue | **Corrigé** | `/nexiste-pas` → HTTP 404, `lang=fr`, h1 « Cette page n'existe pas. », lien « Retour au calendrier » → `/` (clic vérifié, retour sur `/`). `playwright-results.json` → `notFound` ; `notfound-375.png` vu. | — |
| **N5** Bordure du champ | **Corrigé** | bordure calculée `rgb(74, 45, 99)` (clay) sur fond blanc, contraste largement > 3:1. `styles.css:109-116`. | — |
| **N6** Favicon | **Corrigé** | `/favicon.svg` → 200 `image/svg+xml` (`curl.txt`), `<link rel="icon" href="/favicon.svg">` présent, 0 erreur console sur `/` et `/mentions`. `/favicon.ico` reste en 404 en requête directe, mais Chrome ne le demande plus. | INFO |

### Détail B1 — `src/routes/mentions.tsx` comparé à D-028 et D-021 (version du disque)

| Élément | D-028 / D-021 | Page | Écart |
|---|---|---|---|
| Finalités | code, rappel quotidien, emails de Brice (les 2 derniers seulement si case cochée) | `:31-37`, même liste, même condition | aucun |
| Durée opt-in | jusqu'à la désinscription, au plus 3 ans après le dernier contact venant de la personne | `:40-43` « jusqu'à ta désinscription, et au plus 3 ans après ton dernier contact » | aucun sur le fond |
| Durée sans opt-in / désinscrit | compte, calendrier, ouvertures supprimés après le 31/01/2027 | `:44-48`, à l'identique | aucun |
| Canal de suppression | message Instagram à @brice_lowcode ou réponse à un email du calendrier, pas d'adresse en clair | `:55-58`, à l'identique, aucune adresse | aucun |
| CNIL | (non décidé, obligation art. 13.2.d) | `:59-62`, lien `https://www.cnil.fr` | affirmation exacte |

L'ancienne promesse (« supprimées après le calendrier ») a disparu. La page ne contredit plus le consentement marketing. Capture `mentions-375.png` relue : texte complet, lisible, pas de débordement.

## Nouveaux constats

### C1 — CONDITION DE MERGE — Les décisions qui justifient la correction ne sont pas commitées
`git show t-01:…/decisions.md` ne contient ni D-028, ni D-021 modifié (canal Instagram), et garde `calendrier@[domaine-d-envoi]` à la ligne 58. Le code de `30c2853` applique donc des décisions qui n'existent que sur le disque (`decisions-uncommitted.diff`). C'est contraire à la règle du projet (« la décision s'ajoute AVANT d'être codée »). Le fond est correct.
**Correction :** committer `decisions.md` sur `t-01` avant merge. Au passage, D-028 est rangée entre D-027 et D-025 : ordre à revoir, c'est cosmétique.

### N9 — NON BLOQUANT (T-01), à trancher avant T-06 — La garantie des transferts est affirmée sans décision ni vérification
`mentions.tsx:21-22` : « Ce transfert est encadré par leurs clauses contractuelles types. » Aucune décision de `decisions.md` ne le dit, et D-028 n'en parle pas. Je n'ai pas pu vérifier l'affirmation. Vercel s'appuie surtout sur le Data Privacy Framework UE–États-Unis, avec des clauses contractuelles types en appui. Pour Convex, la région de déploiement est encore inconnue (une région UE existe peut-être), donc « peuvent » reste prudent. Pour Resend, il faudrait lire son DPA. Rien n'indique que la phrase soit fausse, mais elle vient de l'agent qui a codé. C'est exactement le schéma que `tasks/lessons.md` vient d'interdire.
**Correction :** ajouter une ligne à D-028 (ou une D-029) avec la garantie réelle de chaque prestataire, relevée dans son DPA, puis aligner la phrase. Formulation sûre en attendant : « … encadré par les garanties prévues par le RGPD (DPF ou clauses contractuelles types, selon le prestataire) ».

### N10 — INFO — Petites imprécisions du texte, qui viennent de D-028 elle-même
- « Données collectées : ton consentement **aux rappels** » (`:27`). La case couvre aussi les emails de Brice. Il faudrait écrire « ton consentement aux rappels et aux emails » pour coller à D-021.
- D-028 ne dit rien du compte et du calendrier d'un inscrit opt-in après le 31/01/2027 (seul l'email est cité). Elle ne dit pas non plus quand on supprime une personne qui se désinscrit après cette date. La page reprend D-028 telle quelle, donc pas d'écart de code. Il manque seulement une ligne dans la décision.
- « Tu te désinscris avec le lien présent dans chaque email » (`:53`, texte d'origine). L'email du code de connexion portera-t-il ce lien ? Point à vérifier en T-02.
- Le droit d'opposition n'est pas nommé (la désinscription le couvre pour la prospection). À traiter dans le lot N2 avant T-06.

### N11 — INFO — Léger hors-périmètre
`styles.css:110` ajoute `input[inputmode='numeric']` au style des champs. Ce champ (code) n'existe pas en T-01 : c'est du préparatoire pour T-02. Sans effet, mais non demandé.

### N3 (rappel, hors périmètre demandé) — avant que le repo devienne public
`plans/T-01.md:5` contient toujours le chemin local `/Users/brice/…`. L'email de `decisions.md:58` disparaît avec C1.

## c) Régressions — AC-001 rejouée sur la build de prod servie en local

| Contrôle | 375×667 | 320×568 (info) |
|---|---|---|
| `scrollHeight` / `innerHeight` | 667 / 667 | 568 / 568 |
| h1, email, case, bouton, lien mentions dans le viewport | oui (lien à 637-654) | oui (lien à 538-555) |
| Email `type=email autocomplete=email` | oui | oui |
| Case `checked=false`, `defaultChecked=false`, libellé D-021 exact | oui | oui |
| Bouton `disabled` | oui | oui |
| Entrée dans le champ + clic forcé sur le bouton | URL inchangée, 0 requête non-GET, case reste décochée | idem |
| Origines réseau | `http://localhost:4318` uniquement | idem |
| Erreurs console | 0 sur `/` et `/mentions` ; 1 sur `/nexiste-pas` (le 404 voulu) | 0 |

Preuves : `playwright-results.json`, `landing-375x667.png`, `landing-320x568.png` (vue : tout tient, grille de 3 rangées), `mentions-375.png` et `notfound-375.png` (vues : 404 en français, centrée, lien de retour).

## d) AC-017

- `git ls-files` sur `t-01` : ni `gifts.local.json`, ni `.env*` sauf `.env.example`, ni `.convex` (`ac017-ls-files.txt`).
- Code (tout sauf `agent-output` et le lockfile) : 0 occurrence de `gho_|eyJ|sk_|ghp_|re_…|AUTH_|@gmail|@bricechekhab` (`ac017-code.txt`).
- Docs sur `t-01` : `decisions.md:58` contient encore `calendrier@[domaine-d-envoi]`. **AC-017 échoue sur le commit** (`ac017-grep.txt`). Les autres occurrences sont des noms de variables ou des motifs de recherche.
- Arbre de travail : `decisions.md:58` ne contient plus d'adresse (« `calendrier@` + domaine vérifié »). La seule chaîne de forme email restante est `Foo@x.fr` (`:95`), un exemple fictif. Une fois `decisions.md` commité (C1), AC-017 passe.

## e) Périmètre

Fichiers modifiés par `30c2853` (`scope-files.txt`) : `package.json`, `tsconfig.json`, `vite.config.ts` (N1), `public/favicon.svg` et `__root.tsx` (N4, N6), `mentions.tsx` (B1, N2), `styles.css` (N5 et mise en forme de la liste et du 404), plus les preuves de l'exécutant. `package-lock.json` est inchangé, et `npm ci` passe. Seul hors-périmètre : N11. Fichiers non commités sur le disque : `decisions.md`, `status.md`, `tasks/lessons.md`, cohérents avec les corrections.

## Pour merger
1. C1 : committer `decisions.md` sur `t-01`.
2. Avant T-06 ou la publication du repo : N9 (garantie des transferts dans une décision), le reste de N2 (éditeur, hébergeurs, tâche dans `tasks.md`), N10, N3 (`plans/T-01.md:5`).
