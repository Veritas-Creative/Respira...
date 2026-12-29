import type { AppData, CravingLog, RelapseLog } from '@/types'
import { localDateKey } from './dates'

export type HistoryEntry = CravingLog & { relapse?: RelapseLog }

/** The two stored records of a relapse represent one event. Preserve both sets of details. */
export function unifiedHistory(data: Pick<AppData, 'cravingLogs' | 'relapseLogs'>): HistoryEntry[] {
  const relapses = new Map<number, RelapseLog[]>()
  for (const relapse of data.relapseLogs) {
    const time = Date.parse(relapse.timestamp)
    const list = relapses.get(time) ?? []
    list.push(relapse)
    relapses.set(time, list)
  }
  const entries: HistoryEntry[] = []
  for (const log of data.cravingLogs) {
    const time = Date.parse(log.timestamp)
    const relapse = !log.resisted ? relapses.get(time)?.shift() : undefined
    entries.push({
      ...log,
      ...(relapse ? {
        relapse,
        where: log.where || relapse.where || undefined,
        mood: log.mood || relapse.mood || undefined,
      } : {}),
    })
  }
  for (const relapse of Array.from(relapses.values()).flat()) {
    entries.push({
      id: 'historico-' + relapse.id,
      timestamp: relapse.timestamp,
      trigger: '',
      intensity: 3,
      intensityUnreported: true,
      resisted: false,
      notes: relapse.whatHappened || undefined,
      where: relapse.where || undefined,
      mood: relapse.mood || undefined,
      relapse,
    })
  }
  return entries.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
}

export interface Frequency {
  id: string
  count: number
  days: number
}

function frequency(entries: HistoryEntry[], key: (entry: HistoryEntry) => string | undefined): Frequency[] {
  const groups = new Map<string, { count: number; days: Set<string> }>()
  for (const entry of entries) {
    const id = key(entry)
    if (!id || id === 'outro') continue
    const group = groups.get(id) ?? { count: 0, days: new Set<string>() }
    group.count++
    group.days.add(localDateKey(new Date(entry.timestamp)))
    groups.set(id, group)
  }
  return Array.from(groups, ([id, group]) => ({ id, count: group.count, days: group.days.size }))
    .sort((a, b) => b.count - a.count || b.days - a.days || a.id.localeCompare(b.id))
}

export function hourBand(date: Date): string {
  return String(Math.floor(date.getHours() / 2) * 2)
}

export function formatHourBand(id: string): string {
  const start = Number(id)
  return String(start).padStart(2, '0') + 'h às ' + String((start + 2) % 24).padStart(2, '0') + 'h'
}

export function analyzeHistory(entries: HistoryEntry[], now = new Date()) {
  const day30 = new Date(now)
  day30.setDate(day30.getDate() - 30)
  const recent = entries.filter(entry => Date.parse(entry.timestamp) >= day30.getTime() && Date.parse(entry.timestamp) <= now.getTime())
  // A pattern must recur on at least three separate days, not merely three logs.
  const recurring = (groups: Frequency[]) => groups.filter(group => group.days >= 3).slice(0, 3)
  const strategies = new Map<string, { tried: number; helped: number; notHelped: number; unsure: number }>()
  for (const entry of recent) {
    if (!entry.strategy) continue
    const item = strategies.get(entry.strategy) ?? { tried: 0, helped: 0, notHelped: 0, unsure: 0 }
    item.tried++
    if (entry.strategyFeedback === 'sim') item.helped++
    if (entry.strategyFeedback === 'nao') item.notHelped++
    if (entry.strategyFeedback === 'nao-sei') item.unsure++
    strategies.set(entry.strategy, item)
  }
  return {
    total: recent.length,
    triggers: recurring(frequency(recent, entry => entry.trigger)),
    moods: recurring(frequency(recent, entry => entry.mood)),
    locations: recurring(frequency(recent, entry => entry.where)),
    times: recurring(frequency(recent, entry => hourBand(new Date(entry.timestamp)))),
    strategies: Array.from(strategies, ([id, values]) => ({ id, ...values }))
      .sort((a, b) => b.helped - a.helped || b.tried - a.tried || a.id.localeCompare(b.id)),
    plans: recent.filter(entry => Boolean(entry.relapse?.whatCouldHelp.trim())).slice(0, 3),
  }
}

export function upcomingPattern(entries: HistoryEntry[], now = new Date(), alertOnly = false): Frequency | undefined {
  const { times } = analyzeHistory(entries, now)
  const minutes = now.getHours() * 60 + now.getMinutes()
  return times.find(band => {
    const afterStart = (minutes - Number(band.id) * 60 + 1440) % 1440
    return afterStart < (alertOnly ? 10 : 120) || afterStart >= 1410
  })
}

/** A personal reminder, based only on the user's own explicit feedback. */
export function rememberedStrategy(entries: HistoryEntry[], now = new Date()) {
  const pattern = upcomingPattern(entries, now)
  const contextual = pattern
    ? entries.filter(entry => hourBand(new Date(entry.timestamp)) === pattern.id)
    : entries
  const best = analyzeHistory(contextual, now).strategies.find(item => item.helped >= 2 && item.helped > item.notHelped)
  return best
}
