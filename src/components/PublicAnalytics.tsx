'use client'

import { usePathname } from 'next/navigation'
import { Analytics } from '@vercel/analytics/next'

/** Não medir navegação nas telas de saúde, no relatório ou nos formulários. */
export default function PublicAnalytics() {
  const pathname = usePathname()
  if (pathname !== '/' && pathname !== '/onboarding') return null
  return <Analytics beforeSend={event => {
    try {
      const url = new URL(event.url, location.origin)
      if (url.pathname !== '/' && url.pathname !== '/onboarding') return null
      // Não enviar query ou fragmentos.
      return { ...event, url: url.origin + url.pathname }
    } catch { return null }
  }} />
}
