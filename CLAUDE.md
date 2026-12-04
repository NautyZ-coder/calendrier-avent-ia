# CLAUDE.md — Calendrier de l'Avent de l'IA

## C'est quoi
Le calendrier de l'Avent de l'IA de @brice_lowcode (décembre 2026). Chaque inscrit a **son** calendrier : 24 cadeaux (ressources, projets open source, accès à des parties de l'accompagnement) tirés au hasard sur ses 24 cases. La case N s'ouvre le N décembre à minuit, heure de Paris. Annoncé dans le reel Portrait 0047 (mot-clé CALENDRIER).

## Avant de coder
- Le plan fait foi : `agent-output/calendrier-avent-ia/` — `decisions.md` (à lire en premier), `prd.md`, `acceptance.md`, `tasks.md`, `story-review.md` (verdict PASSE le 04/12/2026).
- On implémente **tranche par tranche avec la skill `ship-story`**, dans l'ordre de `tasks.md`. Vérification avec `verify-app` avant chaque déploiement.
- Toute décision absente de `decisions.md` s'y ajoute AVANT d'être codée.

## Règles
- Stack : TanStack Start + Convex. Versions épinglées dans D-012 — `@convex-dev/auth@0.0.99` (ligne v1), jamais `latest`.
- Repo **public** : aucune clé, aucun email, aucun contenu de cadeau dans le code. Les cadeaux vivent dans `gifts.local.json` (ignoré par git) et dans la base.
- Le serveur ne renvoie jamais le contenu d'une case verrouillée ou pas encore ouverte.
- Mobile d'abord : les gens arrivent depuis le navigateur intégré d'Instagram.
- Français, ton de Brice : direct, tutoiement, zéro jargon sur la landing.
- Fin de session : mettre à jour `memory.md` et `tasks/lessons.md`.
