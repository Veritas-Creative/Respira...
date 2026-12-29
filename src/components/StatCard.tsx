import clsx from 'clsx'
import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: string
  sub?: string
  icon?: ReactNode
  highlight?: boolean
  className?: string
}

export default function StatCard({ label, value, sub, icon, highlight, className }: StatCardProps) {
  return (
    <div
      className={clsx(
        'glass-card p-4 flex flex-col gap-1 transition-transform duration-200 active:scale-[0.98]',
        highlight && 'border-tinta/30 bg-tinta/5',
        className
      )}
    >
      {icon && (
        <div className="text-azul mb-1">{icon}</div>
      )}
      <p className="text-suave text-xs font-medium">{label}</p>
      <p className={clsx('text-2xl font-bold leading-tight', 'text-tinta')}>
        {value}
      </p>
      {sub && <p className="text-suave text-xs">{sub}</p>}
    </div>
  )
}
