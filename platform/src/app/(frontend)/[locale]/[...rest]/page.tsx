import { notFound } from 'next/navigation'

/** Any unknown path inside a locale: show that locale's 404 page (not-found.tsx) inside the site layout. */
export default function CatchAll() {
  notFound()
}
