'use client'

import { useState } from 'react'
import { defaultTriggers, moodOptions, whereOptions } from '@/data/triggers'
import clsx from 'clsx'
import type { CravingLog, StrategyId, StrategyFeedback } from '@/types'
import StrategyFields from './StrategyFields'

export interface RelapseFormData {
  trigger: string
  intensity?: CravingLog['intensity']
  strategy?: StrategyId
  strategyFeedback?: StrategyFeedback
  whatHappened: string
  mood: string
  where: string
  wasAutomatic?: boolean
  whatCouldHelp: string
}

interface RelapseModalProps {
  currentStreakDays: number
  currentStreakHours: number
  saveError?: string | null
  onConfirm: (data: RelapseFormData) => boolean
  onCancel: () => void
}

export default function RelapseModal({ currentStreakDays, currentStreakHours, onConfirm, onCancel, saveError }: RelapseModalProps) {
  const [step, setStep] = useState<'confirm' | 'form' | 'done'>('confirm')
  const [data, setData] = useState<RelapseFormData>({
    trigger: '',
    whatHappened: '',
    mood: '',
    where: '',
    wasAutomatic: undefined,
    whatCouldHelp: '',
  })

  function handleConfirm() {
    const saved = onConfirm({ ...data, whatHappened: data.whatHappened.trim(), whatCouldHelp: data.whatCouldHelp.trim() })
    if (saved) setStep('done')
  }

  if (step === 'confirm') {
    return (
      <div className="flex flex-col gap-6 animate-slide-in pb-4">
        {/* Header — sem vermelho, sem drama */}
        <div className="text-center">
          <div className="text-4xl mb-3">🌿</div>
          <h2 className="text-xl font-bold text-tinta">Tudo bem.</h2>
          <p className="text-suave mt-2 leading-relaxed">
            Isso não apaga seu esforço.{' '}
            {currentStreakDays > 0 || currentStreakHours > 0
              ? `Você ficou ${currentStreakDays}d ${currentStreakHours}h sem fumar. Esse tempo é seu.`
              : 'Cada tentativa conta. Cada uma.'}
          </p>
        </div>

        <div className="glass-card p-4 text-center border-verde/20">
          <p className="text-suave text-sm">
            Você pode registrar agora, mesmo sem saber o que aconteceu.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3.5 rounded-xl border border-tinta/20 text-suave text-sm font-medium"
          >
            Voltar
          </button>
          <button
            onClick={() => setStep('form')}
            className="flex-1 py-3.5 rounded-xl bg-acao text-sobre font-semibold text-sm"
          >
            Continuar
          </button>
        </div>
      </div>
    )
  }

  if (step === 'form') {
    return (
      <div className="flex flex-col gap-5 animate-slide-in pb-4">
        <h2 className="text-lg font-bold text-tinta">O que aconteceu?</h2>

        <p className="text-suave text-sm">Todos os detalhes são opcionais. O registro reinicia o tempo sem fumar, mas preserva seu histórico.</p>
        <fieldset>
          <legend className="text-suave text-sm mb-2">O que ativou a vontade?</legend>
          <div className="flex flex-wrap gap-2">
            {defaultTriggers.map(t => (
              <button key={t.id} type="button" aria-pressed={data.trigger === t.id}
                onClick={() => setData(d => ({ ...d, trigger: d.trigger === t.id ? '' : t.id }))}
                className={clsx('px-3 py-2 rounded-full border text-xs', data.trigger === t.id ? 'border-azul bg-tinta/10 text-azul' : 'border-tinta/15 text-suave')}>
                {t.emoji} {t.label}
              </button>
            ))}
          </div>
        </fieldset>

        {/* O que aconteceu */}
        <div>
          <label className="block text-suave text-sm mb-2">Conte um pouco</label>
          <textarea
            value={data.whatHappened}
            onChange={e => setData(d => ({ ...d, whatHappened: e.target.value }))}
            placeholder="Sem julgamento. O que estava acontecendo?"
            rows={3}
            className="w-full bg-fraco border border-tinta/15 rounded-xl px-4 py-3 text-tinta placeholder-tenue text-sm resize-none focus:outline-none focus:border-azul transition-colors"
          />
        </div>

        {/* Humor */}
        <div>
          <label className="block text-suave text-sm mb-2">Como você estava?</label>
          <div className="flex flex-wrap gap-2">
            {moodOptions.map(m => (
              <button
                key={m.id}
                type="button"
                aria-pressed={data.mood === m.id}
                onClick={() => setData(d => ({ ...d, mood: d.mood === m.id ? '' : m.id }))}
                className={clsx(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs transition-all',
                  data.mood === m.id
                    ? 'border-verde bg-verde/10 text-verde'
                    : 'border-tinta/15 text-suave'
                )}
              >
                {m.emoji} {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Onde */}
        <div>
          <label className="block text-suave text-sm mb-2">Onde você estava?</label>
          <div className="grid grid-cols-2 gap-2">
            {whereOptions.map(w => (
              <button
                key={w.id}
                type="button"
                aria-pressed={data.where === w.id}
                onClick={() => setData(d => ({ ...d, where: d.where === w.id ? '' : w.id }))}
                className={clsx(
                  'py-2.5 px-3 rounded-xl border text-xs text-left transition-all',
                  data.where === w.id
                    ? 'border-azul bg-tinta/10 text-azul'
                    : 'border-tinta/15 text-suave'
                )}
              >
                {w.emoji} {w.label}
              </button>
            ))}
          </div>
        </div>

        {/* Automático? */}
        <div>
          <label className="block text-suave text-sm mb-2">Foi automático ou planejado?</label>
          <div className="flex gap-3">
            {[
              { value: true, label: '⚡ Automático' },
              { value: false, label: '🤔 Planejado' },
            ].map(opt => (
              <button
                key={String(opt.value)}
                type="button"
                aria-pressed={data.wasAutomatic === opt.value}
                onClick={() => setData(d => ({ ...d, wasAutomatic: d.wasAutomatic === opt.value ? undefined : opt.value }))}
                className={clsx(
                  'flex-1 py-2.5 rounded-xl border text-sm transition-all',
                  data.wasAutomatic === opt.value
                    ? 'border-azul bg-tinta/10 text-azul'
                    : 'border-tinta/15 text-suave'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <fieldset>
          <legend className="text-suave text-sm mb-2">Intensidade da vontade (opcional)</legend>
          <div className="flex gap-2">
            {([1, 2, 3, 4, 5] as const).map(n => (
              <button key={n} type="button" aria-pressed={data.intensity === n}
                onClick={() => setData(d => ({ ...d, intensity: d.intensity === n ? undefined : n }))}
                className={clsx('flex-1 h-10 rounded-xl text-sm font-semibold', data.intensity === n ? 'bg-acao text-sobre' : 'bg-fraco text-suave')}>{n}</button>
            ))}
          </div>
        </fieldset>
        <StrategyFields strategy={data.strategy} feedback={data.strategyFeedback}
          onStrategy={strategy => setData(d => ({ ...d, strategy, strategyFeedback: undefined }))}
          onFeedback={strategyFeedback => setData(d => ({ ...d, strategyFeedback }))} />

        {/* O que pode ajudar */}
        <div>
          <label className="block text-suave text-sm mb-2">
            O que pode ajudar na próxima vez? <span className="text-tenue">(opcional)</span>
          </label>
          <textarea
            value={data.whatCouldHelp}
            onChange={e => setData(d => ({ ...d, whatCouldHelp: e.target.value }))}
            placeholder="Se ainda não sabe, deixe em branco."
            rows={2}
            className="w-full bg-fraco border border-tinta/15 rounded-xl px-4 py-3 text-tinta placeholder-tenue text-sm resize-none focus:outline-none focus:border-azul transition-colors"
          />
        </div>

        {saveError && <p role="alert" className="text-rosa text-sm">{saveError}</p>}
        <button
          type="button"
          onClick={handleConfirm}
          className="w-full py-4 rounded-xl bg-acao text-sobre font-semibold disabled:opacity-40 transition-opacity"
        >
          Registrar e recomeçar
        </button>
        <button type="button" onClick={onCancel} className="w-full py-2 text-suave text-sm">Cancelar</button>
      </div>
    )
  }

  return null
}
