import { ConvexReactClient } from 'convex/react'

const url = import.meta.env.VITE_CONVEX_URL
if (!url) {
  throw new Error(
    "VITE_CONVEX_URL manquante : lance `npx convex dev` (ou renseigne la variable dans l'environnement de build).",
  )
}

export const convex = new ConvexReactClient(url)
