'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, FileText, Printer } from 'lucide-react'
import { AO_SALVAR, loadAppData } from '@/lib/storage'
import { reportData } from '@/lib/report'
import { contextLabel } from '@/lib/insights'
import { medicalNotice, medicationLabels, treatmentKinds } from '@/data/cessation'
import { defaultTriggers, strategyOptions } from '@/data/triggers'
import type { AppData } from '@/types'

const fmtDate = (date: string) => date.split('-').reverse().join('/')
const pct = (part: number, total: number) => total ? Math.round(100 * part / total) + '%' : 'Não calculado'
const dec = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

export default function ReportPage() {
  const [data, setData] = useState<AppData | null>(null)
  const [period, setPeriod] = useState<7 | 30 | 90>(30)
  const [includeNotes, setIncludeNotes] = useState(false)
  const [includeName, setIncludeName] = useState(false)
  useEffect(() => {
    const reload = () => setData(loadAppData())
    reload()
    window.addEventListener(AO_SALVAR, reload)
    window.addEventListener('storage', reload)
    return () => { window.removeEventListener(AO_SALVAR, reload); window.removeEventListener('storage', reload) }
  }, [])
  if (!data) return <main className="p-6 text-suave">Preparando relatório…</main>
  if (!data.profile) return <main className="p-6"><p>Crie seu perfil antes de gerar um relatório.</p><Link href="/onboarding" className="underline">Começar</Link></main>
  const r = reportData(data, period)
  const profile = data.profile
  return (
    <main className="mx-auto w-full max-w-2xl p-4 pb-10">
      <section className="relatorio-controles mb-4 flex flex-col gap-3">
        <div className="flex items-center gap-3"><Link href="/plan" aria-label="Voltar ao meu plano" className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-tinta/20"><ArrowLeft size={20}/></Link><FileText size={22} className="text-azul"/><h1 className="text-xl font-bold">Relatório para consulta</h1></div>
        <div className="glass-card p-4 flex flex-col gap-3">
          <label className="text-sm font-semibold flex flex-col gap-1">Período <select value={period} onChange={e => setPeriod(Number(e.target.value) as 7|30|90)} className="rounded-xl border border-tinta/20 bg-fundo p-3 text-base"><option value={7}>Últimos 7 dias</option><option value={30}>Últimos 30 dias</option><option value={90}>Últimos 90 dias</option></select></label>
          {profile.name && <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-azul h-4 w-4" checked={includeName} onChange={e => setIncludeName(e.target.checked)}/> Incluir meu nome</label>}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-azul h-4 w-4" checked={includeNotes} onChange={e => setIncludeNotes(e.target.checked)}/> Incluir observações e anotações pessoais</label>
          <button className="rounded-xl bg-acao text-sobre p-3 flex min-h-12 items-center justify-center gap-2 text-sm font-semibold" onClick={() => window.print()}><Printer size={18}/> Salvar em PDF ou imprimir</button>
          <p className="text-xs text-suave">Na janela de impressão, selecione Salvar como PDF. O relatório é preparado no seu aparelho. Revise as informações antes de compartilhar.</p>
        </div>
      </section>

      <article className="relatorio-medico bg-cartao border border-tinta/15 rounded-2xl p-4 sm:p-6 text-sm leading-relaxed break-words">
        <header className="border-b border-tinta/15 pb-3 mb-4">
          <p className="font-bold text-xl">Respira</p>
          <h2 className="text-lg font-bold">Acompanhamento de cessação do tabagismo</h2>
          <p>Período: {fmtDate(r.from)} a {fmtDate(r.to)} ({period} dias)</p>
          <p className="text-xs text-suave">Gerado em {new Date(r.generatedAt).toLocaleString('pt-BR')} · Dados informados pela pessoa, sem validação clínica.</p>
          {includeName && profile.name && <p>Nome: {profile.name}</p>}
        </header>

        <section className="relatorio-secao">
          <h3>Perfil e objetivos</h3>
          <p>Consumo habitual informado no perfil: {profile.cigarettesPerDay} cigarro(s)/dia.</p>
          <p>Modo escolhido: {profile.mode === 'quit' ? 'Parar de fumar' : 'Reduzir com objetivo de parar'}</p>
          <p>Último cigarro registrado: {new Date(profile.lastSmoked).toLocaleString('pt-BR')} (horário informado, não confirmado).</p>
          <p>Data escolhida para parar: {r.currentPlan?.targetDate ? fmtDate(r.currentPlan.targetDate) : 'Não informada'}</p>
          {includeNotes && (r.currentPlan?.reason || profile.quitReason) && <p>Motivação: {r.currentPlan?.reason || profile.quitReason}</p>}
          {r.currentPlan?.nextAppointment && <p>Próxima consulta informada: {fmtDate(r.currentPlan.nextAppointment)}</p>}
        </section>

        <section className="relatorio-secao">
          <h3>Resultados do período</h3>
          <p>Registros no diário: {r.entries.length} · Sem fumar no episódio: {r.resisted} · Episódios em que informou ter fumado: {r.smoked}.</p>
          <p>Proporção de registros resistidos: {pct(r.resisted, r.entries.length)}.</p>
          <p>Dias com quantidade de cigarros informada: {r.daysWithCount} de {period}.</p>
          <p>Total nos dias preenchidos: {r.daysWithCount ? r.totalCigarettes : 'Não informado'} · Média nesses dias: {r.average === undefined ? 'Não informada' : dec(r.average)}.</p>
          {r.entries.some(e => e.relapse) && <p>Períodos sem fumar antes dos episódios registrados: {r.entries.filter(e => e.relapse).map(e => e.relapse!.previousStreakDays + 'd ' + e.relapse!.previousStreakHours + 'h').join('; ')}.</p>}
          <p className="text-xs text-suave">Um episódio de fumar não equivale necessariamente a um cigarro. Dias sem registro não equivalem a abstinência. Quantidades diárias não são inferidas a partir do diário.</p>
        </section>

        <section className="relatorio-secao">
          <h3>Gatilhos e contexto</h3>
          {([['trigger', 'Gatilhos', r.triggers], ['mood', 'Sentimentos', r.moods], ['where', 'Locais', r.locations]] as const).map(([kind, label, values]) => <div key={kind} className="mb-2"><p className="font-semibold">{label}</p>{values.length ? <ul className="list-disc pl-5">{values.map(item => <li key={item.id}>{contextLabel(kind, item.id)}: {item.smoked} de {item.total} registros com relato de fumar.</li>)}</ul> : <p className="text-suave">Não informado.</p>}</div>)}
          {r.patterns.length > 0 && <><p className="font-semibold">Padrões dos últimos 30 dias (janela fixa)</p><ul className="list-disc pl-5">{r.patterns.map(i => <li key={i.kind+i.id}>{i.label}: {i.smoked}/{i.total} registros com relato de fumar, em {i.days} dias distintos.</li>)}</ul><p className="text-xs text-suave">Associações observadas, sem inferência causal ou previsão.</p></>}
        </section>

        <section className="relatorio-secao">
          <h3>Estratégias e tentativas</h3>
          {r.strategies.length ? <ul className="list-disc pl-5">{r.strategies.map(s => <li key={s.id}>{strategyOptions.find(x => x.id === s.id)?.label ?? s.id}: {s.tried} tentativa(s); {s.helped} ajudaram, {s.notHelped} não ajudaram, {s.tried-s.helped-s.notHelped} sem avaliação conclusiva.</li>)}</ul> : <p>Não informado.</p>}
          {includeNotes && r.currentPlan && <ul className="mt-2 list-disc pl-5">{Object.entries(r.currentPlan.strategies).filter(([,action]) => action.trim()).map(([id, action]) => <li key={id}>{defaultTriggers.find(t => t.id===id)?.label ?? id}: {action}</li>)}</ul>}
          {includeNotes && r.plans.length > 0 && <><p className="font-semibold mt-2">O que poderia ajudar na próxima vez</p><ul className="list-disc pl-5">{r.plans.map((plan, idx) => <li key={idx}>{plan}</li>)}</ul></>}
        </section>

        <section className="relatorio-secao">
          <h3>Tratamentos registrados</h3>
          {r.treatments.length ? <ul className="list-disc pl-5">{r.treatments.map(t => <li key={t.id} className="mb-1"><b>{t.name}</b> ({treatmentKinds[t.kind]}), início: {t.startDate ? fmtDate(t.startDate) : 'não informado'}, término: {t.endDate ? fmtDate(t.endDate) : 'não informado'}.{includeNotes && t.instructions ? ' Orientação anotada: ' + t.instructions : ''}</li>)}</ul> : <p>Nenhum registro de tratamento no período.</p>}
          <p>Uso diário declarado: conforme orientação em {r.adherence.conforme} dia(s), em parte em {r.adherence.parcial}, não utilizou em {r.adherence.nao}; não informado/não se aplica em {r.checkIns.length-r.adherence.conforme-r.adherence.parcial-r.adherence.nao} dia(s) preenchido(s).</p>
          <p className="text-xs text-suave">O aplicativo não avalia eficácia, interação, segurança ou necessidade de medicamento.</p>
        </section>

        <section className="relatorio-secao">
          <h3>Sintomas relatados</h3>
          {r.symptoms.length ? <ul className="list-disc pl-5">{r.symptoms.map(([label, count]) => <li key={label}>{label}: {count} dia(s) informado(s)</li>)}</ul> : <p>Nenhum sintoma informado nos registros incluídos.</p>}
          <p className="text-xs text-suave">Sintomas autorrelatados; não confirmam síndrome de abstinência ou diagnóstico.</p>
        </section>

        <section className="relatorio-secao">
          <h3>Acompanhamento diário</h3>
          {r.checkIns.length ? <table className="relatorio-tabela w-full text-left text-xs"><thead><tr><th>Data</th><th>Cigarros informados</th><th>Tratamento</th></tr></thead><tbody>{[...r.checkIns].sort((a,b) => a.date.localeCompare(b.date)).map(c => <tr key={c.date}><td>{fmtDate(c.date)}</td><td>{c.cigarettes ?? 'Não informado'}</td><td>{medicationLabels[c.medication]}</td></tr>)}</tbody></table> : <p>Sem acompanhamento diário no período.</p>}
          {includeNotes && r.checkIns.some(c => c.notes.trim()) && <ul className="mt-2 list-disc pl-5">{r.checkIns.filter(c => c.notes.trim()).map(c => <li key={c.date}>{fmtDate(c.date)}: {c.notes}</li>)}</ul>}
        </section>
        {includeNotes && r.entries.some(e => e.notes || e.relapse?.whatHappened) && <section className="relatorio-secao"><h3>Anotações do diário</h3><ul className="list-disc pl-5">{r.entries.filter(e => e.notes || e.relapse?.whatHappened).map(e => <li key={e.id}>{new Date(e.timestamp).toLocaleString('pt-BR')}: {e.notes || e.relapse?.whatHappened}</li>)}</ul></section>}
        <footer className="mt-4 pt-3 border-t border-tinta/15 text-xs text-suave">{medicalNotice} Este documento não é laudo médico. Contém informações pessoais: compartilhe apenas com quem desejar.</footer>
      </article>
    </main>
  )
}
