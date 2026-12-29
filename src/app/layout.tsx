import type { Metadata, Viewport } from 'next'
import PublicAnalytics from '@/components/PublicAnalytics'
import '@fontsource-variable/urbanist'
import NotificationScheduler from '@/components/NotificationScheduler'
import Contagem from '@/components/Contagem'
import Nuvem from '@/components/Nuvem'
import StorageRecoveryGuard from '@/components/StorageRecoveryGuard'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://respirabr.vercel.app'),
  applicationName: 'Respira',
  title: {
    default: 'Respira: Uma vontade de cada vez',
    template: '%s | Respira',
  },
  description:
    'Um app gratuito e privado para apoiar quem quer parar de fumar, registrar gatilhos e acompanhar o progresso sem culpa.',
  openGraph: {
    type: 'website',
    url: 'https://respirabr.vercel.app',
    locale: 'pt_BR',
    siteName: 'Respira',
    title: 'Respira: Uma vontade de cada vez',
    images: [{ url: '/icons/respira-og.png', width: 1200, height: 630 }],
    description: 'Apoio prático para atravessar a vontade de fumar, acompanhar seu progresso e aprender com os gatilhos. Gratuito e sem cadastro.',
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/icons/respira-og.png'],
    title: 'Respira: Uma vontade de cada vez',
    description: 'Um app gratuito para apoiar quem quer parar de fumar, sem cadastro.',
  },
  manifest: '/manifest.json',
  icons: {
    icon: [{ url: '/icons/pulmao.svg', type: 'image/svg+xml' }, { url: '/icons/pulmao-192.png', sizes: '192x192' }],
    apple: '/icons/pulmao-apple-180.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Respira',
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  themeColor: '#F4FBFE',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <body className="bg-fundo text-tinta font-sans antialiased min-h-screen">
        <StorageRecoveryGuard />
        <NotificationScheduler />
        <Nuvem>{children}</Nuvem>
        <Contagem />
        <PublicAnalytics />
      </body>
    </html>
  )
}
