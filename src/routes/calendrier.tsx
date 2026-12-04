import { useEffect } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useAuthActions } from '@convex-dev/auth/react'
import { useConvexAuth, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'

export const Route = createFileRoute('/calendrier')({ component: Calendrier })

// Ordre mélangé fixe, purement visuel (le vrai tirage arrive en T-03a).
const ORDRE = [
  14, 3, 21, 8, 17, 1, 24, 11, 6, 19, 2, 13, 9, 22, 5, 16, 10, 4, 23, 12, 7,
  20, 15, 18,
]

function Calendrier() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const { signOut } = useAuthActions()
  const navigate = useNavigate()
  const me = useQuery(api.users.me, isAuthenticated ? {} : 'skip')

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      void navigate({ to: '/', replace: true })
    }
  }, [isLoading, isAuthenticated, navigate])

  if (isLoading || !isAuthenticated) {
    return (
      <main className="page" aria-busy="true">
        <p className="kicker">Chargement…</p>
      </main>
    )
  }

  return (
    <main className="page">
      <p className="kicker">Décembre 2026 · 24 cases</p>
      <h1>Ton calendrier</h1>
      {me?.email && <p className="lead">{me.email}</p>}
      <ol className="advent-grid">
        {ORDRE.map((n) => (
          <li key={n} className="case closed" aria-label={`Case ${n}, fermée`}>
            <span className="case-num">{n}</span>
            <span className="case-lock" aria-hidden="true">
              🔒
            </span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="link"
        onClick={async () => {
          await signOut()
          void navigate({ to: '/' })
        }}
      >
        Se déconnecter
      </button>
    </main>
  )
}
