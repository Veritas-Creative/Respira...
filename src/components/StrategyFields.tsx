'use client'

import { strategyOptions } from '@/data/triggers'
import type { StrategyId, StrategyFeedback } from '@/types'
import clsx from 'clsx'

export default function StrategyFields({ strategy, feedback, onStrategy, onFeedback }: {
  strategy?: StrategyId
  feedback?: StrategyFeedback
  onStrategy: (strategy?: StrategyId) => void
  onFeedback: (feedback?: StrategyFeedback) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <fieldset>
        <legend className="text-suave text-sm mb-2">O que você tentou? (opcional)</legend>
        <div className="flex flex-wrap gap-2">
          {strategyOptions.map(option => (
            <button key={option.id} type="button" aria-pressed={strategy === option.id}
              onClick={() => { onStrategy(strategy === option.id ? undefined : option.id); onFeedback(undefined) }}
              className={clsx('px-3 py-2 rounded-full border text-xs', strategy === option.id ? 'border-verde bg-verde/10 text-verde' : 'border-tinta/15 text-suave')}>
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      {strategy && (
        <fieldset>
          <legend className="text-suave text-sm mb-2">Essa ação ajudou a lidar com a vontade?</legend>
          <div className="flex flex-wrap gap-2">
            {([{ id: 'sim', label: 'Sim, ajudou' }, { id: 'nao', label: 'Não ajudou' }, { id: 'nao-sei', label: 'Ainda não sei' }] as const).map(option => (
              <button key={option.id} type="button" aria-pressed={feedback === option.id}
                onClick={() => onFeedback(feedback === option.id ? undefined : option.id)}
                className={clsx('px-3 py-2 rounded-full border text-xs', feedback === option.id ? 'border-verde bg-verde/10 text-verde' : 'border-tinta/15 text-suave')}>
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  )
}
