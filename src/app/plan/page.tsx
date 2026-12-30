'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { CalendarDays, ClipboardList, FileText, Plus, Trash2, CheckCircle2, BookOpen, Pill, Target, Bell } from 'lucide-react'
import BottomNav from '@/components/BottomNav'
import SettingsLink from '@/components/SettingsLink'
import { defaultTriggers } from '@/data/triggers'
import { medicalNotice, medicationLabels, sources, symptoms, techniques, treatmentKinds } from '@/data/cessation'
import { analyzeInsights } from '@/lib/insights'
import { unifiedHistory } from '@/lib/history'
import { AO_SALVAR, deletePlanRecord, getStorageError, loadAppData, saveCheckIn, saveQuitPlan, saveTreatment } from '@/lib/storage'
import { localDateKey } from '@/lib/dates'
import type { AppData, DailyCheckIn, QuitPlan, TreatmentRecord } from '@/types'

const field = 'w-full min-h-11 rounded-xl border border-tinta/20 bg-fundo px-3 py-2.5 text-base text-tinta'
const primary = 'min-h-11 rounded-xl bg-acao px-4 py-2 font-semibold text-sobre text-sm'
const secondary = 'min-h-11 rounded-xl border border-tinta/20 px-4 py-2 font-semibold text-sm'
const blankPlan = (): QuitPlan => ({ targetDate: '', reason: '', strategies: {}, support: '', nextAppointment: '' })
const blankTreatment = (): TreatmentRecord => ({ id: '', name: '', kind: 'medicamento', startDate: '', endDate: '', instructions: '' })
const blankCheckIn = (date: string): DailyCheckIn => ({ date, symptoms: [], medication: 'nao-informado', notes: '' })
const friendlyDate = (d: string) => d.split('-').reverse().join('/')

function SectionTitle({ icon: Icon, children }: { icon: typeof CalendarDays, children: React.ReactNode }) {
  return <h2 className="flex items-center gap-2 text-base font-bold"><Icon size={18} className="text-azul" aria-hidden="true" />{children}</h2>
}

