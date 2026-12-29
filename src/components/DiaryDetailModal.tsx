'use client'

import type { CravingLog } from '@/types'
import { defaultTriggers, moodOptions } from '@/data/triggers'
import { CigaretteOff, Cigarette, X, Clock, Flame, MessageCircle } from 'lucide-react'
import clsx from 'clsx'

interface Props {
  log: CravingLog
  onClose: () => void
}

export default function DiaryDetailModal({ log, onClose }: Props) {
  const trigger = defaultTriggers.find(t => t.id === log.trigger)
  const mood = moodOptions.find(m => m.id === log.mood)

  const date = new Date(log.timestamp)
  const formattedDate = date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
  const formattedTime = date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-cartao rounded-t-3xl sm:rounded-3xl w-full max-w-md p-6 border border-tinta/15 max-h-[85vh] overflow-y-auto animate-slide-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <span className="text-4xl">{trigger?.emoji ?? '💭'}</span>
            <div>
              <h2 className="text-tinta font-bold text-lg">{trigger?.label ?? log.trigger}</h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                {log.resisted ? (
                  <span className="flex items-center gap-1 text-verde text-xs font-medium">
                    <CigaretteOff size={12} /> Resistiu
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-rosa text-xs font-medium">
                    <Cigarette size={12} /> Fumou
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-fraco flex items-center justify-center text-suave hover:text-tinta transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Info rows */}
        <div className="flex flex-col gap-3">
          {/* Date/time */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-fundo">
            <Clock size={16} className="text-azul shrink-0" />
            <div>
              <p className="text-tinta text-sm font-medium capitalize">{formattedDate}</p>
              <p className="text-suave text-xs">{formattedTime}</p>
            </div>
          </div>

          {/* Intensity */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-fundo">
            <Flame size={16} className="text-ambar shrink-0" />
            <div className="flex-1">
              <p className="text-suave text-xs mb-1.5">Intensidade</p>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map(n => (
                  <div
                    key={n}
                    className={clsx(
                      'w-8 h-2 rounded-full transition-colors',
                      n <= log.intensity ? 'bg-folha' : 'bg-fraco'
                    )}
                  />
                ))}
              </div>
              <p className="text-suave text-xs mt-1">
                {log.intensity <= 2 ? 'Leve' : log.intensity <= 3 ? 'Moderada' : 'Forte'}
              </p>
            </div>
          </div>

          {/* Mood */}
          {mood && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-fundo">
              <span className="text-xl shrink-0">{mood.emoji}</span>
              <div>
                <p className="text-suave text-xs">Humor</p>
                <p className="text-tinta text-sm font-medium">{mood.label}</p>
              </div>
            </div>
          )}

          {/* Duration */}
          {log.durationMinutes != null && log.durationMinutes > 0 && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-fundo">
              <Clock size={16} className="text-suave shrink-0" />
              <div>
                <p className="text-suave text-xs">Durou</p>
                <p className="text-tinta text-sm font-medium">{log.durationMinutes} minutos</p>
              </div>
            </div>
          )}

          {/* Notes */}
          {log.notes && (
            <div className="flex gap-3 p-3 rounded-xl bg-fundo">
              <MessageCircle size={16} className="text-suave shrink-0 mt-0.5" />
              <div>
                <p className="text-suave text-xs mb-1">Anotação</p>
                <p className="text-tinta text-sm leading-relaxed whitespace-pre-wrap">{log.notes}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
