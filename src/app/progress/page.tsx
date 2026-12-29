'use client'

import { useEffect, useState, useCallback } from 'react'
import { loadAppData, getBestStreakDays } from '@/lib/storage'
import {
  calculateSmokeFreeSeconds,
  calculateMoneySaved,
  calculateCigarettesAvoided,
  formatCurrency,
  formatSmokeFreeTime,
} from '@/lib/stats'
import type { AppData, UserProfile, CravingLog } from '@/types'
import SmartProgress from '@/components/SmartProgress'
import { defaultTriggers } from '@/data/triggers'
import { unifiedHistory } from '@/lib/history'
import { localDateKey } from '@/lib/dates'
import Link from 'next/link'
import BottomNav from '@/components/BottomNav'
import SettingsLink from '@/components/SettingsLink'
import StatCard from '@/components/StatCard'
import { BarChart2, Trophy, TrendingUp, Zap, Target } from 'lucide-react'

export default function ProgressPage() {
  const [data, setData] = useState<AppData | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [stats, setStats] = useState({
    days: 0, hours: 0,
    moneySaved: 0,
    cigarettesAvoided: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalCravings: 0,
    totalResisted: 0,
  })
  const [topTriggers, setTopTriggers] = useState<{ id: string; label: string; emoji: string; count: number }[]>([])
  const [last14Days, setLast14Days] = useState<{ label: string; resisted: number; relapsed: number }[]>([])

  const refresh = useCallback(() => {
    const data = loadAppData()
    if (!data.profile) return
    setData(data)
    const p = data.profile
    const history = unifiedHistory(data)
    setProfile(p)

    const secs = calculateSmokeFreeSeconds(p.lastSmoked)
    const time = formatSmokeFreeTime(secs)
    const best = getBestStreakDays()

    setStats({
      days: time.days,
      hours: time.hours,
      moneySaved: calculateMoneySaved(p, secs),
      cigarettesAvoided: calculateCigarettesAvoided(p, secs),
      currentStreak: Math.floor(secs / 86400),
      bestStreak: Math.max(best, Math.floor(secs / 86400)),
      totalCravings: history.length,
      totalResisted: history.filter(l => l.resisted).length,
    })

    // Top triggers
    const triggerCount: Record<string, number> = {}
    history.forEach((l: CravingLog) => {
      if (!l.trigger || l.trigger === 'outro') return
      triggerCount[l.trigger] = (triggerCount[l.trigger] || 0) + 1
    })
    const sorted = Object.entries(triggerCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, count]) => {
        const t = defaultTriggers.find(x => x.id === id)
        return { id, label: t?.label ?? id, emoji: t?.emoji ?? '💭', count }
      })
    setTopTriggers(sorted)

    // Last 14 days chart
    const days14: { label: string; resisted: number; relapsed: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = localDateKey(d)
      const dayLogs = history.filter((l: CravingLog) => localDateKey(new Date(l.timestamp)) === key)
      days14.push({
        label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        resisted: dayLogs.filter((l: CravingLog) => l.resisted).length,
        relapsed: dayLogs.filter((l: CravingLog) => !l.resisted).length,
      })
    }
    setLast14Days(days14)
  }, [])

  useEffect(() => { refresh() }, [refresh])

  if (!profile || !data) return null

  const maxBar = Math.max(...last14Days.map(d => d.resisted + d.relapsed), 1)

  return (
    <div className="min-h-dvh bg-fundo flex flex-col pb-safe mb-nav-curta">
      <div className="max-w-md mx-auto w-full px-4 pt-4 flex flex-col gap-3">

        {/* Header */}
        <div className="flex items-center gap-2 animate-float-up">
          <BarChart2 size={20} className="text-azul" />
          <h1 className="text-xl font-bold text-tinta">Progresso</h1>
          <SettingsLink />
        </div>

        <SmartProgress data={data} />

        {/* Sequência */}
        <div className="glass-card p-4 flex justify-between items-center border-tinta/25 animate-float-up" style={{ animationDelay: '0.05s' }}>
          <div>
            <p className="text-suave text-xs font-medium">Sequência atual</p>
            <p className="text-4xl font-bold">{stats.currentStreak}</p>
            <p className="text-suave text-xs">dias consecutivos</p>
          </div>
          <div className="w-px h-12 bg-tinta/15" />
          <div className="text-right">
            <p className="text-suave text-xs font-medium flex items-center justify-end gap-1">
              <Trophy size={12} className="text-ambar" /> Melhor
            </p>
            <p className="text-3xl font-bold text-ambar">{stats.bestStreak}</p>
            <p className="text-suave text-xs">dias</p>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 animate-float-up" style={{ animationDelay: '0.1s' }}>
          <StatCard
            label="Economia estimada"
            value={formatCurrency(stats.moneySaved)}
            highlight
            icon={<TrendingUp size={16} />}
          />
          <StatCard
            label="Cigarros evitados (estimativa)"
            value={String(stats.cigarettesAvoided)}
            sub={`${Math.floor(stats.cigarettesAvoided / (profile.cigarettesPerPack || 20))} maços`}
          />
          <StatCard
            label="Vontades resistidas"
            value={String(stats.totalResisted)}
            sub={`de ${stats.totalCravings} registradas`}
            icon={<Zap size={16} />}
          />
          <StatCard
            label="Taxa de resistência"
            value={stats.totalCravings > 0 ? `${Math.round((stats.totalResisted / stats.totalCravings) * 100)}%` : '--'}
            sub="das vontades registradas"
          />
        </div>

        {/* Gráfico últimos 14 dias */}
        {last14Days.some(d => d.resisted + d.relapsed > 0) && (
          <div className="glass-card p-4 animate-float-up" style={{ animationDelay: '0.15s' }}>
            <p className="text-suave text-xs font-medium mb-4">Últimos 14 dias</p>
            <div className="flex items-end gap-1 h-20">
              {last14Days.map((d, i) => {
                const total = d.resisted + d.relapsed
                const h = total > 0 ? Math.max(6, (total / maxBar) * 72) : 4
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div aria-label={`${d.label}: ${d.resisted} resistidas, ${d.relapsed} episódios de fumar`} className="w-full rounded-t-sm overflow-hidden flex flex-col bg-fraco animate-chart-bar" style={{ height: `${h}px`, animationDelay: `${i * 25}ms` }}>
                      {total > 0 && <><div className="bg-rosa/60" style={{ height: `${d.relapsed / total * 100}%` }} /><div className="bg-folha" style={{ height: `${d.resisted / total * 100}%` }} /></>}
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="flex items-center justify-between mt-2">
              <p className="text-tenue text-xs">{last14Days[0]?.label}</p>
              <p className="text-tenue text-xs">{last14Days[13]?.label}</p>
            </div>
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-folha" />
                <span className="text-suave text-xs">Resistiu</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-rosa/60" />
                <span className="text-suave text-xs">Fumou</span>
              </div>
            </div>
          </div>
        )}

        {/* Top gatilhos */}
        {topTriggers.length > 0 && (
          <div className="glass-card p-4 animate-float-up" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center gap-2 mb-4">
              <Target size={16} className="text-ambar" />
              <p className="text-suave text-xs font-medium">Gatilhos mais frequentes</p>
            </div>
            <div className="flex flex-col gap-2.5">
              {topTriggers.map((t, i) => (
                <div key={t.id} className="flex items-center gap-3">
                  <span className="text-lg">{t.emoji}</span>
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <p className="text-tinta text-sm">{t.label}</p>
                      <p className="text-suave text-xs">{t.count}x</p>
                    </div>
                    <div className="h-1.5 bg-fraco rounded-full overflow-hidden">
                      <div
                        className="h-full bg-folha rounded-full animate-trigger-fill"
                        style={{ width: `${(t.count / topTriggers[0].count) * 100}%`, animationDelay: `${i * 70}ms` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <Link href="/triggers" className="rounded-xl border border-tinta/20 p-3 text-center text-sm font-semibold">Ver meus padrões e histórico</Link>

        {/* Saúde — linguagem conservadora, como especificado */}
        <div className="glass-card p-4 border-verde/15 animate-float-up" style={{ animationDelay: '0.25s' }}>
          <p className="text-suave text-xs font-medium mb-2">
            Acompanhamento de saúde
          </p>
          <p className="text-tenue text-xs leading-relaxed">
            As informações são educativas e baseadas no que você registrou. O Respira não diagnostica, não prescreve e não substitui um profissional de saúde.
          </p>
        </div>

      </div>
      <BottomNav />
    </div>
  )
}
