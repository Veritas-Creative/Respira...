'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Heart, BookOpen, BarChart2, ClipboardList } from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { href: '/home', icon: Home, label: 'Início' },
  { href: '/sos', icon: Heart, label: 'SOS' },
  { href: '/triggers', icon: BookOpen, label: 'Diário' },
  { href: '/progress', icon: BarChart2, label: 'Progresso' },
  { href: '/plan', icon: ClipboardList, label: 'Meu plano' },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-fundo pb-safe">
      <div className="mx-auto max-w-md border-t border-tinta/15 bg-fundo">
        <div className="flex items-stretch justify-around px-2 py-1.5">
          {navItems.map(({ href, icon: Icon, label }) => {
            const isActive = pathname === href || pathname.startsWith(href + '/')

            return (
              <Link
                key={href}
                href={href}
                id={`nav-${label.toLowerCase()}`}
                aria-current={isActive ? 'page' : undefined}
                className={clsx(
                  'flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] whitespace-nowrap font-semibold transition-colors',
                  isActive ? 'bg-fraco text-tinta' : 'text-suave'
                )}
              >
                <Icon size={21} strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                {label}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
