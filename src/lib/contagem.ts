// Contagem anônima: quantos aparelhos usam e quantos instalaram o Respira.
// Vai só um número sorteado, o tipo de aparelho e se está instalado. Nada de AppData passa por aqui.

const URL_BANCO = 'https://tnozfkqmdukyhxrezqje.supabase.co/rest/v1/rpc/respira_sinal'
const CHAVE_PUBLICA = 'sb_publishable_mv9Oiw_dDjkxn-NW2-h9Kg_nZDkPBQH'
const SITES = /^(respirabr\.vercel\.app|apprespirabr\.vercel\.app|(www\.)?respira\.eu\.org)$/
export const CHAVE_LOCAL = 'respira_aparelho'

export type Plataforma = 'android' | 'ios' | 'computador' | 'outro'
interface Aparelho { id: string; dia: string; instalado: boolean }

export function plataforma(ua: string, toques = 0): Plataforma {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && toques > 1)) return 'ios'
  if (/Android/.test(ua)) return 'android'
  if (/Windows|Macintosh|Linux|CrOS/.test(ua)) return 'computador'
  return 'outro'
}

export function podeContar(host: string, nav: { doNotTrack?: string | null; globalPrivacyControl?: boolean }): boolean {
  return SITES.test(host) && nav.doNotTrack !== '1' && nav.globalPrivacyControl !== true
}

function guardado(): Aparelho | null {
  try {
    const valor = JSON.parse(localStorage.getItem(CHAVE_LOCAL) ?? 'null')
    return typeof valor?.id === 'string' && /^[0-9a-f-]{36}$/.test(valor.id) ? valor : null
  } catch {
    return null
  }
}

/** Avisa no máximo uma vez por dia, e de novo quando a pessoa instala. Falha em silêncio e tenta na próxima abertura. */
export async function contar(instalado: boolean, enviar: typeof fetch = fetch): Promise<boolean> {
  const antes = guardado()
  const dia = new Date().toLocaleDateString('sv', { timeZone: 'America/Sao_Paulo' })
  if (antes && antes.dia === dia && (antes.instalado || !instalado)) return false
  const aparelho: Aparelho = { id: antes?.id ?? crypto.randomUUID(), dia, instalado: instalado || Boolean(antes?.instalado) }
  try {
    // Guarda o número antes de enviar: sem armazenamento, não conta, para não virar um aparelho novo a cada abertura.
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify({ ...aparelho, dia: antes?.dia ?? '', instalado: Boolean(antes?.instalado) }))
    const resposta = await enviar(URL_BANCO, {
      method: 'POST',
      headers: { apikey: CHAVE_PUBLICA, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: aparelho.id, p_plataforma: plataforma(navigator.userAgent, navigator.maxTouchPoints), p_instalado: aparelho.instalado }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    })
    if (!resposta.ok) return false
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify(aparelho))
    return true
  } catch {
    return false
  }
}
