import { beforeEach, describe, expect, it, vi } from 'vitest'
import { categorias, CHAVE_COLETIVO, enviarColetivo, jaContribuiu, mesColetivo, resumoColetivo } from './coletivo'
import { clearAppData, loadAppData } from './storage'
import type { AppData, CravingLog } from '@/types'
import { readFileSync, readdirSync } from 'node:fs'

const agora = new Date('2026-12-29T18:30:00-03:00')
const mes = '2026-12-01'
const log: CravingLog = { id: 'privado-id', timestamp:'2026-12-28T15:12:01-03:00', trigger:'cafe', intensity:3, resisted:true, notes:'segredo do diário', mood:'ansioso', where:'casa', strategy:'agua', strategyFeedback:'sim' }
const sample = (): AppData => ({
  ...loadAppData(),
  cravingLogs: [log, { ...log, id:'outro-privado'}, { ...log, id:'passado', timestamp:'2026-11-28T15:12:01-03:00', trigger:'alcool' }, { ...log,id:'futuro',timestamp:'2026-12-31T00:00:00-03:00',trigger:'social' }, { ...log,id:'custom',trigger:'texto privado', strategyFeedback:'nao' }],
  treatments: [
    { id:'id privado', name:'Nome de medicamento fictício', kind:'medicamento', startDate:'2026-11-10', endDate:'', instructions:'Instruções privadas' },
    { id:'id2', name:'Não inferir', kind:'reposicao', startDate:'',endDate:'',instructions:'' },
    { id:'id3', name:'Tratamento encerrado', kind:'outro',startDate:'2026-10-01',endDate:'2026-11-30',instructions:'' },
  ],
})
const mockFetch = (result = 'ok') => vi.fn(async() => new Response(JSON.stringify(result),{status:200})) as unknown as typeof fetch & ReturnType<typeof vi.fn>

