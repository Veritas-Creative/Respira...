'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { loadAppData, getStorageError, recordRelapse } from '@/lib/storage'
import {
  calculateSmokeFreeSeconds,
  formatSmokeFreeTime,
  calculateMoneySaved,
  calculateCigarettesAvoided,
  formatCurrency,
  nextSavingsMilestone,
  nextDayMark,
} from '@/lib/stats'
import { getBestStreakDays } from '@/lib/storage'
import type { UserProfile, RelapseLog, CravingLog } from '@/types'
import Pulmoes from '@/components/Pulmoes'
import SOSButton from '@/components/SOSButton'
import BottomNav from '@/components/BottomNav'
import SettingsLink from '@/components/SettingsLink'
import RelapseModal, { type RelapseFormData } from '@/components/RelapseModal'
import { formatHourBand, unifiedHistory, upcomingPattern, type Frequency } from '@/lib/history'
import { BookOpen, RotateCcw } from 'lucide-react'
import { savingsMilestones } from '@/data/milestones'
import Link from 'next/link'

export default function HomePage() {
  const router = useRouter()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [smokeFreeTime, setSmokeFreeTime] = useState({ days: 0, hours: 0, minutes: 0, secs: 0, label: '' })
  const [moneySaved, setMoneySaved] = useState(0)
  const [cigarettesAvoided, setCigarettesAvoided] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [cravingLogs, setCravingLogs] = useState<CravingLog[]>([])
  const [showRelapseModal, setShowRelapseModal] = useState(false)
  const [pattern, setPattern] = useState<Frequency>()
  const [relapseSaved, setRelapseSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [greeting, setGreeting] = useState('')

  const refreshStats = useCallback(() => {
    const data = loadAppData()
    if (!data.profile) return
    const p = data.profile
    setProfile(p)
    const secs = calculateSmokeFreeSeconds(p.lastSmoked)
    setSmokeFreeTime(formatSmokeFreeTime(secs))
    setMoneySaved(calculateMoneySaved(p, secs))
    setCigarettesAvoided(calculateCigarettesAvoided(p, secs))
    setBestStreak(getBestStreakDays())
    const history = unifiedHistory(data)
    setCravingLogs(history)
    setPattern(upcomingPattern(history))
  }, [])

  useEffect(() => {
    const data = loadAppData()
    if (!data.settings.hasCompletedOnboarding || !data.profile) {
      router.replace('/onboarding')
      return
    }
    refreshStats()

    // Live counter
    const interval = setInterval(refreshStats, 1000)
    return () => clearInterval(interval)
  }, [router, refreshStats])

  useEffect(() => {
    const hour = new Date().getHours()
    if (hour < 12) setGreeting('Bom dia')
    else if (hour < 18) setGreeting('Boa tarde')
    else setGreeting('Boa noite')
  }, [])

  useEffect(() => {
    if (!relapseSaved) return
    const timer = window.setTimeout(() => setRelapseSaved(false), 8000)
    return () => window.clearTimeout(timer)
  }, [relapseSaved])

  function handleRelapse(formData: RelapseFormData): boolean {
    if (!profile) return false
    setSaveError(null)
    const nowIso = new Date().toISOString()
    const currentSecs = calculateSmokeFreeSeconds(profile.lastSmoked)
    const currentDays = Math.floor(currentSecs / 86400)
    const currentHours = Math.floor((currentSecs % 86400) / 3600)

    const log: RelapseLog = {
      id: 'relapse-' + Date.now(),
      timestamp: nowIso,
      previousStreakDays: currentDays,
      previousStreakHours: currentHours,
      whatHappened: formData.whatHappened,
      mood: formData.mood,
      where: formData.where,
      wasAutomatic: formData.wasAutomatic ?? false,
      automaticUnreported: formData.wasAutomatic === undefined,
      whatCouldHelp: formData.whatCouldHelp,
    }

    const diaryEntry: CravingLog = {
      id: 'craving-relapse-' + Date.now(),
      timestamp: nowIso,
      trigger: formData.trigger,
      intensity: formData.intensity ?? 3,
      intensityUnreported: formData.intensity === undefined,
      resisted: false,
      mood: formData.mood || undefined,
      where: formData.where || undefined,
      notes: formData.whatHappened || undefined,
      strategy: formData.strategy,
      strategyFeedback: formData.strategy ? formData.strategyFeedback : undefined,
    }

    if (!recordRelapse(log, diaryEntry)) {
      setSaveError(getStorageError() || 'Não foi possível salvar a recaída. Seus dados não foram confirmados como salvos.')
      return false
    }

    setShowRelapseModal(false)
    setRelapseSaved(true)
    refreshStats()
    return true
  }

  if (!profile) return null

  const resisted = cravingLogs.filter(l => l.resisted).length
  const mark = nextDayMark(calculateSmokeFreeSeconds(profile.lastSmoked))
  const next = nextSavingsMilestone(moneySaved, savingsMilestones)

  return (
    <div className={`bg-fundo min-h-dvh pb-safe ${pattern || relapseSaved ? 'home-com-aviso' : ''}`}>
      {/* Tela inicial cabe inteira no celular: nada importante abaixo da barra */}
      <div className={`tela-inicio ${pattern || relapseSaved ? 'tela-inicio-com-aviso' : ''} max-w-md mx-auto w-full px-4 pt-3 flex flex-col gap-[clamp(0.5rem,1.6dvh,1rem)]`}>

        <div className="flex items-center justify-between gap-3 text-base font-semibold">
          <h1 className="truncate">{greeting}{profile.name ? `, ${profile.name}` : ''}</h1>
          {bestStreak > 0 && <p className="shrink-0 text-xs">Melhor: {bestStreak} {bestStreak === 1 ? 'dia' : 'dias'}</p>}
          <SettingsLink />
        </div>

        {/* ── TEMPO SEM FUMAR: os pulmões enchem até a próxima marca de dias ── */}
        <section aria-label="Tempo sem fumar" className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
          <Pulmoes nivel={mark.level} className="min-h-0 w-full max-w-64 flex-1 max-h-52" titulo={`Pulmões ${Math.round(mark.level * 100)}% cheios. ${mark.label}`} />
          <p className="mt-2 text-[clamp(3.25rem,11.5dvh,6.5rem)] leading-[0.85] font-bold tracking-tighter tabular-nums">{smokeFreeTime.days}</p>
          <p className="mt-2 text-xl font-bold">{smokeFreeTime.days === 1 ? 'dia' : 'dias'} sem fumar</p>
          <p className="text-base font-semibold tabular-nums">
            {String(smokeFreeTime.hours).padStart(2, '0')}h {String(smokeFreeTime.minutes).padStart(2, '0')}min {String(smokeFreeTime.secs).padStart(2, '0')}s
          </p>
          <p className="text-sm text-suave">{mark.label}</p>
          {profile.quitReason && <p className="text-sm text-suave">Motivo: {profile.quitReason}</p>}
        </section>

        {/* ── NÚMEROS ── */}
        <dl className="flex justify-between gap-3 text-sm">
          <div className="flex flex-col-reverse">
            <dt className="text-suave">economia</dt>
            <dd className="text-xl leading-tight font-bold tabular-nums">{formatCurrency(moneySaved)}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-suave">evitados</dt>
            <dd className="text-xl leading-tight font-bold tabular-nums">{cigarettesAvoided}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-suave">{resisted === 1 ? 'vontade vencida' : 'vontades vencidas'}</dt>
            <dd className="text-xl leading-tight font-bold tabular-nums">{resisted}</dd>
          </div>
        </dl>

        {/* ── PRÓXIMA CONQUISTA ── */}
        {next && (
          <div>
            <div className="flex items-center justify-between gap-2 text-sm text-suave">
              <p>Próxima conquista: <b className="text-tinta">{formatCurrency(next.amount)}</b></p>
              <p className="tabular-nums">faltam {formatCurrency(next.missing)}</p>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-vazio" role="progressbar" aria-label="Próxima conquista" aria-valuenow={Math.round(next.pct)} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-2 rounded-full bg-folha" style={{ width: `${next.pct}%` }} />
            </div>
          </div>
        )}

        {relapseSaved && <p role="status" className="text-sm text-verde">Registro salvo. Seu histórico foi preservado. <Link className="underline" href="/triggers">Ver diário</Link></p>}
        {pattern && !relapseSaved && (
          <Link href="/triggers" className="rounded-xl border border-ambar/30 bg-ambar/10 p-2 text-xs text-tinta">
            <b>Seu horário de atenção: {formatHourBand(pattern.id)}.</b> Você registrou vontades em {pattern.days} dias nessa faixa. Veja seus padrões.
          </Link>
        )}
        <SOSButton />

        {/* ── AÇÕES RÁPIDAS ── */}
        <div className="grid grid-cols-2 gap-2">
          <button id="btn-report-relapse" onClick={() => { setSaveError(null); setRelapseSaved(false); setShowRelapseModal(true) }} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-fraco px-3 text-base font-bold active:bg-vazio">
            <RotateCcw size={16} aria-hidden="true" /> Fumei agora
          </button>
          <Link href="/triggers?novo=1" id="btn-log-trigger" className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-fraco px-3 text-base font-bold whitespace-nowrap active:bg-vazio">
            <BookOpen size={16} aria-hidden="true" /> Registrar gatilho
          </Link>
        </div>
      </div>

      {/* Relapse modal overlay */}
      {showRelapseModal && profile && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-cartao rounded-3xl w-full max-w-md p-6 border border-tinta/15 max-h-[85vh] overflow-y-auto">
            <RelapseModal
              currentStreakDays={smokeFreeTime.days}
              currentStreakHours={smokeFreeTime.hours}
              saveError={saveError}
              onConfirm={handleRelapse}
              onCancel={() => setShowRelapseModal(false)}
            />
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  )
}
