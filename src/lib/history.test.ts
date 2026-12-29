import { describe, it, expect } from 'vitest'
import type { CravingLog, RelapseLog } from '@/types'
import { analyzeHistory, unifiedHistory, upcomingPattern, rememberedStrategy } from './history'

const now = new Date(2026, 11, 29, 17, 40)
const entry = (day: number, id = String(day), overrides: Partial<CravingLog> = {}): CravingLog => ({
  id, timestamp: new Date(2026, 11, day, 18, 20).toISOString(),
  trigger: 'cafe', intensity: 3, resisted: true, mood: 'ansioso', where: 'casa', ...overrides,
})
const relapse = (timestamp: string, id = 'r1'): RelapseLog => ({
  id, timestamp, previousStreakDays: 2, previousStreakHours: 4, whatHappened: 'Registro fictício',
  mood: 'ansioso', where: 'casa', wasAutomatic: false, automaticUnreported: true,
  whatCouldHelp: 'Lembrar do meu plano',
})

describe('histórico unificado e padrões', () => {
  it('não conta o espelho de uma recaída duas vezes e preserva os registros antigos', () => {
    const log = entry(25, 'c1', { resisted: false })
    const standalone = relapse(entry(24).timestamp, 'r2')
    const history = unifiedHistory({ cravingLogs: [log], relapseLogs: [relapse(log.timestamp), standalone] })
    expect(history).toHaveLength(2)
    expect(history[0].relapse?.whatCouldHelp).toBe('Lembrar do meu plano')
    expect(history[1].intensityUnreported).toBe(true)
    expect(history[1].resisted).toBe(false)
  })
  it('não transforma três registros do mesmo dia em um padrão', () => {
    const history = [entry(25, 'a'), entry(25, 'b'), entry(25, 'c')]
    expect(analyzeHistory(history, now).times).toEqual([])
    expect(upcomingPattern(history, now)).toBeUndefined()
  })
  it('identifica horários, emoções, locais e gatilhos em dias distintos', () => {
    const history = [entry(25), entry(26), entry(27)]
    const analysis = analyzeHistory(history, now)
    expect(analysis.times[0]).toEqual({ id: '18', count: 3, days: 3 })
    expect(analysis.triggers[0].id).toBe('cafe')
    expect(analysis.locations[0].id).toBe('casa')
    expect(analysis.moods[0].id).toBe('ansioso')
    expect(upcomingPattern(history, now, true)?.id).toBe('18')
    expect(upcomingPattern(history, new Date(2026, 11, 29, 15))).toBeUndefined()
  })
  it('ignora eventos futuros e antigos nas análises', () => {
    const history = [entry(25), entry(26), entry(30), entry(27, 'old', { timestamp: new Date(2026, 9, 27, 18).toISOString() })]
    expect(analyzeHistory(history, now).total).toBe(2)
    expect(analyzeHistory(history, now).triggers).toEqual([])
  })
  it('só conta como útil o que foi explicitamente avaliado, inclusive se houve recaída', () => {
    const history = [entry(25, 'a', {strategy: 'agua', strategyFeedback: 'sim', resisted: false}), entry(26, 'b', {strategy: 'agua', strategyFeedback: 'sim'}), entry(27, 'c', {strategy: 'agua'}), entry(28, 'd', {strategy: 'andar', strategyFeedback: 'nao'})]
    expect(analyzeHistory(history, now).strategies[0]).toEqual({ id: 'agua', tried: 3, helped: 2, notHelped: 0, unsure: 0 })
    expect(rememberedStrategy(history, now)?.id).toBe('agua')
    expect(rememberedStrategy([history[2], history[3]], now)).toBeUndefined()
  })
})