describe('contribuição coletiva independente e revisável',()=>{
  beforeEach(()=>localStorage.clear())
  it('usa mês de São Paulo na fronteira UTC',()=>{
    expect(mesColetivo(new Date('2027-01-01T01:59:59Z'))).toBe(mes)
    expect(mesColetivo(new Date('2027-01-01T03:00:00Z'))).toBe('2027-01-01')
  })
  it('gera apenas categorias pré-definidas, ignora datas fora do mês, não duplica e não inventa tratamento',()=>{
    const keys = resumoColetivo(sample(),agora)
    expect(keys).toEqual(expect.arrayContaining(['gatilho:cafe','sentimento:ansioso','ambiente:casa','tecnica:agua','ajudou:agua','naoajudou:agua','apoio:medicamento']))
    expect(keys.filter(k=>k.startsWith('horario:'))).toHaveLength(1)
    expect(keys).not.toContain('gatilho:alcool')
    expect(keys).not.toContain('gatilho:social')
    expect(keys).not.toContain('apoio:reposicao')
    expect(keys).not.toContain('apoio:outro')
    expect(new Set(keys).size).toBe(keys.length)
    expect(JSON.stringify(keys)).not.toMatch(/segredo|texto privado|medicamento fictício|Instruções privadas|privado-id|2026-12-28/)
  })
  it('rejeita sem consentimento, vazio, categoria livre e período vencido, antes do fetch',async()=>{
    const enviar=mockFetch()
    expect(await enviarColetivo({mes,categorias:['gatilho:cafe'],consentiu:false},enviar,agora)).toBe('sem_consentimento')
    expect(await enviarColetivo({mes,categorias:[],consentiu:true},enviar,agora)).toBe('sem_dados')
    expect(await enviarColetivo({mes,categorias:['gatilho:meu nome'],consentiu:true},enviar,agora)).toBe('dados_invalidos')
    expect(await enviarColetivo({mes,categorias:['gatilho:cafe','gatilho:cafe'],consentiu:true},enviar,agora)).toBe('dados_invalidos')
    expect(await enviarColetivo({mes:'2026-11-01',categorias:['gatilho:cafe'],consentiu:true},enviar,agora)).toBe('periodo_invalido')
    expect(enviar).not.toHaveBeenCalled()
    expect(localStorage.getItem(CHAVE_COLETIVO)).toBeNull()
  })
  it('envia somente categorias escolhidas, mês, recibo e versão de consentimento; não usa identificadores existentes',async()=>{
    localStorage.setItem('respira-nuvem',JSON.stringify({codigo:'codigo-ficticio-privado'}))
    localStorage.setItem('respira_aparelho',JSON.stringify({id:'aparelho-ficticio-privado'}))
    const enviar=mockFetch()
    expect(await enviarColetivo({mes,categorias:['gatilho:cafe'],consentiu:true},enviar,agora)).toBe('ok')
    expect(enviar).toHaveBeenCalledTimes(1)
    expect(enviar.mock.calls[0][0]).toBe('https://tnozfkqmdukyhxrezqje.supabase.co/rest/v1/rpc/respira_contribuir_v1')
    const req=enviar.mock.calls[0][1]
    const body=JSON.parse(req.body)
    expect(Object.keys(body).sort()).toEqual(['p_categorias','p_consentimento','p_mes','p_recibo'])
    expect(body.p_categorias).toEqual(['gatilho:cafe'])
    expect(body.p_consentimento).toBe(1)
    expect(body.p_mes).toBe(mes)
    expect(body.p_recibo).toMatch(/^[a-f0-9-]{36}$/)
    expect(req.referrerPolicy).toBe('no-referrer')
    expect(req.credentials).toBe('omit')
    expect(req.body).not.toContain('ficticio-privado')
    expect(jaContribuiu(mes)).toBe(true)
    expect(await enviarColetivo({mes,categorias:['gatilho:cafe'],consentiu:true},enviar,agora)).toBe('ja_recebido')
    expect(enviar).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem(CHAVE_COLETIVO)).not.toContain('gatilho')
  })
  it('não envia automaticamente após rede voltar, reutiliza recibo na tentativa manual e confirma idempotência',async()=>{
    const falha = vi.fn(async()=>{ throw new Error('offline') }) as unknown as typeof fetch & ReturnType<typeof vi.fn>
    const input={mes,categorias:['gatilho:cafe'],consentiu:true}
    expect(await enviarColetivo(input,falha,agora)).toBe('sem_conexao')
    expect(jaContribuiu(mes)).toBe(false)
    const depois=mockFetch('ja_recebido')
    expect(await enviarColetivo(input,depois,agora)).toBe('ja_recebido')
    expect(JSON.parse(falha.mock.calls[0][1].body).p_recibo).toBe(JSON.parse(depois.mock.calls[0][1].body).p_recibo)
    expect(jaContribuiu(mes)).toBe(true)
  })
  it('não envia se não conseguir guardar o recibo',async()=>{
    vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('bloqueado')})
    const enviar=mockFetch()
    expect(await enviarColetivo({mes,categorias:['gatilho:cafe'],consentiu:true},enviar,agora)).toBe('sem_armazenamento')
    expect(enviar).not.toHaveBeenCalled()
  })
  it('novo mês usa recibo diferente e limpeza local remove recibo',async()=>{
    const enviar=mockFetch()
    await enviarColetivo({mes,categorias:['gatilho:cafe'],consentiu:true},enviar,agora)
    await enviarColetivo({mes:'2027-01-01',categorias:['gatilho:cafe'],consentiu:true},enviar,new Date('2027-01-02T12:00:00Z'))
    expect(JSON.parse(enviar.mock.calls[0][1].body).p_recibo).not.toBe(JSON.parse(enviar.mock.calls[1][1].body).p_recibo)
    clearAppData()
    expect(localStorage.getItem(CHAVE_COLETIVO)).toBeNull()
  })
  it('mantém exatamente a mesma lista fechada do SQL',()=>{
    const file=readdirSync('supabase/migrations').find(n=>n.endsWith('_respira_coletivo_v1.sql'))!
    const sql=readFileSync('supabase/migrations/'+file,'utf8')
    const lista=sql.match(/v_permitidas constant text\[\] := array\[([\s\S]*?)\];/)![1]
    expect([...lista.matchAll(/'([^']+)'/g)].map(m=>m[1]).sort()).toEqual(categorias.map(c=>c.key).sort())
  })
})
