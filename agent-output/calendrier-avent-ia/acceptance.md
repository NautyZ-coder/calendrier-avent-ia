# Critères d'acceptation — v1

_Chaque critère se vérifie PASS/FAIL sans interprétation. « Preview » = URL Vercel de preview + déploiement Convex dev. « Prod » = https://avent.bricechekhab.com + Convex prod (revérifié en T-06)._

## Arrivée et inscription
- **AC-001** — Sur un viewport 375×667, la landing affiche l'accroche, le champ email, la case de consentement non cochée, le bouton et le lien vers les mentions, sans scroll.
  *Vérif :* session vierge, viewport mobile, screenshot (preview en T-01, prod en T-06).
- **AC-002** — Saisir un email valide et envoyer → un email contenant un code de 8 chiffres arrive en moins de 60 s, expéditeur = `MAIL_FROM`.
  *Vérif :* adresse de test, horodater envoi et réception.
- **AC-003** — Bon code → arrivée sur `/calendrier` avec 24 cases. Mauvais code → message d'erreur, pas d'accès.
  *Vérif :* les deux cas en navigateur.
- **AC-004** — 6e demande de code pour le même email en moins de 10 min → refusée avec un message clair.
  *Vérif :* 6 envois successifs, capture du message.
- **AC-004b** — Au-delà de 300 demandes de code dans l'heure (tous emails confondus), la suivante est refusée.
  *Vérif :* test unitaire de la limite avec le rate limiter en dev (boucle de 301 appels sur la fonction de limite appelée dans `sendVerificationRequest`, D-009).
- **AC-005** — Un visiteur non connecté qui ouvre `/calendrier` est renvoyé sur `/`.
  *Vérif :* session vierge, ouvrir `/calendrier`, URL finale.
- **AC-005b** — Le bouton « Se déconnecter » ramène sur `/` ; rouvrir `/calendrier` renvoie sur `/`.
  *Vérif :* navigateur.

## Consentement
- **AC-019** — Inscription sans cocher → `users.marketingOptIn = false`. Inscription en cochant → `true` + date.
  *Vérif :* deux comptes de test, table `users`.
- **AC-020** — Reconnexion sans cocher d'un compte opt-in → valeur inchangée (`true`). Reconnexion en cochant d'un compte à `false` → passe à `true`.
  *Vérif :* table `users` avant/après.

## Tirage
- **AC-006** — `shuffle(ids, rng)` sur 24 ids distincts renvoie 24 ids distincts, tous présents ; deux graines différentes donnent deux ordres différents.
  *Vérif :* test unitaire.
- **AC-006b** — Pour chaque calendrier créé, `order` contient exactement 24 ids distincts de `gifts`.
  *Vérif :* script `npx convex run checks:calendars` → 0 calendrier invalide.
- **AC-007** — Se déconnecter puis se reconnecter avec le même email redonne exactement le même `order`.
  *Vérif :* noter `order`, déconnexion, reconnexion, comparer.
- **AC-008** — Deux connexions en parallèle avec le même email ne créent qu'un seul calendrier.
  *Vérif :* table `calendars` filtrée par userId → 1 ligne.
- **AC-016** — Si le nombre de cadeaux actifs ≠ 24, l'inscription est refusée avec « Le calendrier ouvre très bientôt » et aucun calendrier n'est créé.
  *Vérif :* en dev, désactiver un cadeau, tenter une inscription.

## Ouverture des cases
- **AC-009** — `isUnlocked(day, now)` : avec `now` = 09/12/2026 23:59:59 Paris, la case 10 est verrouillée ; avec `now` = 10/12/2026 00:00:00 Paris, elle est ouvrable ; le 10/12 à midi, les cases 1-10 sont ouvrables et 11-24 verrouillées.
  *Vérif :* tests unitaires avec `now` injecté.
- **AC-009b** — `isOver(now)` est faux le 31/01/2027 23:59 Paris et vrai le 01/02/2027 00:00 Paris ; après cette date `openDay` et l'inscription sont refusés et la landing affiche « C'est fini, rendez-vous l'an prochain ».
  *Vérif :* tests unitaires + appel `openDay` avec l'horloge simulée en dev.
- **AC-010** — Une case verrouillée ne renvoie que `{day, locked: true}` ; une case ouvrable non ouverte ne renvoie que `{day, openable: true}` — ni `title`, ni `url`, ni `slug` dans les deux cas.
  *Vérif :* inspecter la réponse réseau de `calendar.get` dans le navigateur.
- **AC-011** — `openDay(15)` appelé le 10/12 (directement, hors interface) est refusé ; aucune ligne créée dans `opens`.
  *Vérif :* appel depuis la console, erreur attendue, table `opens`.
- **AC-012** — Ouvrir une case ouvrable affiche le type (ressource / projet / accès), le titre, le texte et un lien qui s'ouvre dans un nouvel onglet ; la case reste ouverte au rechargement ; l'ouvrir deux fois ne crée qu'une ligne dans `opens`.
  *Vérif :* ouvrir, recharger, screenshot, table `opens`.
- **AC-013** — Les validators `args` de `calendar.get` et `openDay` ne contiennent aucun champ `userId` ; connecté en B, la réponse ne contient que les cases de B.
  *Vérif :* lecture de `convex/calendar.ts` (présence/absence du champ) + appel depuis le compte B.

## Rappels
- **AC-014** — Lancer le rappel du jour à la main (`npx convex run reminders:sendToday`) : un compte opt-in reçoit l'email « Case N ouverte » avec un lien de désinscription ; un compte non opt-in ne reçoit rien.
  *Vérif :* deux comptes de test en dev (preview). En prod (T-06) : réception le lendemain à 08:00 Paris ± 15 min.
- **AC-015** — `/stop?u=…&t=…` valide + clic sur « Je me désinscris » → `marketingOptIn = false`, plus de rappel au lancement suivant. Ouvrir le lien sans cliquer ne change rien. Un `t` modifié d'un caractère est refusé.
  *Vérif :* table `users` à chaque étape.

## Contenu et prod
- **AC-017** — Le repo public ne contient ni `gifts.local.json`, ni clé, ni email réel.
  *Vérif :* `git ls-files` + recherche `re_`, `AUTH_`, `@gmail`, `@bricechekhab` hors `README`/`gifts.example.json`.
- **AC-021** — En prod : exactement 24 cadeaux actifs, et les 24 `url` répondent en 200 (aucun 404).
  *Vérif :* script `npx convex run checks:gifts --prod` + requêtes HTTP sur les liens.
- **AC-018** — En prod, le parcours complet (landing → code → calendrier → ouverture de la case du jour) fonctionne dans le navigateur intégré d'Instagram sur iPhone.
  *Vérif :* lien envoyé à soi-même en DM Instagram, parcours filmé.
