# PRD — Calendrier de l'Avent de l'IA (v1)

_04/12/2026 — plan-product. Lié au reel Portrait 0047 (mot-clé CALENDRIER)._

## Le problème
Les gens qui suivent @brice_lowcode enregistrent des reels « 10 prompts pour… » et ne les rouvrent jamais. Ils n'ont pas de rendez-vous qui les fait revenir, et Brice n'a pas de canal à lui (la restriction DM Instagram le montre : le compte peut se faire couper du jour au lendemain).

## L'utilisateur
Le débutant-praticien de la cible Instagram : il paie déjà Claude ou ChatGPT, n'a jamais ouvert un terminal, arrive **depuis le navigateur intégré d'Instagram**, sur mobile.

## Le job (de son point de vue)
« Chaque jour de décembre, j'ouvre une case et je repars avec un truc IA concret que je peux utiliser ce soir — sans rien payer. »

## Ce que fait la v1
1. Une page publique : l'accroche + un champ email + case de consentement.
2. Connexion par **code à 8 chiffres reçu par email** (pas de lien magique : le lien s'ouvrirait hors du navigateur Instagram).
3. Chacun a **son** calendrier : à l'inscription, les 24 cadeaux sont mélangés au hasard sur ses 24 cases, et ce tirage ne bouge plus.
4. La case N s'ouvre le N décembre à 00:00 (heure de Paris). Celui qui arrive en retard voit toutes les cases passées déjà ouvrables.
5. Derrière une case : un cadeau typé **ressource**, **projet** (open source GitHub) ou **accès** (une partie de l'accompagnement), avec titre, texte court et lien.
6. Un email de rappel chaque matin (« ta case du jour est ouverte »), avec lien de désinscription.

## Objectif mesurable
Nombre d'emails inscrits avec consentement au 24/12, et taux d'ouverture de cases par inscrit. Lus dans le dashboard Convex (pas d'écran admin en v1).

## Hypothèse la plus fragile
**Brice a 24 cadeaux de qualité prêts à temps.** On est le 4 décembre, il en a annoncé « des ressources, des projets, des accès » mais aucun n'est listé. Si le stock n'existe pas, l'app est une coquille vide et la promesse du reel se retourne contre lui.
Vérification la moins chère : écrire aujourd'hui la liste des 24 titres dans `gifts.local.json` (titre + type + lien), avant la moindre ligne de code. Si la liste ne tient pas, on passe à un calendrier du 8 au 24 ou à 12 cases (décision D-020 qui se rouvre).

Deuxième hypothèse fragile : les gens donnent leur email pour ça. Le reel teste déjà l'appétit (commentaires CALENDRIER) ; si on a moins de ~50 commentaires à J+2, on garde l'app minimale.

## Non-objectifs (v1)
- Pas de tirage au sort final / concours / lot.
- Pas d'écran admin : le contenu se pousse par script de seed, les stats se lisent dans Convex.
- Pas de paiement, pas d'upsell dans l'app (le lien vers l'accompagnement vit dans les cadeaux « accès » seulement).
- Pas de partage social, pas de streak / gamification, pas de classement.
- Pas de multilingue (FR uniquement).
- Pas de connexion Google / mot de passe.
- Pas d'intégration Manychat dans l'app : Manychat envoie juste l'URL (configuré à part).
- Pas d'édition du contenu par l'utilisateur, pas de commentaires dans l'app.
- Pas d'écran « mon compte » : pas de suppression de compte ni de réglage des rappels dans l'app. Suppression sur demande par email, faite à la main par Brice dans Convex (écrit dans les mentions). Se réabonner = se reconnecter en cochant la case.
