import Link from 'next/link'
import { Settings } from 'lucide-react'

export default function SettingsLink() {
  return (
    <Link href="/settings" aria-label="Configurações" title="Configurações"
      className="ml-auto flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-tinta/15 bg-cartao text-tinta">
      <Settings size={20} aria-hidden="true" />
    </Link>
  )
}
