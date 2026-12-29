'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { isStorageRecoveryRequired, loadAppData } from '@/lib/storage'

export default function RootPage() {
  const router = useRouter()

  useEffect(() => {
    const data = loadAppData()
    const destination = isStorageRecoveryRequired()
      ? '/recovery'
      : data.settings.hasCompletedOnboarding && data.profile ? '/home' : '/onboarding'
    router.replace(destination)
  }, [router])

  return (
    <main
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-fundo px-6 text-center text-tinta"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icons/pulmao-logo.webp" width={192} height={192} decoding="async"
        alt=""
        className="h-20 w-20 rounded-3xl"
      />
      <h1 className="text-3xl font-bold ">Respira</h1>
      <p className="text-sm text-suave">Uma vontade de cada vez.</p>
      <span className="mt-2 h-5 w-5 animate-spin rounded-full border-2 border-azul/30 border-t-verde" />
      <p className="text-xs text-tenue">Abrindo seu espaço...</p>
    </main>
  )
}
