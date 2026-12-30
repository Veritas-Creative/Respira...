import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import Coletivo from './Coletivo'
import { loadAppData, saveAppData } from '@/lib/storage'

it('não envia ao abrir, exige autorização desmarcada e permite excluir categorias do resumo',async()=>{
  const data=loadAppData()
  saveAppData({...data,cravingLogs:[{id:'ficticio',timestamp:new Date().toISOString(),trigger:'cafe',intensity:3,resisted:true,mood:'ansioso',strategy:'agua',strategyFeedback:'sim'}]})
  const fetchSpy=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('"ok"',{status:200}))
  render(<Coletivo/>)
  expect(fetchSpy).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button',{name:'Revisar resumo deste mês'}))
  expect(fetchSpy).not.toHaveBeenCalled()
  const consent=screen.getByRole('checkbox',{name:/Autorizo o envio/}) as HTMLInputElement
  const send=screen.getByRole('button',{name:'Enviar resumo'}) as HTMLButtonElement
  expect(consent.checked).toBe(false)
  expect(send.disabled).toBe(true)
  fireEvent.click(consent)
  expect(send.disabled).toBe(false)
  fireEvent.click(screen.getByRole('checkbox',{name:'Café'}))
  expect(consent.checked).toBe(false)
  expect(send.disabled).toBe(true)
  fireEvent.click(consent)
  fireEvent.click(send)
  await waitFor(()=>expect(fetchSpy).toHaveBeenCalledTimes(1))
  const req=fetchSpy.mock.calls[0][1]!
  expect(JSON.parse(String(req.body)).p_categorias).not.toContain('gatilho:cafe')
  await screen.findByText('Você já contribuiu neste mês.')
})

it('cancelar a revisão não envia nada',()=>{
  const fetchSpy=vi.spyOn(globalThis,'fetch')
  render(<Coletivo/>)
  fireEvent.click(screen.getByRole('button',{name:'Revisar resumo deste mês'}))
  fireEvent.click(screen.getByRole('button',{name:'Não participar agora'}))
  expect(fetchSpy).not.toHaveBeenCalled()
})
