import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useAuthActions } from '@convex-dev/auth/react'
import { useConvexAuth, useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { api } from '../../convex/_generated/api'

export const Route = createFileRoute('/')({ component: Home })

const PREVIEW = [
  14, 3, 21, 8, 17, 1, 24, 11, 6, 19, 2, 13, 9, 22, 5, 16, 10, 4,
]

const MSG_TROP = 'Trop de demandes. Attends 10 minutes puis redemande un code.'
const MSG_ENVOI = "Impossible d'envoyer le code. Vérifie ton email et réessaie."
const MSG_CODE = 'Code incorrect ou expiré.'

function isTropDeDemandes(err: unknown) {
  return (
    err instanceof ConvexError &&
    (err.data as { code?: string } | undefined)?.code === 'TROP_DE_DEMANDES'
  )
}

function Home() {
  const { signIn } = useAuthActions()
  const { isAuthenticated, isLoading } = useConvexAuth()
  const setConsent = useMutation(api.consent.set)
  const navigate = useNavigate()

  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [optIn, setOptIn] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  // Vrai seulement si la connexion vient d'être faite depuis ce formulaire.
  const justSignedIn = useRef(false)
  const consentSent = useRef(false)

  useEffect(() => {
    if (isLoading || !isAuthenticated) return
    if (!justSignedIn.current) {
      // Visiteur déjà connecté : pas de consent.set.
      void navigate({ to: '/calendrier' })
      return
    }
    if (consentSent.current) return
    consentSent.current = true
    void (async () => {
      try {
        await setConsent({ optIn })
      } catch (err) {
        console.error('consent.set a échoué, nouvel essai', err)
        try {
          await setConsent({ optIn })
        } catch (err2) {
          console.error('consent.set a échoué deux fois', err2)
        }
      }
      void navigate({ to: '/calendrier' })
    })()
  }, [isLoading, isAuthenticated, navigate, optIn, setConsent])

  async function sendCode(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault()
    if (pending) return
    const normalized = email.trim().toLowerCase()
    if (!normalized) return
    setPending(true)
    setError(null)
    try {
      await signIn('resend-otp', { email: normalized })
      setEmail(normalized)
      setStep('code')
    } catch (err) {
      setError(isTropDeDemandes(err) ? MSG_TROP : MSG_ENVOI)
    } finally {
      setPending(false)
    }
  }

  async function verifyCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending) return
    const code = String(new FormData(e.currentTarget).get('code') ?? '').trim()
    setPending(true)
    setError(null)
    justSignedIn.current = true
    try {
      await signIn('resend-otp', { email, code })
    } catch {
      justSignedIn.current = false
      setError(MSG_CODE)
    } finally {
      setPending(false)
    }
  }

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

      {step === 'email' ? (
        <form onSubmit={sendCode}>
          <label>
            Ton email
            <input
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="consent">
            <input
              type="checkbox"
              name="reminders"
              checked={optIn}
              onChange={(e) => setOptIn(e.target.checked)}
            />
            Je veux recevoir le rappel du jour et les emails de Brice
          </label>
          <button type="submit" disabled={pending}>
            Recevoir mon code
          </button>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </form>
      ) : (
        <form onSubmit={verifyCode}>
          <p className="code-info">
            On t'a envoyé un code à 8 chiffres sur {email}.
          </p>
          <label>
            Ton code
            <input
              type="text"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{8}"
              maxLength={8}
              required
              autoFocus
            />
          </label>
          <button type="submit" disabled={pending}>
            Ouvrir mon calendrier
          </button>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <p className="code-links">
            <button
              type="button"
              className="link"
              onClick={() => {
                setError(null)
                setStep('email')
              }}
            >
              Changer d'email
            </button>
            <button
              type="button"
              className="link"
              disabled={pending}
              onClick={() => void sendCode()}
            >
              Renvoyer le code
            </button>
          </p>
        </form>
      )}

      <footer>
        <Link to="/mentions">Mentions &amp; données</Link>
      </footer>
    </main>
  )
}
