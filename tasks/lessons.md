# lessons

- 04/12/2026 — `@convex-dev/auth` : `latest` (2.x) est une réécriture sans provider Resend/OTP. Rester sur la ligne v1 (`0.0.99`, tag `v1-latest`).
- 04/12/2026 — Lien magique écarté : il s'ouvre hors du navigateur Instagram et la session se perd. Code à 8 chiffres à la place.
- 04/12/2026 — Token Convex CLI affiché en clair : `sed` BSD (macOS) ne connaît pas `\s`, le masquage n'a rien filtré. Fix : ne jamais `cat` un fichier de config pour vérifier un login (tester l'existence ou utiliser la CLI), ou masquer avec `[[:space:]]` testé d'abord sur un faux fichier.
- 04/12/2026 — Revue T-01 : l'exécutant a inventé une durée de conservation (« supprimé après le calendrier ») qui contredisait le consentement marketing. Fix : D-028 (opt-in : jusqu'à désinscription, max 3 ans ; sinon purge le 31/01/2027). Tout texte juridique doit venir de decisions.md, jamais de l'agent qui code.
- 04/12/2026 — `@convex-dev/auth@0.0.99` crée le user dès l'envoi du code : « création de compte » ne se détecte pas côté client → `marketingOptIn === undefined` (D-027).
