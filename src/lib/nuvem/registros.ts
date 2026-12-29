// Quebra os dados do Respira em registros pequenos, para dois aparelhos se somarem em vez de um apagar o outro.
// Lembretes, tema e o número da contagem são de cada aparelho e não vão para a nuvem.
import type { AppData, CravingLog, DailyLog, RelapseLog, UserProfile, QuitPlan, TreatmentRecord, DailyCheckIn } from '@/types'
import { validateAndMigrateAppData } from '@/lib/storage'

type Registros = Record<string, unknown>

export function paraRegistros(data: AppData): Registros {
  return {
    ...(data.profile ? { perfil: data.profile } : {}),
    ...(data.quitPlan ? { plano: data.quitPlan } : {}),
    ...Object.fromEntries((data.treatments ?? []).map(t => ['t:' + t.id, t])),
    ...Object.fromEntries((data.checkIns ?? []).map(c => ['a:' + c.date, c])),
    ...Object.fromEntries(data.cravingLogs.map(log => ['v:' + log.id, log])),
    ...Object.fromEntries(data.relapseLogs.map(log => ['r:' + log.id, log])),
    ...Object.fromEntries(data.dailyLogs.map(log => ['d:' + log.date, log])),
  }
}

export function aplicarRegistros(data: AppData, trazidos: Registros, removidos: string[] = []): AppData {
  const todos = { ...paraRegistros(data), ...trazidos }
  for (const nome of removidos) delete todos[nome]
  const lista = <T>(prefixo: string) => Object.entries(todos).filter(([nome]) => nome.startsWith(prefixo)).map(([, valor]) => valor as T)
  const recentes = <T extends { timestamp: string }>(itens: T[]) => itens.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
  const profile = (todos.perfil as UserProfile | undefined) ?? null
  const novo = validateAndMigrateAppData({
    ...data,
    profile,
    settings: { ...data.settings, hasCompletedOnboarding: data.settings.hasCompletedOnboarding || Boolean(profile) },
    cravingLogs: recentes(lista<CravingLog>('v:')),
    relapseLogs: recentes(lista<RelapseLog>('r:')),
    quitPlan: (todos.plano as QuitPlan | undefined) ?? null,
    treatments: lista<TreatmentRecord>('t:'),
    checkIns: lista<DailyCheckIn>('a:').sort((a, b) => b.date.localeCompare(a.date)),
    dailyLogs: lista<DailyLog>('d:').sort((a, b) => a.date.localeCompare(b.date)),
  })
  if (!novo) throw new Error('A nuvem trouxe um registro que esta versão do Respira não entende.')
  return novo
}
