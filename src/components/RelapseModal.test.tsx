import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import RelapseModal from './RelapseModal'

describe('registro de recaída', () => {
  it('permite registrar sem inventar motivo, humor ou lugar', () => {
    const confirm = vi.fn(() => true)
    render(<RelapseModal currentStreakDays={3} currentStreakHours={0} onCancel={() => {}} onConfirm={confirm} />)
    fireEvent.click(screen.getByRole('button', {name: 'Continuar'}))
    const button = screen.getByRole('button', {name: 'Registrar e recomeçar'})
    expect((button as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(button)
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ trigger: '', mood: '', where: '', wasAutomatic: undefined, whatHappened: '' }))
  })
  it('preserva formulário quando o salvamento falha e permite nova tentativa', () => {
    const confirm = vi.fn(() => false)
    render(<RelapseModal currentStreakDays={3} currentStreakHours={0} onCancel={() => {}} onConfirm={confirm} />)
    fireEvent.click(screen.getByRole('button', {name: 'Continuar'}))
    fireEvent.change(screen.getByPlaceholderText(/Sem julgamento/), { target: { value: 'Contexto de teste' } })
    fireEvent.click(screen.getByRole('button', {name: 'Registrar e recomeçar'}))
    expect(screen.getByPlaceholderText(/Sem julgamento/)).toHaveProperty('value', 'Contexto de teste')
    expect(confirm).toHaveBeenCalledTimes(1)
  })
})
