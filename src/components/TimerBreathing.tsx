'use client'

import { useState, useEffect, useRef } from 'react'
import Pulmoes from '@/components/Pulmoes'

type Phase = 'inspira' | 'segura' | 'expira' | 'pausa'

interface BreathingStep {
  phase: Phase
  label: string
  duration: number
}

const breathingSteps: BreathingStep[] = [
  { phase: 'inspira', label: 'Inspira...', duration: 4 },
  { phase: 'segura', label: 'Segura...', duration: 4 },
  { phase: 'expira', label: 'Expira...', duration: 6 },
  { phase: 'pausa', label: 'Pausa...', duration: 2 },
]

const breathingCycleSeconds = breathingSteps.reduce((total, step) => total + step.duration, 0)

interface TimerBreathingProps {
  totalSeconds: number
  onComplete: () => void
}

export default function TimerBreathing({ totalSeconds = 180, onComplete }: TimerBreathingProps) {
  const safeTotalSeconds = Number.isFinite(totalSeconds) && totalSeconds > 0
    ? Math.floor(totalSeconds)
    : 180
  const [secondsLeft, setSecondsLeft] = useState(safeTotalSeconds)
  const [stepIndex, setStepIndex] = useState(0)
  const [stepSecondsLeft, setStepSecondsLeft] = useState(breathingSteps[0].duration)
  const [isRunning, setIsRunning] = useState(true)

  const onCompleteRef = useRef(onComplete)
  const secondsLeftRef = useRef(safeTotalSeconds)
  const stepIndexRef = useRef(0)
  const stepSecondsLeftRef = useRef(breathingSteps[0].duration)
  const completionFiredRef = useRef(false)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    if (!isRunning) return

    const interval = window.setInterval(() => {
      if (secondsLeftRef.current <= 1) {
        secondsLeftRef.current = 0
        setSecondsLeft(0)
        setIsRunning(false)

        if (!completionFiredRef.current) {
          completionFiredRef.current = true
          onCompleteRef.current()
        }
        return
      }

      const nextSecondsLeft = secondsLeftRef.current - 1
      secondsLeftRef.current = nextSecondsLeft
      setSecondsLeft(nextSecondsLeft)

      const nextStepSecondsLeft = stepSecondsLeftRef.current - 1
      if (nextStepSecondsLeft <= 0) {
        const nextIndex = (stepIndexRef.current + 1) % breathingSteps.length
        stepIndexRef.current = nextIndex
        stepSecondsLeftRef.current = breathingSteps[nextIndex].duration
        setStepIndex(nextIndex)
        setStepSecondsLeft(breathingSteps[nextIndex].duration)
      } else {
        stepSecondsLeftRef.current = nextStepSecondsLeft
        setStepSecondsLeft(nextStepSecondsLeft)
      }
    }, 1000)

    return () => window.clearInterval(interval)
  }, [isRunning])

  const step = breathingSteps[stepIndex]
  const minutes = Math.floor(secondsLeft / 60)
  const secs = secondsLeft % 60
  const timeLabel = minutes + ':' + secs.toString().padStart(2, '0')
  const animationStyle = {
    animationDuration: breathingCycleSeconds + 's',
    animationPlayState: isRunning ? 'running' as const : 'paused' as const,
  }

  return (
    <div className="flex w-full flex-col items-center gap-[clamp(0.5rem,1.8dvh,1.25rem)] text-center">
      <div className="respira-anel flex items-center justify-center" role="img" aria-label="Os pulmões de folha crescem ao inspirar e diminuem ao expirar">
        <div data-testid="breathing-orb" className="respira-breathing-orb w-full" style={animationStyle}>
          <Pulmoes className="w-full" />
        </div>
      </div>

      <div>
        <p role="status" aria-live="polite" aria-atomic="true" className="text-[clamp(2.75rem,7dvh,4rem)] leading-none font-bold tracking-tighter text-tinta">
          {step.label}
        </p>
        <p className="mt-2 text-xl font-semibold text-suave tabular-nums">
          {stepSecondsLeft} {stepSecondsLeft === 1 ? 'segundo' : 'segundos'}
        </p>
      </div>

      <div className="flex items-center gap-2" aria-label="Fases da respiração">
        {breathingSteps.map((breathingStep, index) => (
          <div
            key={breathingStep.phase}
            aria-label={breathingStep.label.replace('...', '')}
            aria-current={index === stepIndex ? 'step' : undefined}
            className={'h-2 rounded-full transition-all duration-500 ' + (index === stepIndex ? 'w-8 bg-folha' : 'w-2 bg-tinta/30')}
          />
        ))}
      </div>

      <p className="mx-auto max-w-xs text-sm leading-6 text-suave">
        Se segurar o ar causar desconforto, não force: respire normalmente.
      </p>

      <div className="flex w-full items-center justify-between">
        <span className="text-3xl font-bold tabular-nums text-tinta">{timeLabel}</span>
        <button
          type="button"
          onClick={() => setIsRunning(running => !running)}
          aria-pressed={!isRunning}
          aria-label={isRunning ? 'Pausar respiração guiada' : 'Retomar respiração guiada'}
          className="min-h-14 rounded-full bg-acao px-8 text-lg font-bold text-sobre"
        >
          {isRunning ? 'Pausar' : 'Continuar'}
        </button>
      </div>
    </div>
  )
}
