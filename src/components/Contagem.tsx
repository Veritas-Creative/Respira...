'use client'

import { useEffect } from 'react'
import { contar, podeContar } from '@/lib/contagem'

export default function Contagem() {
  useEffect(() => {
    if (!podeContar(location.hostname, navigator as Navigator & { globalPrivacyControl?: boolean })) return
    const instalado = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    void contar(instalado)
    const aoInstalar = () => void contar(true)
    window.addEventListener('appinstalled', aoInstalar)
    return () => window.removeEventListener('appinstalled', aoInstalar)
  }, [])
  return null
}
