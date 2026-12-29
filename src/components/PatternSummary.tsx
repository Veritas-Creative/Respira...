import { defaultTriggers, moodOptions, whereOptions, strategyOptions } from '@/data/triggers'
import { analyzeHistory, formatHourBand, type HistoryEntry, type Frequency } from '@/lib/history'
import Link from 'next/link'

const labelFor = (id: string, options: ReadonlyArray<{ id: string; label: string }>) => options.find(option => option.id === id)?.label ?? id

function Group({ title, values, label }: { title: string; values: Frequency[]; label: (id: string) => string }) {
  if (!values.length) return null
  return (
    <div>
      <h3 className="text-sm font-semibold text-tinta mb-1">{title}</h3>
      <ul className="flex flex-col gap-1">
        {values.map(item => (
          <li key={item.id} className="flex justify-between gap-2 text-sm">
            <span>{label(item.id)}</span>
            <span className="text-suave text-xs shrink-0">{item.count} registros · {item.days} dias</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function PatternSummary({ entries }: { entries: HistoryEntry[] }) {
  const analysis = analyzeHistory(entries)
  const hasPatterns = Boolean(analysis.triggers.length || analysis.moods.length || analysis.locations.length || analysis.times.length)
  return (
    <section className="glass-card p-4 flex flex-col gap-4" aria-label="Meus padrões">
      <div>
        <h2 className="text-tinta font-semibold">Meus padrões</h2>
        <p className="text-suave text-xs mt-1">Nos últimos 30 dias, {analysis.total} {analysis.total === 1 ? 'registro' : 'registros'}. Mostramos repetições em pelo menos 3 dias diferentes, não previsões.</p>
      </div>
      {!hasPatterns && <p className="text-suave text-sm">Ainda não há repetições suficientes. Continue registrando quando fizer sentido para você.</p>}
      <Group title="Horários de atenção" values={analysis.times} label={formatHourBand} />
      <Group title="Gatilhos frequentes" values={analysis.triggers} label={id => labelFor(id, defaultTriggers)} />
      <Group title="Como você estava" values={analysis.moods} label={id => labelFor(id, moodOptions)} />
      <Group title="Onde aconteceu" values={analysis.locations} label={id => labelFor(id, whereOptions)} />
      <div className="border-t border-tinta/15 pt-3">
        <h3 className="text-tinta font-semibold text-sm">O que ajudou você</h3>
        {analysis.strategies.length ? (
          <ul className="mt-2 flex flex-col gap-2">
            {analysis.strategies.map(item => (
              <li key={item.id} className="rounded-xl bg-fundo p-3 text-sm">
                <p className="font-medium">{labelFor(item.id, strategyOptions)}</p>
                <p className="text-xs text-suave mt-1">{item.tried} {item.tried === 1 ? 'tentativa' : 'tentativas'} · {item.helped} ajudaram · {item.notHelped} não ajudaram</p>
                {item.tried - item.helped - item.notHelped > 0 && <p className="text-xs text-tenue">{item.tried - item.helped - item.notHelped} sem avaliação conclusiva</p>}
              </li>
            ))}
          </ul>
        ) : <p className="text-suave text-sm mt-1">Registre uma ação que você tentou e conte se ela ajudou. Assim, você poderá lembrar do que funcionou para você.</p>}
      </div>
      {analysis.plans.length > 0 && (
        <div className="border-t border-tinta/15 pt-3">
          <h3 className="font-semibold text-sm">Seus planos para a próxima vez</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {analysis.plans.map(entry => <li className="bg-fundo rounded-lg p-3 text-sm break-words" key={entry.id}>{entry.relapse?.whatCouldHelp}</li>)}
          </ul>
        </div>
      )}
      <Link href="/sos" className="rounded-xl border border-tinta/20 py-2 text-center text-sm font-semibold">Abrir SOS Vontade</Link>
    </section>
  )
}
