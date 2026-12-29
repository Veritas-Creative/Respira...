import Link from 'next/link'
import { Lightbulb, Target, CalendarDays, FileText } from 'lucide-react'
import type { AppData } from '@/types'
import { analyzeInsights, periodSummary } from '@/lib/insights'
import { unifiedHistory } from '@/lib/history'

const decimal = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

export default function SmartProgress({ data }: { data: AppData }) {
  const insights = analyzeInsights(unifiedHistory(data))
  const recent = periodSummary(data, 7)
  const previous = periodSummary(data, 7, new Date(), 7)
  const labels = { trigger: 'Situação', mood: 'Sentimento', where: 'Local', hour: 'Horário' }
  return (
    <>
      <section className="glass-card p-4 flex flex-col gap-3" aria-label="O que seus registros indicam">
        <div className="flex items-center gap-2">
          <Lightbulb size={21} className="text-ambar" aria-hidden="true" />
          <h2 className="font-bold">O que seus registros indicam</h2>
        </div>
        <p className="text-xs leading-relaxed text-suave">Análise local dos últimos 30 dias. Mostramos situações com pelo menos 5 registros em 3 dias diferentes e dois episódios de fumar. Não é uma previsão nem prova de causa.</p>
        {insights.length === 0 ? <div className="rounded-xl bg-fundo p-3 text-sm"><p className="font-semibold">Ainda estamos conhecendo seus padrões</p><p className="mt-1 text-suave">Registre tanto as vezes em que fumou quanto as vezes em que conseguiu não fumar. Assim a análise fica mais útil.</p><Link href="/triggers?novo=1" className="mt-3 inline-block font-semibold underline">Registrar no diário</Link></div> :
          insights.map(i => <article key={i.kind + i.id} className="border border-tinta/15 rounded-xl p-3 space-y-2">
            <p className="text-xs font-semibold text-azul">{labels[i.kind]}</p>
            <h3 className="font-bold">{i.label}</h3>
            <p className="text-sm">Você informou que fumou em <b>{i.smoked} de {i.total}</b> registros neste contexto, distribuídos em {i.days} dias.</p>
            {i.compared && <p className="text-xs text-suave">Nos outros contextos informados do mesmo tipo, foram {i.compared.smoked} de {i.compared.total} registros. A proporção registrada aqui foi maior.</p>}
            <div className="rounded-lg bg-fraco/60 p-3"><p className="flex items-center gap-1 font-semibold text-sm"><Target size={15}/> Prepare-se antes</p><p className="text-sm mt-1">{i.action}</p></div>
            {i.remembered && <p className="text-sm text-verde"><b>O que já ajudou:</b> {i.remembered.label} em {i.remembered.helped} de {i.remembered.evaluated} tentativas avaliadas neste contexto.</p>}
            <Link href={i.kind === 'trigger' ? '/plan?gatilho=' + encodeURIComponent(i.id) : '/plan'} className="min-h-11 flex items-center justify-center rounded-xl border border-tinta/20 px-3 py-2 text-sm font-semibold">Ajustar meu plano</Link>
          </article>)}
      </section>

      <section className="glass-card p-4 flex flex-col gap-3" aria-label="Consumo informado">
        <h2 className="flex items-center gap-2 font-bold"><CalendarDays size={18} className="text-azul"/> Consumo informado</h2>
        <p className="text-xs text-suave">Cigarros por dia informados no acompanhamento. Não estimamos dias ausentes.</p>
        <div className="grid grid-cols-2 gap-2">
          {[{ title: 'Últimos 7 dias', value: recent }, { title: '7 dias anteriores', value: previous }].map(({title,value}) =>
            <div key={title} className="rounded-xl bg-fundo p-3">
              <p className="text-xs text-suave">{title}</p>
              <p className="text-2xl font-bold">{value.average === undefined ? '—' : decimal(value.average)}</p>
              <p className="text-xs text-suave">{value.average === undefined ? 'Sem quantidade registrada' : 'média por dia informado'}</p>
              <p className="text-xs mt-1">{value.daysWithCount} de 7 dias informados</p>
            </div>)}
        </div>
        {recent.daysWithCount === 7 && previous.daysWithCount === 7 && <p className="text-sm font-medium">{recent.totalCigarettes < previous.totalCigarettes ? `Foram ${previous.totalCigarettes - recent.totalCigarettes} cigarros a menos registrados em comparação com a semana anterior.` : recent.totalCigarettes > previous.totalCigarettes ? `Foram ${recent.totalCigarettes - previous.totalCigarettes} cigarros a mais registrados. Vale revisar o que mudou na sua rotina.` : 'O total registrado ficou igual nas duas semanas.'}</p>}
        {(recent.daysWithCount < 7 || previous.daysWithCount < 7) && <p className="text-xs text-suave">A comparação de totais será exibida quando houver quantidade informada em todos os dias das duas semanas.</p>}
        <Link href="/plan" className="rounded-xl bg-acao text-sobre p-3 text-center text-sm font-semibold">Registrar meu dia</Link>
      </section>

      <Link href="/report" className="glass-card p-4 flex items-center gap-3"><FileText size={22} className="text-azul"/><div><p className="font-semibold">Relatório para consulta médica</p><p className="text-xs text-suave">Leve seus registros para conversar com o profissional.</p></div></Link>
    </>
  )
}
