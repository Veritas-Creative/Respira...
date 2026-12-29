import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { AppData, CravingLog } from '@/types'
import { loadAppData } from '@/lib/storage'
import { aplicarRegistros, paraRegistros } from './registros'

const vontade = (id: string, dia: number): CravingLog => ({ id, timestamp: `2026-12-${dia}T10:00:00.000Z`, trigger: 'cafe', intensity: 3, resisted: true })
const perfil = { cigarettesPerDay: 10, packPrice: 12, cigarettesPerPack: 20, lastSmoked: '2026-12-01T10:00:00.000Z', quitReason: 'Saúde', triggers: [], mode: 'quit' as const, startDate: '2026-12-01T10:00:00.000Z' }
const dados = (extra: Partial<AppData>): AppData => ({ ...loadAppData(), ...extra })

describe('Salvar na nuvem: registros', () => {
  it('ida e volta não perde nada', () => {
    const a = dados({ profile: perfil, cravingLogs: [vontade('b', 20), vontade('a', 10)], dailyLogs: [{ date: '2026-12-10', cravings: 1, resisted: 1, relapsed: 0 }] })
    const b = aplicarRegistros(dados({}), paraRegistros(a))
    expect(paraRegistros(b)).toEqual(paraRegistros(a))
    expect(b.settings.hasCompletedOnboarding).toBe(true)
  })
  it('soma os registros dos dois aparelhos, do mais novo para o mais antigo', () => {
    const b = aplicarRegistros(dados({ profile: perfil, cravingLogs: [vontade('meu', 12)] }), { 'v:outro': vontade('outro', 15) })
    expect(b.cravingLogs.map(log => log.id)).toEqual(['outro', 'meu'])
  })
  it('lembretes ficam só no aparelho', () => {
    const a = dados({ profile: perfil })
    a.settings = { ...a.settings, notificationsEnabled: true, reminderTime: '07:30' }
    expect(JSON.stringify(paraRegistros(a))).not.toContain('07:30')
    expect(aplicarRegistros(a, {}).settings.reminderTime).toBe('07:30')
  })
  it('registro inválido não estraga o que já existe', () => {
    expect(() => aplicarRegistros(dados({}), { 'v:x': { id: 'x' } })).toThrow()
  })
  it('o banco deste app só mexe no schema dele', () => {
    const sql = readFileSync('supabase/migrations/20261229010000_salvar_na_nuvem.sql', 'utf8')
    for (const [, f] of sql.matchAll(/create function (\S+?)\(/g)) expect(f).toMatch(/^(respira\.|public\.respira_)/)
  })
})

it('sincroniza os novos dados de contexto e estratégias sem enviar preferências de alertas', () => {
  const log: CravingLog = { ...vontade('teste', 20), where: 'casa', strategy: 'agua', strategyFeedback: 'sim', intensityUnreported: true }
  const a = dados({ profile: perfil, cravingLogs: [log], settings: { ...loadAppData().settings, patternAlertsEnabled: true } })
  const registros = paraRegistros(a)
  expect(registros['v:teste']).toEqual(log)
  expect(JSON.stringify(registros)).not.toContain('patternAlertsEnabled')
  const b = aplicarRegistros(dados({}), registros)
  expect(b.cravingLogs[0]).toEqual(log)
})
