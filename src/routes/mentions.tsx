import { Link, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/mentions')({ component: Mentions })

function Mentions() {
  return (
    <main className="page mentions">
      <h1>Mentions &amp; données</h1>

      <h2>Éditeur</h2>
      <p>Brice Chekhab — @brice_lowcode</p>
      {/* [À compléter par Brice : statut, SIRET, adresse] */}
      <p className="todo">[À compléter par Brice : statut, SIRET, adresse]</p>

      <h2>Hébergement et sous-traitants</h2>
      <p>
        Site : Vercel Inc. Données : Convex, Inc. Envoi des emails : Resend.
      </p>
      <p>
        Ces trois sociétés sont américaines. Tes données peuvent donc être
        transférées hors de l'Union européenne. Ce transfert est encadré par
        leurs clauses contractuelles types.
      </p>

      <h2>Données collectées</h2>
      <p>
        Ton email, ton consentement aux rappels (facultatif) et les ouvertures
        de cases.
      </p>

      <h2>Finalité</h2>
      <p>Tes données servent à trois choses.</p>
      <ul>
        <li>T'envoyer ton code de connexion.</li>
        <li>T'envoyer le rappel quotidien, seulement si tu as coché la case.</li>
        <li>T'envoyer les emails de Brice, seulement si tu as coché la case.</li>
      </ul>

      <h2>Durée</h2>
      <p>
        Si tu as coché la case : ton email est gardé jusqu'à ta désinscription,
        et au plus 3 ans après ton dernier contact.
      </p>
      <p>
        Si tu n'as pas coché la case, ou si tu t'es désinscrit·e : ton compte,
        ton calendrier et tes ouvertures de cases sont supprimés après le 31
        janvier 2027.
      </p>

      <h2>Tes droits</h2>
      <p>
        Tu peux accéder à tes données, les corriger ou les faire supprimer. Tu
        te désinscris avec le lien présent dans chaque email.
      </p>
      <p>
        Pour exercer un droit ou supprimer ton compte : envoie un message
        Instagram à @brice_lowcode, ou réponds à un email du calendrier.
      </p>
      <p>
        Tu peux aussi faire une réclamation auprès de la CNIL :{' '}
        <a href="https://www.cnil.fr">cnil.fr</a>.
      </p>

      <footer>
        <Link to="/">Retour</Link>
      </footer>
    </main>
  )
}
