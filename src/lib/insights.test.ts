import { describe, expect, it } from 'vitest'
import type { CravingLog, DailyCheckIn } from '@/types'
import { analyzeInsights, periodKeys, periodSummary } from './insights'
import { reportData } from './report'
import { loadAppData } from './storage'

const now = new Date(2026, 11, 29, 19)
const entry = (day: number, id: string, overrides: Partial<CravingLog> = {}): CravingLog => ({
  id, timestamp: new Date(2026, 11, day, 11).toISOString(), trigger: 'cafe', intensity: 3, resisted: false, mood: 'ansioso', where: 'casa', ...overrides,
})
const checkIn = (date: string, cigarettes?: number): DailyCheckIn => ({ date, cigarettes, symptoms: ['Irritabilidade'], medication: 'nao-informado', notes: '' })
const sample = [entry(24,'a'), entry(25,'b'), entry(26,'c'), entry(27,'d',{ resisted: true, strategy: 'agua', strategyFeedback: 'sim' }), entry(28,'e',{ resisted: true,strategy: 'agua',strategyFeedback: 'sim' })]

describe('análise de registros, sem inferir causalidade', () => {
  it('não gera alerta com poucos registros, um único dia ou somente vontades resistidas', () => {
    expect(analyzeInsights(sample.slice(0,4),now)).toEqual([])
    expect(analyzeInsights(sample.map((e,i)=>({ ...e,id:String(i),timestamp: sample[0].timestamp })),now)).toEqual([])
    expect(analyzeInsights(sample.map(e=>({...e,resisted:true})),now)).toEqual([])
  })
  it('quantifica o contexto e lembra estratégias avaliadas sem inventar comparação',()=>{
    const result=analyzeInsights(sample,now).find(i=>i.kind==='trigger')
    expect(result).toMatchObject({ label:'Café',total:5,smoked:3,days:5,remembered:{label:'Beber água',helped:2,evaluated:2}})
    expect(result?.compared).toBeUndefined()
    expect(result?.action).toContain('rotina')
  })
  it('compara apenas outros contextos conhecidos com amostra suficiente',()=>{
    const others = Array.from({length:5},(_,i)=>entry(24+i,'x'+i,{trigger:'trabalho',resisted:true}))
    const missing = Array.from({length:6},(_,i)=>entry(24+i,'m'+i,{trigger:'',resisted:true}))
    const future = entry(30,'future')
    const result=analyzeInsights([...sample,...others,...missing,future],now).find(i=>i.kind==='trigger')
    expect(result?.compared).toEqual({total:5,smoked:0})
    expect(result?.smoked).toBe(3)
  })
  it('usa dias locais, inclusive a virada de mês',()=>{
    expect(periodKeys(3,new Date(2027,0,2,10))).toEqual(['2026-12-31','2027-01-01','2027-01-02'])
  })
  it('não conta como zero dias vazios nem converte episódios do diário em quantidade',()=>{
    const data={cravingLogs:sample,relapseLogs:[],checkIns:[checkIn('2026-12-29',0),checkIn('2026-12-28',4),checkIn('2026-12-27')]}
    const result=periodSummary(data,7,now)
    expect(result).toMatchObject({smoked:3,resisted:2,daysWithCount:2,totalCigarettes:4,average:2})
    expect(result.symptoms).toEqual([['Irritabilidade',3]])
    expect(periodSummary({...data,checkIns:[]},7,now).average).toBeUndefined()
  })
  it('relatório filtra intervalo, mantém contagem autorrelatada e mostra estratégias no período selecionado',()=>{
    const data={...loadAppData(),cravingLogs:[...sample,entry(2,'antigo',{strategy:'andar',strategyFeedback:'sim'})],checkIns:[checkIn('2026-12-28',4)]}
    expect(reportData(data,7,now).entries).toHaveLength(5)
    expect(reportData(data,30,now).entries).toHaveLength(6)
    const report=reportData(data,90,now)
    expect(report.strategies.find(s=>s.id==='andar')?.helped).toBe(1)
    expect(report.totalCigarettes).toBe(4)
  })
})
