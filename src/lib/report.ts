import type { AppData } from '@/types'
import { analyzeInsights, periodSummary } from './insights'
import { unifiedHistory, type HistoryEntry } from './history'

/** Relatório descritivo local; não inventa quantidades nem interpreta efeitos de medicamentos. */
export function reportData(data: AppData, days: 7 | 30 | 90, now = new Date()) {
  const summary = periodSummary(data, days, now)
  const recentPatterns = analyzeInsights(unifiedHistory(data), now)
  // AnalyzeHistory sempre usa 30 dias. Para o relatório, as frequências/estratégias
  // cobrem exatamente o período escolhido, inclusive a janela de 90 dias.
  const tally = (get: (entry: HistoryEntry) => string | undefined) => {
    const counts = new Map<string, { total: number; smoked: number }>()
    for (const e of summary.entries) {
      const key = get(e)
      if (!key || key === 'outro') continue
      const value = counts.get(key) ?? { total: 0, smoked: 0 }
      value.total++
      if (!e.resisted) value.smoked++
      counts.set(key, value)
    }
    return [...counts.entries()].map(([id, count]) => ({ id, ...count })).sort((a, b) => b.total - a.total)
  }
  const strategies = new Map<string, { tried: number; helped: number; notHelped: number }>()
  for (const e of summary.entries) {
    if (!e.strategy) continue
    const s = strategies.get(e.strategy) ?? { tried: 0, helped: 0, notHelped: 0 }
    s.tried++
    if (e.strategyFeedback === 'sim') s.helped++
    if (e.strategyFeedback === 'nao') s.notHelped++
    strategies.set(e.strategy, s)
  }
  return {
    ...summary,
    patterns: recentPatterns,
    triggers: tally(e => e.trigger),
    moods: tally(e => e.mood),
    locations: tally(e => e.where),
    strategies: [...strategies.entries()].map(([id, s]) => ({ id, ...s })).sort((a,b) => b.tried - a.tried),
    plans: summary.entries.filter(e => e.relapse?.whatCouldHelp.trim()).map(e => e.relapse!.whatCouldHelp),
    treatments: (data.treatments ?? []).filter(t => (!t.startDate || t.startDate <= summary.to) && (!t.endDate || t.endDate >= summary.from)),
    currentPlan: data.quitPlan,
    // Mantém a data de geração distinta do intervalo da análise.
    generatedAt: now.toISOString(),
  }
}
