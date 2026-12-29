import { beforeEach, describe, expect, it } from 'vitest'
import type { DailyCheckIn, QuitPlan, TreatmentRecord } from '@/types'
import { clearAppData, deletePlanRecord, loadAppData, saveAppData, saveCheckIn, saveQuitPlan, saveTreatment, validateAndMigrateAppData } from './storage'
import { aplicarRegistros, paraRegistros } from './nuvem/registros'

const plan: QuitPlan = { targetDate:'2027-01-01', reason:'Saúde fictícia', strategies:{ cafe:'Mudar de ambiente' }, support:'Rede de teste', nextAppointment:'' }
const treatment: TreatmentRecord = { id:'teste-1', name:'Tratamento fictício', kind:'medicamento', startDate:'2026-12-26', endDate:'', instructions:'Informação de teste' }
const check: DailyCheckIn = { date:'2026-12-29', cigarettes:0, symptoms:['Inquietação'], medication:'conforme', notes:'Anotação fictícia' }

beforeEach(()=>{localStorage.clear();clearAppData()})
describe('plano, tratamento e acompanhamento',()=>{
  it('migra versão 2 sem alterar registros e fornece campos vazios',()=>{
    const data={...loadAppData(),schemaVersion:2,quitPlan:undefined,treatments:undefined,checkIns:undefined}
    localStorage.setItem('respira_data',JSON.stringify(data))
    const migrated=loadAppData()
    expect(migrated).toMatchObject({schemaVersion:3,quitPlan:null,treatments:[],checkIns:[]})
  })
  it('salva plano, tratamento e zero real; editar a mesma data não duplica',()=>{
    expect(saveQuitPlan(plan)).toBe(true)
    expect(saveTreatment(treatment)).toBe(true)
    expect(saveCheckIn(check)).toBe(true)
    expect(saveCheckIn({...check, notes:'Atualizado'})).toBe(true)
    expect(loadAppData()).toMatchObject({quitPlan:plan,treatments:[treatment],checkIns:[{...check,notes:'Atualizado'}]})
  })
  it('rejeita tratamento malformado, quantidade negativa, duplicatas e data impossíveis',()=>{
    const data=loadAppData()
    expect(validateAndMigrateAppData({...data,treatments:[{...treatment,name:''}]})).toBeNull()
    expect(validateAndMigrateAppData({...data,checkIns:[{...check,cigarettes:-1}]})).toBeNull()
    expect(validateAndMigrateAppData({...data,checkIns:[check,check]})).toBeNull()
    expect(validateAndMigrateAppData({...data,quitPlan:{...plan,targetDate:'2026-02-30'}})).toBeNull()
  })
  it('sincroniza novos registros independentes e preserva a informação de outro aparelho',()=>{
    const a={...loadAppData(),quitPlan:plan,treatments:[treatment],checkIns:[check]}
    const regs=paraRegistros(a)
    expect(Object.keys(regs).sort()).toEqual(['a:2026-12-29','plano','t:teste-1'])
    const b=aplicarRegistros({...loadAppData(),checkIns:[{...check,date:'2026-12-28'}]},regs)
    expect(b.checkIns).toHaveLength(2)
    expect(b.quitPlan).toEqual(plan)
    expect(b.treatments).toEqual([treatment])
    expect(aplicarRegistros(b,{},['t:teste-1']).treatments).toEqual([])
    expect(()=>aplicarRegistros(b,{'a:2026-12-27':{date:'inválido'}})).toThrow()
  })
  it('exclusão sinaliza a nuvem e não altera os outros registros',()=>{
    saveAppData({...loadAppData(),quitPlan:plan,treatments:[treatment],checkIns:[check]})
    localStorage.setItem('respira-nuvem',JSON.stringify({codigo:'codigo-ficticio',estado:null}))
    expect(deletePlanRecord('tratamento',treatment.id)).toBe(true)
    expect(loadAppData().treatments).toEqual([])
    expect(loadAppData().checkIns).toEqual([check])
    expect(JSON.parse(localStorage.getItem('respira-nuvem-excluidos')!)).toHaveProperty('t:teste-1')
  })
  it('migração reseta o cursor da nuvem, não o código',()=>{
    localStorage.setItem('respira_data',JSON.stringify({...loadAppData(),schemaVersion:2}))
    localStorage.setItem('respira-nuvem',JSON.stringify({codigo:'codigo-ficticio',estado:{desde:42}}))
    loadAppData()
    expect(JSON.parse(localStorage.getItem('respira-nuvem')!)).toEqual({codigo:'codigo-ficticio',estado:null})
  })
})
