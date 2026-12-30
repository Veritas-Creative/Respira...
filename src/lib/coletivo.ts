// Contribuição voluntária. Nunca usar os IDs do cofre, do aparelho ou do diário.
import { defaultTriggers, moodOptions, strategyOptions, whereOptions } from '@/data/triggers'
import type { AppData } from '@/types'
import { unifiedHistory } from './history'

export const CHAVE_COLETIVO = 'respira_coletivo_recibo_v1'
const URL = 'https://tnozfkqmdukyhxrezqje.supabase.co/rest/v1/rpc/respira_contribuir_v1'
const PUBLIC_KEY = 'sb_publishable_mv9Oiw_dDjkxn-NW2-h9Kg_nZDkPBQH'
const TIME_ZONE = 'America/Sao_Paulo'
export const grupos = {
  gatilho: 'Situações registradas',
  horario: 'Faixas de horário registradas',
  sentimento: 'Sentimentos registrados',
  ambiente: 'Tipos de ambiente registrados',
  tecnica: 'Ações tentadas',
  ajudou: 'Ações avaliadas como úteis',
  naoajudou: 'Ações avaliadas como não úteis',
  apoio: 'Tipos de tratamento ou apoio registrados',
} as const
export type Grupo = keyof typeof grupos

const horas = [
  { id: 'madrugada', label: '0h às 6h' },
  { id: 'manha', label: '6h às 12h' },
  { id: 'tarde', label: '12h às 18h' },
  { id: 'noite', label: '18h às 24h' },
]
const apoio = [
  { id: 'medicamento', label: 'Medicamento' },
  { id: 'reposicao', label: 'Reposição de nicotina' },
  { id: 'outro', label: 'Outro apoio ou acompanhamento' },
]
const options: Record<Grupo, ReadonlyArray<{ id: string; label: string }>> = {
  gatilho: defaultTriggers, horario: horas, sentimento: moodOptions, ambiente: whereOptions,
  tecnica: strategyOptions, ajudou: strategyOptions, naoajudou: strategyOptions, apoio,
}
export const categorias = Object.entries(options).flatMap(([grupo, values]) =>
  values.map(v => ({ key: grupo + ':' + v.id, grupo: grupo as Grupo, label: v.label })))
const permitidas = new Set(categorias.map(c => c.key))

// Periodo igual ao do servidor. A hora é a faixa local no aparelho, nunca o timestamp.
export function mesColetivo(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit' }).formatToParts(now)
  return parts.find(p => p.type === 'year')!.value + '-' + parts.find(p => p.type === 'month')!.value + '-01'
}
export function resumoColetivo(data: AppData, now = new Date()): string[] {
  const mes = mesColetivo(now)
  const keys = new Set<string>()
  const incluir = (grupo: Grupo, id: string | undefined) => {
    if (id && permitidas.has(grupo + ':' + id)) keys.add(grupo + ':' + id)
  }
  for (const entry of unifiedHistory(data)) {
    const date = new Date(entry.timestamp)
    if (!Number.isFinite(date.getTime()) || date > now || mesColetivo(date) !== mes) continue
    incluir('gatilho', entry.trigger)
    incluir('sentimento', entry.mood)
    incluir('ambiente', entry.where)
    incluir('horario', horas[Math.floor(date.getHours() / 6)].id)
    incluir('tecnica', entry.strategy)
    if (entry.strategyFeedback === 'sim') incluir('ajudou', entry.strategy)
    if (entry.strategyFeedback === 'nao') incluir('naoajudou', entry.strategy)
  }
  // Inferir apenas sobre registros com início ou término informado e sobreposição
  // com o mês. Não interpretar ausência de registro como "sem tratamento".
  const inicio = mes
  const hoje = new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  for (const t of data.treatments ?? []) {
    if (t.startDate && t.startDate <= hoje && (!t.endDate || t.endDate >= inicio)) incluir('apoio', t.kind)
    else if (!t.startDate && t.endDate && t.endDate >= inicio && t.endDate <= hoje) incluir('apoio', t.kind)
  }
  return categorias.filter(c => keys.has(c.key)).map(c => c.key)
}

type Recibo = { mes: string; token: string; enviado: boolean }
function lerRecibo(): Recibo | null {
  try {
    const x = JSON.parse(localStorage.getItem(CHAVE_COLETIVO) || 'null')
    return x && typeof x.mes === 'string' && typeof x.enviado === 'boolean' &&
      typeof x.token === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x.token)
      ? x : null
  } catch { return null }
}
export function jaContribuiu(mes = mesColetivo()): boolean {
  const r = lerRecibo()
  return Boolean(r?.mes === mes && r.enviado)
}
export type Resultado = 'ok' | 'ja_recebido' | 'sem_consentimento' | 'sem_dados' | 'sem_armazenamento' | 'sem_conexao' | 'periodo_invalido' | 'limite' | 'dados_invalidos'

/** Chamada exclusivamente por ação explícita e consentimento no formulário. Sem fila automática. */
export async function enviarColetivo(input: { mes: string; categorias: readonly string[]; consentiu: boolean }, enviar: typeof fetch = fetch, now = new Date()): Promise<Resultado> {
  if (input.consentiu !== true) return 'sem_consentimento'
  if (input.mes !== mesColetivo(now)) return 'periodo_invalido'
  if (!input.categorias.length) return 'sem_dados'
  if (input.categorias.some(c => !permitidas.has(c)) || new Set(input.categorias).size !== input.categorias.length) return 'dados_invalidos'
  // O recibo aleatório é exclusivo desta contribuição mensal; não contém categorias.
  const anterior = lerRecibo()
  if (anterior?.mes === input.mes && anterior.enviado) return 'ja_recebido'
  let r: Recibo
  try {
    r = anterior?.mes === input.mes ? anterior : { mes: input.mes, token: crypto.randomUUID(), enviado: false }
    localStorage.setItem(CHAVE_COLETIVO, JSON.stringify(r))
  } catch { return 'sem_armazenamento' }
  try {
    const res = await enviar(URL, {
      method: 'POST', headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_mes: input.mes, p_recibo: r.token, p_categorias: input.categorias, p_consentimento: 1 }),
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.timeout(12000),
    })
    if (!res.ok) return 'sem_conexao'
    const result: unknown = await res.json()
    if (result === 'ok' || result === 'ja_recebido') {
      // Se o salvamento local falhar, o recibo previamente salvo ainda permite
      // confirmar a mesma contribuição sem duplicação no servidor.
      try { localStorage.setItem(CHAVE_COLETIVO, JSON.stringify({ ...r, enviado: true })) } catch {}
      return result
    }
    if (result === 'periodo_invalido' || result === 'limite' || result === 'dados_invalidos') return result
    return 'sem_conexao'
  } catch { return 'sem_conexao' }
}
