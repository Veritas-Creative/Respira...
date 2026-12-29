import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CHAVE_LOCAL, contar, plataforma, podeContar } from './contagem'
import { clearAppData } from './storage'

const ok = () => vi.fn(async () => new Response('true', { status: 200 })) as unknown as typeof fetch & ReturnType<typeof vi.fn>

describe('contagem anônima', () => {
  beforeEach(() => localStorage.clear())

  it('avisa uma vez por dia e de novo só quando instala, com o mesmo número', async () => {
    const enviar = ok()
    expect(await contar(false, enviar)).toBe(true)
    expect(await contar(false, enviar)).toBe(false)
    expect(await contar(true, enviar)).toBe(true)
    expect(await contar(true, enviar)).toBe(false)
    const [a, b] = enviar.mock.calls.map(c => JSON.parse(c[1].body))
    expect(a.p_id).toBe(b.p_id)
    expect([a.p_instalado, b.p_instalado]).toEqual([false, true])
  })

  it('nunca envia dado pessoal: só número, tipo de aparelho e instalado', async () => {
    localStorage.setItem('respira_data', JSON.stringify({ profile: { quitReason: 'segredo' } }))
    const enviar = ok()
    await contar(false, enviar)
    const corpo = enviar.mock.calls[0][1].body
    expect(Object.keys(JSON.parse(corpo)).sort()).toEqual(['p_id', 'p_instalado', 'p_plataforma'])
    expect(corpo).not.toContain('segredo')
  })

  it('sem internet não quebra e tenta de novo com o mesmo número', async () => {
    const falha = vi.fn(async () => { throw new Error('rede') }) as unknown as typeof fetch & ReturnType<typeof vi.fn>
    expect(await contar(false, falha)).toBe(false)
    const enviar = ok()
    expect(await contar(false, enviar)).toBe(true)
    expect(JSON.parse(enviar.mock.calls[0][1].body).p_id).toBe(JSON.parse(falha.mock.calls[0][1].body).p_id)
  })

  it('conta só no site publicado e respeita quem pediu para não ser rastreado', () => {
    expect(podeContar('respirabr.vercel.app', {})).toBe(true)
    expect(podeContar('localhost', {})).toBe(false)
    expect(podeContar('respira-abc.vercel.app', {})).toBe(false)
    expect(podeContar('respirabr.vercel.app', { doNotTrack: '1' })).toBe(false)
    expect(podeContar('respirabr.vercel.app', { globalPrivacyControl: true })).toBe(false)
  })

  it('reconhece o tipo de aparelho', () => {
    expect(plataforma('Mozilla/5.0 (Linux; Android 15)')).toBe('android')
    expect(plataforma('Mozilla/5.0 (Macintosh)', 5)).toBe('ios')
    expect(plataforma('Mozilla/5.0 (Windows NT 10.0)')).toBe('computador')
  })

  it('apagar todos os dados também apaga o número do aparelho', async () => {
    await contar(false, ok())
    clearAppData()
    expect(localStorage.getItem(CHAVE_LOCAL)).toBeNull()
  })
})
