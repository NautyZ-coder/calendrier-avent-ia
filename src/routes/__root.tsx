import { HeadContent, Link, Scripts, createRootRoute } from '@tanstack/react-router'
import { ConvexAuthProvider } from '@convex-dev/auth/react'
import { convex } from '../convex'

import '@fontsource/bricolage-grotesque/latin-800.css'
import '@fontsource/hanken-grotesk/latin-400.css'
import '@fontsource/hanken-grotesk/latin-600.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: "Le calendrier de l'Avent de l'IA",
      },
      {
        name: 'description',
        content:
          "24 cadeaux tirés au hasard rien que pour toi : ressources, projets open source, accès à l'accompagnement. Une case s'ouvre chaque jour à minuit.",
      },
    ],
    links: [
      {
        rel: 'icon',
        type: 'image/svg+xml',
        href: '/favicon.svg',
      },
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

function NotFound() {
  return (
    <main className="page not-found">
      <h1>Cette page n'existe pas.</h1>
      <p>
        <Link to="/">Retour au calendrier</Link>
      </p>
    </main>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        <ConvexAuthProvider client={convex}>{children}</ConvexAuthProvider>

        <Scripts />
      </body>
    </html>
  )
}
