// @vitest-environment node
import { expect, it } from 'vitest'
import { abrirNuvem, novoCodigo } from './nuvem.mjs'

type Item = { id: string; rev: number; dados: string | null }
type Args = { p_acesso: string; p_desde?: number; p_itens?: Array<{ id: string; base: number; dados: string | null }> }

it('cifra plano, tratamento e acompanhamento; restaura em outro aparelho e propaga exclusões', async () => {
  // Banco simulado: recebe apenas identificador opaco, revisão e texto cifrado.
  const bancos = new Map<string, Map<string, Item>>()
  let revisao = 0
  const chamar = async (funcao: string, p: Args) => {
    if (funcao === 'criar') { bancos.set(p.p_acesso, new Map()); return null }
    if (funcao === 'apagar') { bancos.delete(p.p_acesso); return null }
    const banco = bancos.get(p.p_acesso)
    if (!banco) throw new Error('codigo_nao_encontrado')
    const gravados: Record<string, number> = {}
    const conflitos: string[] = []
    for (const envio of p.p_itens ?? []) {
      if ((banco.get(envio.id)?.rev ?? 0) !== envio.base) { conflitos.push(envio.id); continue }
      const rev = ++revisao
      banco.set(envio.id, { id: envio.id, rev, dados: envio.dados })
      gravados[envio.id] = rev
    }
    return { gravados, conflitos, continua: false, mudancas: [...banco.values()].filter(m => m.rev > (p.p_desde ?? 0) && !(m.id in gravados)) }
  }
  const codigo = novoCodigo()
  const primeiro = await abrirNuvem(codigo, 'respira', chamar)
  await primeiro.criar()
  const registros = {
    plano: { d: { reason: 'Plano fictício privado' }, em: 1 },
    't:teste': { d: { name: 'Tratamento fictício privado' }, em: 1 },
    'a:2026-12-29': { d: { cigarettes: 0, notes: 'Nota fictícia privada' }, em: 1 },
  }
  const a = await primeiro.sincronizar(null, registros)
  const banco = [...bancos.values()][0]
  expect(banco.size).toBe(3)
  for (const [id, item] of banco) {
    expect(id).toMatch(/^[0-9a-f]{32}$/)
    expect(item.dados).toMatch(/^1\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/)
    expect(item.dados).not.toContain('fictício')
    expect(item.dados).not.toContain(codigo)
  }
  const segundo = await abrirNuvem(codigo, 'respira', chamar)
  const b = await segundo.sincronizar(null, {})
  expect(b.registros).toEqual(registros)
  expect(b.ilegiveis).toBe(0)
  const errado = await abrirNuvem(novoCodigo(), 'respira', chamar)
  await expect(errado.sincronizar(null, {})).rejects.toThrow('codigo_nao_encontrado')
  const deOutroApp = await abrirNuvem(codigo, 'outro-app', chamar)
  await expect(deOutroApp.sincronizar(null, {})).rejects.toThrow('codigo_nao_encontrado')
  const restantes = { plano: registros.plano, 'a:2026-12-29': registros['a:2026-12-29'] }
  await primeiro.sincronizar(a.estado, restantes, { 't:teste': 2 })
  const atualizado = await segundo.sincronizar(b.estado, b.registros)
  expect(atualizado.removidos).toContain('t:teste')
  expect(atualizado.registros).toEqual(restantes)
  await primeiro.apagar()
  expect(bancos.size).toBe(0)
})
