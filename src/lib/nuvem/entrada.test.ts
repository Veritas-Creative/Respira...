import { afterEach, describe, expect, it, vi } from 'vitest'
import { iniciarCodigo } from './codigo-acesso.mjs'

describe('Entrada com código', () => {
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('separa Entrar de Salvar na nuvem, sem pedir cadastro', () => {
    // O jsdom não implementa o método nativo de dialog.
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value() { this.setAttribute('open', '') } })
    const controle = iniciarCodigo({
      prefixo: 'teste-entrada', nomeApp: 'Teste', oQue: 'seus dados',
      cor: '#123456', url: 'https://example.invalid', chavePublica: '',
      ler: () => ({}), aplicar: () => {}, limparLocal: () => {}
    })
    try {
      controle.entrar()
      const modal = document.querySelector<HTMLDialogElement>('dialog.ca-janela')!
      expect(modal.open).toBe(true)
      expect(modal.querySelector('[data-ca="titulo"]')?.textContent).toBe('Entrar')
      expect(modal.querySelector<HTMLElement>('[data-ca="opcoes-salvar"]')?.hidden).toBe(true)
      expect(modal.querySelector('[data-ca="form"] label')?.textContent).toBe('Código de acesso')
      expect(modal.querySelector('[data-ca="form"] button')?.textContent).toBe('Entrar')
      expect(modal.querySelector('[data-ca="form"] p')?.textContent).toContain('Acesse seus dados salvos na nuvem')
      controle.abrir()
      expect(modal.querySelector('[data-ca="titulo"]')?.textContent).toBe('Salvar na nuvem')
      expect(modal.querySelector<HTMLElement>('[data-ca="opcoes-salvar"]')?.hidden).toBe(false)
    } finally {
      controle.encerrar()
    }
  })
})
