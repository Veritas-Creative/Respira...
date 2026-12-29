'use client'

import { useEffect, useState } from 'react'
import { addCravingLog, getStorageError, loadAppData } from '@/lib/storage'
import { unifiedHistory, rememberedStrategy } from '@/lib/history'
import { strategyOptions } from '@/data/triggers'
import type { CravingLog } from '@/types'
import TimerBreathing from '@/components/TimerBreathing'
import Pulmoes from '@/components/Pulmoes'
import MotivationalPhrase from '@/components/MotivationalPhrase'
import TriggerForm from '@/components/TriggerForm'
import BottomNav from '@/components/BottomNav'
import SettingsLink from '@/components/SettingsLink'
import { sosCompletionPhrases } from '@/data/phrases'
import { ArrowLeft, Droplets, Wind, Footprints, CheckCircle } from 'lucide-react'
import Link from 'next/link'

// ── Fluxo SOS ─────────────────────────────────────────────
// Bateu vontade → Respira 3min → Frase → Dicas → Gatilho → Passei
type SOSPhase = 'breathing' | 'phrase' | 'tips' | 'log' | 'done'

const tips = [
  { id: 'agua', icon: Droplets, label: 'Beba água', desc: 'Um copo de água agora.', confirm: 'Vai lá pegar o copo. Devagar, gole por gole.' },
  { id: 'ambiente', icon: Wind, label: 'Muda o ambiente', desc: 'Sai da sala, abre a janela.', confirm: 'Levanta e troca de lugar. O corpo ajuda a cabeça.' },
  { id: 'andar', icon: Footprints, label: 'Anda um pouco', desc: 'Uns 2 minutos é suficiente.', confirm: 'Dois minutos andando. Só isso, sem pressa.' },
] as const

type TipId = (typeof tips)[number]['id']

