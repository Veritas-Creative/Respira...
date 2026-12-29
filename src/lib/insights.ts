import type { AppData, DailyCheckIn } from '@/types'
import { localDateKey } from './dates'
import { formatHourBand, hourBand, unifiedHistory, type HistoryEntry } from './history'
import { defaultTriggers, moodOptions, strategyOptions, whereOptions } from '@/data/triggers'

export type Dimension = 'trigger' | 'mood' | 'where' | 'hour'
const labels = { trigger: defaultTriggers, mood: moodOptions, where: whereOptions }
export const contextLabel = (kind: Dimension, id: string) =>
  kind === 'hour' ? formatHourBand(id) : labels[kind].find(item => item.id === id)?.label ?? id

const triggerActions: Record<string, string> = {
  cafe: 'Experimente mudar o local ou a rotina do café. Antes de beber, deixe o cigarro longe e combine uma ação alternativa.',
  'apos-refeicao': 'Planeje o que fará ao terminar de comer: levantar, beber água ou caminhar, se puder.',
  estresse: 'Antes de uma situação difícil, reserve uma pausa, respire devagar e escolha outra atividade.',
  ansiedade: 'Faça uma pausa breve, observe a vontade sem julgamento e procure apoio se precisar.',
  tedio: 'Deixe uma atividade curta pronta para quando tiver tempo ocioso.',
  trabalho: 'Organize uma pausa em um ambiente sem fumaça e combine algo para ocupar as mãos.',
  discussao: 'Quando for possível, afaste-se da situação por alguns minutos e retome a conversa quando estiver mais calmo.',
  alcool: 'Considere evitar temporariamente bebidas ou situações em que costuma fumar. Combine uma alternativa com alguém de confiança.',
  'antes-dormir': 'Prepare uma rotina diferente para encerrar o dia, em um local sem cigarros.',
  acordar: 'Escolha o que fará ao acordar antes de pegar um cigarro: água, higiene ou outra atividade.',
  social: 'Combine apoio com alguém de confiança e, se possível, prefira um ambiente sem fumaça.',
  dirigindo: 'Antes de sair, retire cigarros de fácil alcance. Se a vontade aparecer, aguarde um local seguro para fazer uma pausa.',
}

function suggestion(kind: Dimension, id: string): string {
  if (kind === 'trigger') return triggerActions[id] ?? 'Planeje uma atividade alternativa antes que essa situação aconteça.'
  if (kind === 'hour') return 'Se puder, antecipe-se a essa faixa de horário: prepare água, uma pausa ou uma atividade que já ajudou.'
  if (kind === 'where') return 'Experimente modificar a rotina nesse ambiente ou escolher outro local sem fumaça, quando possível.'
  return 'Quando perceber esse sentimento, pare por um instante, observe a vontade e escolha uma ação alternativa.'
}

export interface Insight {
  kind: Dimension
  id: string
  label: string
  total: number
  smoked: number
  days: number
  compared?: { total: number; smoked: number }
  action: string
  remembered?: { label: string; helped: number; evaluated: number }
}

const keyOf = (kind: Dimension, e: HistoryEntry) => kind === 'hour' ? hourBand(new Date(e.timestamp)) : e[kind]
const known = (value: string | undefined): value is string => Boolean(value && value !== 'outro')

/** Janela de calendário local, incluindo hoje. Não infere consumo de dias sem registro. */
export function periodKeys(days: number, now = new Date(), offset = 0): string[] {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - offset - days + 1 + i)
    return localDateKey(d)
  })
}

export function withinPeriod(entries: HistoryEntry[], days: number, now = new Date()): HistoryEntry[] {
  const keys = new Set(periodKeys(days, now))
  return entries.filter(e => Date.parse(e.timestamp) <= now.getTime() && keys.has(localDateKey(new Date(e.timestamp))))
}

/** Associação descritiva: no mínimo 5 registros em 3 dias; comparar somente contextos informados. */
export function analyzeInsights(entries: HistoryEntry[], now = new Date()): Insight[] {
  const recent = withinPeriod(entries, 30, now)
  return (['trigger', 'hour', 'where', 'mood'] as Dimension[]).flatMap(kind => {
    const groups = new Map<string, HistoryEntry[]>()
    for (const e of recent) {
      const id = keyOf(kind, e)
      if (known(id)) groups.set(id, [...(groups.get(id) ?? []), e])
    }
    const all = [...groups.values()].flat()
    const hits: Insight[] = []
    for (const [id, group] of groups) {
      const days = new Set(group.map(e => localDateKey(new Date(e.timestamp)))).size
      const smoked = group.filter(e => !e.resisted).length
      if (group.length < 5 || days < 3 || smoked < 2) continue
      const others = all.filter(e => keyOf(kind, e) !== id)
      const otherSmoked = others.filter(e => !e.resisted).length
      // Proporção descritiva, não teste estatístico/risco causal. Pequenas amostras não geram comparação.
      const compared = others.length >= 5 && new Set(others.map(e => localDateKey(new Date(e.timestamp)))).size >= 3 &&
        smoked / group.length - otherSmoked / others.length >= 0.2
        ? { total: others.length, smoked: otherSmoked } : undefined
      const feedback = strategyOptions.map(option => {
        const evaluated = group.filter(e => e.strategy === option.id && (e.strategyFeedback === 'sim' || e.strategyFeedback === 'nao'))
        return { label: option.label, helped: evaluated.filter(e => e.strategyFeedback === 'sim').length, evaluated: evaluated.length }
      }).filter(x => x.helped >= 2 && x.helped > x.evaluated - x.helped)
        .sort((a, b) => b.helped - a.helped || b.helped / b.evaluated - a.helped / a.evaluated)
      hits.push({ kind, id, label: contextLabel(kind, id), total: group.length, smoked, days, compared, action: suggestion(kind, id), remembered: feedback[0] })
    }
    return hits.sort((a, b) => Number(Boolean(b.compared)) - Number(Boolean(a.compared)) || b.smoked - a.smoked || b.days - a.days).slice(0, 1)
  })
}

export function periodSummary(data: Pick<AppData, 'cravingLogs' | 'relapseLogs' | 'checkIns'>, days: number, now = new Date(), offset = 0) {
  const keys = periodKeys(days, now, offset)
  const dates = new Set(keys)
  const entries = unifiedHistory(data).filter(e => Date.parse(e.timestamp) <= now.getTime() && dates.has(localDateKey(new Date(e.timestamp))))
  const checkIns = (data.checkIns ?? []).filter(c => dates.has(c.date))
  const knownCounts = checkIns.filter((c): c is DailyCheckIn & { cigarettes: number } => c.cigarettes !== undefined)
  const totalCigarettes = knownCounts.reduce((sum, c) => sum + c.cigarettes, 0)
  const symptoms = new Map<string, number>()
  for (const c of checkIns) for (const symptom of c.symptoms) symptoms.set(symptom, (symptoms.get(symptom) ?? 0) + 1)
  const resisted = entries.filter(e => e.resisted).length
  return { from: keys[0], to: keys.at(-1)!, entries, resisted, smoked: entries.length - resisted, checkIns, daysWithCount: knownCounts.length,
    totalCigarettes, average: knownCounts.length ? totalCigarettes / knownCounts.length : undefined,
    symptoms: [...symptoms.entries()].sort((a, b) => b[1] - a[1]),
    adherence: { conforme: checkIns.filter(c => c.medication === 'conforme').length, parcial: checkIns.filter(c => c.medication === 'parcial').length, nao: checkIns.filter(c => c.medication === 'nao').length },
  }
}