export default function PlanPage() {
  const [data, setData] = useState<AppData | null>(null)
  const [plan, setPlan] = useState<QuitPlan>(blankPlan)
  const baselinePlan = useRef<QuitPlan>(blankPlan())
  const [treatment, setTreatment] = useState<TreatmentRecord>(blankTreatment)
  const [editingTreatment, setEditingTreatment] = useState(false)
  const [checkIn, setCheckIn] = useState<DailyCheckIn>(() => blankCheckIn(''))
  const [cigarettes, setCigarettes] = useState('')
  const [notice, setNotice] = useState<{ text: string; error: boolean; area: string } | null>(null)
  const [openTrigger, setOpenTrigger] = useState('')
  const [openPlan, setOpenPlan] = useState(false)

  useEffect(() => {
    const initial = loadAppData()
    setData(initial)
    const initialPlan = initial.quitPlan ?? { ...blankPlan(), reason: initial.profile?.quitReason ?? '' }
    baselinePlan.current = initialPlan
    setPlan(initialPlan)
    const today = localDateKey(new Date())
    const todayLog = initial.checkIns?.find(c => c.date === today) ?? blankCheckIn(today)
    setCheckIn(todayLog)
    setCigarettes(todayLog.cigarettes === undefined ? '' : String(todayLog.cigarettes))
    const query = new URLSearchParams(location.search)
    const trigger = query.get('gatilho')
    if (trigger && defaultTriggers.some(t => t.id === trigger)) {
      setOpenTrigger(trigger)
      setOpenPlan(true)
    }
    const refresh = () => setData(loadAppData())
    window.addEventListener(AO_SALVAR, refresh)
    window.addEventListener('storage', refresh)
    return () => { window.removeEventListener(AO_SALVAR, refresh); window.removeEventListener('storage', refresh) }
  }, [])

  if (!data) return <main className="p-6 text-suave">Carregando seu plano…</main>
  if (!data.profile) return <main className="p-6"><p>Comece configurando seu perfil.</p><Link href="/onboarding" className="underline">Começar</Link></main>

  const today = localDateKey(new Date())
  const insights = analyzeInsights(unifiedHistory(data))
  const suggestedTriggers = [...new Set([...data.profile.triggers, ...insights.filter(i => i.kind === 'trigger').map(i => i.id), ...Object.keys(plan.strategies), openTrigger].filter(Boolean))]
  const allTriggers = defaultTriggers.filter(t => t.id !== 'outro')
  const triggers = [...allTriggers].sort((a, b) => Number(suggestedTriggers.includes(b.id)) - Number(suggestedTriggers.includes(a.id)))
  const treatments = [...(data.treatments ?? [])].sort((a, b) => Number(Boolean(a.endDate)) - Number(Boolean(b.endDate)) || b.startDate.localeCompare(a.startDate))
  const checkIns = [...(data.checkIns ?? [])].sort((a, b) => b.date.localeCompare(a.date))
  const notify = (area: string, ok: boolean, success: string) => {
    setNotice({ area, text: ok ? success : getStorageError() || 'Não foi possível salvar. Tente novamente.', error: !ok })
    setData(loadAppData())
    return ok
  }
  const message = (area: string) => notice?.area === area ? <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-rosa text-sm' : 'text-verde text-sm'}>{notice.text}</p> : null

  function submitPlan(e: FormEvent) {
    e.preventDefault()
    // Preserve campos que outro aparelho alterou enquanto a pessoa escrevia.
    const latest = loadAppData().quitPlan ?? baselinePlan.current
    const merged: QuitPlan = { ...latest, strategies: { ...latest.strategies } }
    for (const key of ['targetDate', 'reason', 'support', 'nextAppointment'] as const) {
      if (plan[key] !== baselinePlan.current[key]) merged[key] = plan[key]
    }
    for (const [key, value] of Object.entries(plan.strategies)) {
      if (value !== baselinePlan.current.strategies[key]) merged.strategies[key] = value
    }
    if (notify('plan', saveQuitPlan(merged), 'Plano salvo. Você pode ajustá-lo quando quiser.')) {
      baselinePlan.current = merged
      setPlan(merged)
      setOpenPlan(false)
    }
  }
  function submitTreatment(e: FormEvent) {
    e.preventDefault()
    const item = { ...treatment, id: treatment.id || crypto.randomUUID(), name: treatment.name.trim() }
    if (notify('treatment', saveTreatment(item), 'Registro de tratamento salvo.')) {
      setTreatment(blankTreatment())
      setEditingTreatment(false)
    }
  }
  function selectDay(date: string) {
    if (!date) return
    const value = loadAppData().checkIns?.find(c => c.date === date) ?? blankCheckIn(date)
    setCheckIn(value)
    setCigarettes(value.cigarettes === undefined ? '' : String(value.cigarettes))
    setNotice(null)
  }
  function submitCheckIn(e: FormEvent) {
    e.preventDefault()
    const num = cigarettes === '' ? undefined : Number(cigarettes)
    if (num !== undefined && (!Number.isInteger(num) || num < 0 || num > 200)) {
      setNotice({ area: 'daily', text: 'Informe um número inteiro de 0 a 200 ou deixe em branco.', error: true })
      return
    }
    notify('daily', saveCheckIn({ ...checkIn, cigarettes: num }), 'Acompanhamento diário salvo.')
  }

  return (
    <main className="min-h-dvh bg-fundo mb-nav-curta">
      <div className="mx-auto max-w-md px-4 pt-4 pb-6 flex flex-col gap-4">
        <header className="flex items-center gap-2">
          <ClipboardList size={22} className="text-azul" aria-hidden="true" />
          <div><h1 className="text-xl font-bold">Meu plano</h1><p className="text-xs text-suave">Um passo de cada vez.</p></div>
          <SettingsLink />
        </header>

        <section className="glass-card p-4 flex flex-col gap-3">
          <SectionTitle icon={Target}>Minha meta</SectionTitle>
          <p className="text-sm text-suave">{data.quitPlan?.targetDate ? 'Data escolhida: ' + friendlyDate(data.quitPlan.targetDate) : 'Defina uma data para parar e prepare suas respostas aos gatilhos.'}</p>
          {data.quitPlan?.reason && <p className="font-semibold break-words">{data.quitPlan.reason}</p>}
          {data.quitPlan?.nextAppointment && <p className="text-sm text-suave">Próxima consulta: {friendlyDate(data.quitPlan.nextAppointment)}</p>}
          {!openPlan && <button type="button" className={primary} onClick={() => { const current = loadAppData().quitPlan ?? { ...blankPlan(), reason: data.profile?.quitReason ?? '' }; baselinePlan.current = current; setPlan(current); setOpenPlan(true) }}>{data.quitPlan ? 'Editar meu plano' : 'Montar meu plano'}</button>}
          {openPlan && (
            <form className="flex flex-col gap-3" onSubmit={submitPlan}>
              <label className="flex flex-col gap-1 text-sm font-semibold">Data que escolhi para parar <input type="date" className={field} value={plan.targetDate} onChange={e => setPlan(p => ({ ...p, targetDate: e.target.value }))} /></label>
              <label className="flex flex-col gap-1 text-sm font-semibold">Por que quero parar? <textarea className={field} maxLength={500} rows={2} value={plan.reason} onChange={e => setPlan(p => ({ ...p, reason: e.target.value }))} placeholder="Escreva com suas palavras" /></label>
              <label className="flex flex-col gap-1 text-sm font-semibold">Quem pode me apoiar? <textarea className={field} maxLength={500} rows={2} value={plan.support} onChange={e => setPlan(p => ({ ...p, support: e.target.value }))} placeholder="Pessoa de confiança, grupo ou UBS (opcional)" /></label>
              <label className="flex flex-col gap-1 text-sm font-semibold">Próxima consulta (opcional) <input type="date" className={field} value={plan.nextAppointment} onChange={e => setPlan(p => ({ ...p, nextAppointment: e.target.value }))} /></label>
              <div className="border-t border-tinta/15 pt-3">
                <h3 className="font-semibold text-sm">Quando sentir vontade, o que vou fazer?</h3>
                <p className="text-xs text-suave mt-1">Escolha um gatilho e escreva uma ação que possa experimentar.</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {triggers.map(t => <button key={t.id} type="button" aria-pressed={openTrigger === t.id} onClick={() => setOpenTrigger(t.id)} className={`rounded-full border border-tinta/20 px-3 py-2 text-xs ${openTrigger === t.id ? 'bg-acao text-sobre' : 'bg-fundo'}`}>{t.label}{plan.strategies[t.id]?.trim() ? ' ✓' : ''}</button>)}
                </div>
                {openTrigger && <label className="flex flex-col gap-1 mt-3 text-sm font-semibold">{defaultTriggers.find(t => t.id === openTrigger)?.label ?? openTrigger}: minha ação <textarea className={field} maxLength={500} rows={3} value={plan.strategies[openTrigger] ?? ''} onChange={e => setPlan(p => ({ ...p, strategies: { ...p.strategies, [openTrigger]: e.target.value } }))} placeholder={insights.find(i => i.kind === 'trigger' && i.id === openTrigger)?.action ?? 'Quando acontecer, vou…'} /></label>}
              </div>
              <div className="flex gap-2"><button className={primary} type="submit">Salvar plano</button><button type="button" className={secondary} onClick={() => setOpenPlan(false)}>Cancelar</button></div>
            </form>
          )}
          {!openPlan && Object.entries(data.quitPlan?.strategies ?? {}).filter(([,v]) => v.trim()).map(([id, action]) => <div key={id} className="rounded-xl bg-fundo p-3 text-sm"><p className="font-semibold">{defaultTriggers.find(t => t.id === id)?.label ?? id}</p><p className="break-words">{action}</p></div>)}
          {message('plan')}
        </section>

        <section className="glass-card p-4 flex flex-col gap-3">
          <SectionTitle icon={CalendarDays}>Acompanhamento diário</SectionTitle>
          <p className="text-sm text-suave">Registre a quantidade que fumou e como se sentiu. Dias sem informação não são contados como zero.</p>
          <form className="flex flex-col gap-3" onSubmit={submitCheckIn}>
            <label className="flex flex-col gap-1 text-sm font-semibold">Data <input required type="date" max={today} className={field} value={checkIn.date} onChange={e => selectDay(e.target.value)} /></label>
            <label className="flex flex-col gap-1 text-sm font-semibold">Cigarros fumados no dia (opcional) <input type="number" inputMode="numeric" min="0" max="200" step="1" className={field} value={cigarettes} onChange={e => setCigarettes(e.target.value)} placeholder="0 se não fumou; vazio se não sabe" /></label>
            <fieldset><legend className="text-sm font-semibold">Como me senti (opcional)</legend><div className="grid grid-cols-2 gap-2 mt-2">{symptoms.map(symptom => <label className="flex min-h-11 items-center gap-2 rounded-lg border border-tinta/15 p-2 text-sm" key={symptom}><input type="checkbox" className="accent-azul h-4 w-4 shrink-0" checked={checkIn.symptoms.includes(symptom)} onChange={e => setCheckIn(c => ({ ...c, symptoms: e.target.checked ? [...c.symptoms, symptom] : c.symptoms.filter(s => s !== symptom) }))} />{symptom}</label>)}</div></fieldset>
            <label className="flex flex-col gap-1 text-sm font-semibold">Uso do tratamento no dia <select className={field} value={checkIn.medication} onChange={e => setCheckIn(c => ({ ...c, medication: e.target.value as DailyCheckIn['medication'] }))}>{Object.entries(medicationLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
            <label className="flex flex-col gap-1 text-sm font-semibold">Observações (opcional) <textarea maxLength={1000} rows={2} className={field} value={checkIn.notes} onChange={e => setCheckIn(c => ({ ...c, notes: e.target.value }))} placeholder="O que gostaria de lembrar ou conversar na consulta?" /></label>
            <button type="submit" className={primary}>Salvar dia</button>
            <p className="text-xs text-suave">Para registrar o horário do último cigarro e atualizar o contador, use <Link className="underline" href="/home">Fumei agora</Link> ou o Diário. O total diário não altera o horário automaticamente.</p>
          </form>
          {message('daily')}
          {checkIns.length > 0 && <details><summary className="font-semibold text-sm cursor-pointer">Dias anteriores ({checkIns.length})</summary><ul className="mt-2 flex flex-col gap-2">{checkIns.map(c => <li key={c.date} className="flex items-center gap-2 justify-between rounded-xl bg-fundo p-2"><button type="button" onClick={() => selectDay(c.date)} className="text-left flex-1 text-sm min-h-10"><b>{friendlyDate(c.date)}</b><span className="block text-xs text-suave">{c.cigarettes === undefined ? 'Consumo não informado' : c.cigarettes + ' cigarro(s) informado(s)'}</span></button><button type="button" aria-label={'Excluir acompanhamento de ' + friendlyDate(c.date)} className="min-h-11 min-w-11 text-rosa" onClick={() => { if (confirm('Excluir este acompanhamento diário?')) { const ok = notify('daily', deletePlanRecord('acompanhamento', c.date), 'Registro removido. A nuvem será atualizada se estiver ativa.'); if (ok && c.date === checkIn.date) { setCheckIn(blankCheckIn(c.date)); setCigarettes('') } } }}><Trash2 className="mx-auto" size={17} /></button></li>)}</ul></details>}
        </section>

        <section className="glass-card p-4 flex flex-col gap-3">
          <SectionTitle icon={Pill}>Medicamentos e acompanhamento</SectionTitle>
          <p className="text-sm text-suave">Registre o apoio que está utilizando, como acompanhamento na UBS, orientação profissional, reposição de nicotina ou medicamento já indicado. Não altere medicamentos por conta própria nem use o app para decidir doses ou horários.</p>
          {treatments.map(t => <div key={t.id} className="rounded-xl bg-fundo p-3 flex flex-col gap-2 text-sm">
            <div className="flex items-start gap-2"><div className="flex-1 min-w-0"><p className="font-semibold break-words">{t.name}</p><p className="text-xs text-suave">{treatmentKinds[t.kind]}{t.endDate ? ' · Término informado: ' + friendlyDate(t.endDate) : ' · Sem término informado'}</p></div><button className="min-h-10 min-w-10 text-rosa" aria-label={'Excluir ' + t.name} onClick={() => { if (confirm('Excluir este registro de tratamento? Isso não orienta a interrupção do medicamento.')) notify('treatment', deletePlanRecord('tratamento', t.id), 'Registro removido. A nuvem será atualizada se estiver ativa.') }}><Trash2 className="mx-auto" size={17}/></button></div>
            {t.startDate && <p className="text-xs text-suave">Início: {friendlyDate(t.startDate)}</p>}
            {t.instructions && <p className="whitespace-pre-wrap break-words">{t.instructions}</p>}
            <button type="button" className={secondary} onClick={() => { setTreatment(t); setEditingTreatment(true) }}>Editar registro</button>
          </div>)}
          {!editingTreatment && <button type="button" className={secondary + ' flex items-center justify-center gap-2'} onClick={() => { setTreatment(blankTreatment()); setEditingTreatment(true) }}><Plus size={16} />Registrar tratamento ou apoio</button>}
          {editingTreatment && <form className="flex flex-col gap-3" onSubmit={submitTreatment}>
            <label className="flex flex-col gap-1 text-sm font-semibold">Tipo <select className={field} value={treatment.kind} onChange={e => setTreatment(t => ({ ...t, kind: e.target.value as TreatmentRecord['kind'] }))}>{Object.entries(treatmentKinds).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
            <label className="flex flex-col gap-1 text-sm font-semibold">Nome do tratamento ou apoio <input required className={field} maxLength={100} value={treatment.name} onChange={e => setTreatment(t => ({ ...t, name: e.target.value }))} placeholder="Nome do medicamento ou apoio" /></label>
            <div className="grid grid-cols-2 gap-2"><label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">Início <input type="date" className={field} value={treatment.startDate} onChange={e => setTreatment(t => ({ ...t, startDate: e.target.value }))}/></label><label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">Término informado <input type="date" min={treatment.startDate || undefined} className={field} value={treatment.endDate} onChange={e => setTreatment(t => ({ ...t, endDate: e.target.value }))}/></label></div>
            <label className="flex flex-col gap-1 text-sm font-semibold">Orientação recebida (opcional) <textarea className={field} maxLength={500} rows={3} value={treatment.instructions} onChange={e => setTreatment(t => ({ ...t, instructions: e.target.value }))} placeholder="Anote o que o profissional orientou" /></label>
            <div className="flex gap-2"><button type="submit" className={primary}>Salvar registro</button><button type="button" className={secondary} onClick={() => setEditingTreatment(false)}>Cancelar</button></div>
          </form>}
          {message('treatment')}
          <p className="text-xs text-suave">O SUS oferece acompanhamento para quem quer parar de fumar. Informe-se na sua UBS.</p>
        </section>

        <section className="glass-card p-4 flex flex-col gap-3">
          <SectionTitle icon={BookOpen}>Técnicas para tentar</SectionTitle>
          {techniques.map(t => <details key={t.title} className="rounded-xl border border-tinta/15 p-3">
            <summary className="cursor-pointer font-semibold text-sm">{t.title}</summary>
            <ol className="list-decimal pl-5 mt-3 space-y-2 text-sm text-suave">{t.steps.map(step => <li key={step}>{step}</li>)}</ol>
            {t.sos && <Link href="/sos" className="mt-3 inline-flex rounded-xl bg-acao px-4 py-2 text-sm font-semibold text-sobre">Iniciar SOS</Link>}
            <p className="mt-2 text-xs text-suave"><a href={sources[t.source].url} target="_blank" rel="noopener noreferrer" className="underline">{sources[t.source].label}</a></p>
          </details>)}
          <p className="text-xs text-suave">Sugestões educativas; experimente apenas o que é viável para você.</p>
        </section>

        <Link href="/settings#lembretes" className="glass-card p-4 flex items-center gap-3"><Bell size={20} className="text-azul"/><div><p className="font-semibold">Lembretes opcionais</p><p className="text-xs text-suave">Configure no seu aparelho.</p></div></Link>
        <Link href="/report" className="glass-card p-4 flex items-center gap-3"><FileText size={22} className="text-azul"/><div><p className="font-semibold">Relatório para consulta</p><p className="text-xs text-suave">Confira e salve em PDF para levar ao profissional.</p></div></Link>
        <div className="flex gap-2 text-xs text-suave"><CheckCircle2 size={16} className="shrink-0" /><p>{medicalNotice} Dados de saúde ficam neste aparelho, ou cifrados se você ativar Salvar na nuvem. O relatório é gerado aqui; compartilhe apenas se quiser.</p></div>
        <details className="text-xs text-suave"><summary className="cursor-pointer font-semibold">Fontes das orientações</summary><ul className="mt-2 space-y-2">{sources.map(source => <li key={source.url}><a href={source.url} className="underline" target="_blank" rel="noopener noreferrer">{source.label}</a></li>)}</ul></details>
      </div>
      <BottomNav />
    </main>
  )
}
