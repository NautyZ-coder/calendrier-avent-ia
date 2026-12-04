import { Link, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

const PREVIEW = [
  14, 3, 21, 8, 17, 1, 24, 11, 6, 19, 2, 13, 9, 22, 5, 16, 10, 4,
]

function Home() {
  return (
    <main className="page">
      <p className="kicker">Décembre 2026 · 24 cases</p>
      <h1>Ton calendrier de l'Avent de l'IA</h1>
      <p className="lead">
        24 cadeaux tirés au hasard rien que pour toi : ressources, projets open
        source, accès à l'accompagnement. Une case s'ouvre chaque jour à minuit.
      </p>
      <div className="grid-preview" aria-hidden="true">
        {PREVIEW.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      <form onSubmit={(e) => e.preventDefault()}>
        <label>
          Ton email
          <input
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            required
          />
        </label>
        <label className="consent">
          <input type="checkbox" name="reminders" />
          Je veux recevoir le rappel du jour et les emails de Brice
        </label>
        <button type="submit" disabled>
          Recevoir mon code
        </button>
        <p className="soon">Ouverture très bientôt</p>
      </form>
      <footer>
        <Link to="/mentions">Mentions &amp; données</Link>
      </footer>
    </main>
  )
}