export default function SOSPage() {
  const [phase, setPhase] = useState<SOSPhase>('breathing')
  const [outcome, setOutcome] = useState<'resisted' | 'smoked'>('resisted')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [chosenTip, setChosenTip] = useState<TipId | null>(null)
  const [remembered, setRemembered] = useState<ReturnType<typeof rememberedStrategy>>()
  useEffect(() => { setRemembered(rememberedStrategy(unifiedHistory(loadAppData()))) }, [])
  const chosen = tips.find((t) => t.id === chosenTip)
  const [completionPhrase] = useState(
    () => sosCompletionPhrases[Math.floor(Math.random() * sosCompletionPhrases.length)]
  )

  const resisted = phase === 'done' ? loadAppData().cravingLogs.filter(log => log.resisted).length : 0

  function handleTimerComplete() {
    setPhase('phrase')
  }

  function handleSaveTrigger(log: Omit<CravingLog, 'id' | 'timestamp'>) {
    setSaveError(null)
    const entry: CravingLog = {
      ...log,
      id: 'craving-' + Date.now(),
      timestamp: new Date().toISOString(),
    }
    if (!addCravingLog(entry)) {
      setSaveError(getStorageError() || 'Não foi possível salvar o registro. Tente novamente.')
      return
    }
    setOutcome(entry.resisted ? 'resisted' : 'smoked')
    setPhase('done')
  }

  return (
    <div className="noite min-h-dvh bg-fundo text-tinta flex flex-col pb-safe mb-nav-curta">
      <div className="max-w-md mx-auto w-full flex flex-col flex-1">

        {/* Header */}
        <div className="flex items-center gap-3 px-5 pt-4 pb-2">
          <Link href="/home" id="btn-sos-back" className="w-10 h-10 flex items-center justify-center rounded-xl bg-cartao border border-tinta/15">
            <ArrowLeft size={18} className="text-suave" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-tinta">SOS Vontade</h1>
            <p className="text-suave text-xs">
              {phase === 'breathing' && 'Respira. Só isso agora.'}
              {phase === 'phrase' && 'Você está atravessando.'}
              {phase === 'tips' && 'Escolha uma ação para agora.'}
              {phase === 'log' && 'O que ativou isso?'}
              {phase === 'done' && (outcome === 'resisted' ? 'Você conseguiu.' : 'Registro concluído sem julgamento.')}
            </p>
          </div>
          <SettingsLink />
        </div>


        {/* ── FASE: BREATHING ── */}
        {phase === 'breathing' && (
          <div className="flex-1 flex flex-col items-center justify-center px-6 gap-3 animate-float-up">
            <p className="text-center text-base leading-relaxed text-suave">
              Você não precisa vencer a vida inteira agora.
              <br />
              <span className="font-bold text-tinta">Só os próximos 3 minutos.</span>
            </p>

            <TimerBreathing totalSeconds={180} onComplete={handleTimerComplete} />

            <div className="flex flex-col gap-3 w-full">
              <button
                onClick={handleTimerComplete}
                className="w-full py-3 rounded-xl text-suave text-sm border border-tinta/15 active:bg-fraco transition-colors"
              >
                Avançar sem timer
              </button>
            </div>
          </div>
        )}

        {/* ── FASE: PHRASE ── */}
        {phase === 'phrase' && (
          <div className="flex-1 flex flex-col items-center justify-center px-8 gap-10 animate-float-up">
            <Pulmoes className="w-40 animate-breathe" />

            <div className="glass-card p-6 w-full border-verde/20">
              <MotivationalPhrase className="text-lg font-medium leading-relaxed" interval={10000} />
            </div>

            <div className="flex flex-col gap-3 w-full">
              <button
                id="btn-sos-to-tips"
                onClick={() => setPhase('tips')}
                className="w-full py-4 rounded-2xl bg-acao text-sobre font-semibold"
              >
                Continua aqui ↓
              </button>
              <button
                onClick={() => setPhase('breathing')}
                className="text-suave text-sm text-center underline underline-offset-4"
              >
                Ainda estou com vontade, voltar à respiração
              </button>
            </div>
          </div>
        )}

        {/* ── FASE: TIPS ── */}
        {phase === 'tips' && (
          <div className="flex-1 flex flex-col px-6 py-6 gap-8 animate-float-up">
            <div className="text-center">
              <h2 className="text-xl font-bold text-tinta">Escolha uma ação para agora.</h2>
              <p className="text-suave text-sm mt-1">Uma só. Pequenas ações quebram o ciclo da fissura.</p>
            </div>

            {remembered && (
              <div className="glass-card p-4 border-verde/30 text-sm">
                <p className="font-semibold">O que já ajudou você</p>
                <p className="text-suave mt-1">{strategyOptions.find(option => option.id === remembered.id)?.label} ajudou em {remembered.helped} registros recentes, segundo suas respostas. Se fizer sentido agora, você pode tentar novamente.</p>
              </div>
            )}
            <div className="flex flex-col gap-3" role="group" aria-label="Ações para agora">
              {tips.map(({ id, icon: Icon, label, desc }) => {
                const selected = chosenTip === id
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setChosenTip(id)}
                    className={`glass-card p-4 min-h-[56px] flex items-center gap-4 text-left w-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-azul ${
                      selected ? 'ring-2 ring-verde bg-verde/10' : 'active:bg-fraco'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-fraco flex items-center justify-center shrink-0">
                      {selected ? <CheckCircle size={18} className="text-verde" /> : <Icon size={18} className="text-azul" />}
                    </div>
                    <div>
                      <p className="text-tinta font-medium text-base">{label}</p>
                      <p className="text-suave text-sm">{desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>

            {chosen && (
              <p role="status" className="glass-card p-4 text-center text-tinta text-base leading-relaxed border-verde/30">
                Boa escolha. {chosen.confirm}
              </p>
            )}

            <div className="flex flex-col gap-3 mt-auto">
              <button
                id="btn-sos-to-log"
                onClick={() => setPhase('log')}
                className="w-full py-4 rounded-2xl bg-acao text-sobre font-semibold"
              >
                Registrar o que aconteceu
              </button>
              <Link href="/home" className="text-suave text-sm text-center underline underline-offset-4">Voltar sem registrar</Link>
            </div>
          </div>
        )}

        {/* ── FASE: LOG ── */}
        {phase === 'log' && (
          <div className="flex-1 flex flex-col px-6 py-4 overflow-y-auto animate-float-up">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-tinta">Registrar o gatilho</h2>
              <p className="text-suave text-sm mt-1">
                Entender o que ativou a vontade ajuda na próxima vez.
              </p>
            </div>
            <TriggerForm
              suggestedStrategy={chosenTip ?? undefined}
              saveError={saveError}
              onSave={handleSaveTrigger}
              onCancel={() => { setSaveError(null); setPhase('tips') }}
            />
          </div>
        )}

        {/* ── FASE: DONE ── */}
        {phase === 'done' && (
          <div className="flex-1 flex flex-col items-center justify-center px-8 gap-8 animate-float-up text-center">
            {outcome === 'resisted' ? (
              <>
                <Pulmoes className="w-full max-w-64" />
                <div>
                  <h2 className="text-6xl leading-none font-bold tracking-tighter">Que alívio.</h2>
                  <p className="mt-4 text-xl leading-snug font-semibold text-suave">{completionPhrase}</p>
                  {resisted > 0 && (
                    <p className="mt-4 text-lg font-bold text-verde">{resisted} {resisted === 1 ? 'vontade vencida' : 'vontades vencidas'}</p>
                  )}
                </div>
              </>
            ) : (
              <div>
                <h2 className="text-3xl font-bold">Você registrou o que aconteceu.</h2>
                <p className="mt-3 text-base leading-relaxed text-suave">
                  Uma recaída não apaga seu esforço.<br />Use esse registro para entender o gatilho e recomeçar sem culpa.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-3 w-full">
              <Link
                href="/home"
                id="btn-sos-done-home"
                className="w-full py-4 rounded-2xl bg-acao text-sobre font-semibold text-center block"
              >
                Voltar ao início
              </Link>
              <Link
                href="/progress"
                id="btn-sos-done-progress"
                className="w-full py-3 rounded-2xl border border-tinta/20 text-suave text-sm text-center block"
              >
                Ver meu progresso
              </Link>
            </div>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  )
}
