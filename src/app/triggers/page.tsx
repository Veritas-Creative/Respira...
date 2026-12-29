'use client'

import { useEffect, useState } from 'react'
import { loadAppData, addCravingLog, getStorageError, AO_SALVAR } from '@/lib/storage'
import { unifiedHistory, type HistoryEntry } from '@/lib/history'
import PatternSummary from '@/components/PatternSummary'
import type { CravingLog } from '@/types'
import TriggerForm from '@/components/TriggerForm'
import BottomNav from '@/components/BottomNav'
import SettingsLink from '@/components/SettingsLink'
import { defaultTriggers, moodOptions } from '@/data/triggers'
import DiaryDetailModal from '@/components/DiaryDetailModal'
import { Plus, BookOpen, CigaretteOff, Cigarette } from 'lucide-react'
import clsx from 'clsx'

export default function TriggersPage() {
  const [logs, setLogs] = useState<HistoryEntry[]>([])
  const [showForm, setShowForm] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [selectedLog, setSelectedLog] = useState<HistoryEntry | null>(null)

  const [filter, setFilter] = useState<'all' | 'resisted' | 'smoked'>('all')
  const [visibleCount, setVisibleCount] = useState(25)
  const filtered = logs.filter(log => filter === 'all' || log.resisted === (filter === 'resisted'))

  function reload() {
    const data = loadAppData()
    setLogs(unifiedHistory(data))
  }

  useEffect(() => {
    reload()
    if (new URLSearchParams(window.location.search).get('novo') === '1') setShowForm(true)
    window.addEventListener(AO_SALVAR, reload)
    return () => window.removeEventListener(AO_SALVAR, reload)
  }, [])

  function handleSave(log: Omit<CravingLog, 'id' | 'timestamp'>) {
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
    setShowForm(false)
    setSuccessMessage('Registro salvo no diário.')
    setFilter('all')
    setVisibleCount(25)
    window.setTimeout(() => setSuccessMessage(null), 3000)
    reload()
  }

  function getTriggerLabel(id: string) {
    return defaultTriggers.find(t => t.id === id)?.label ?? (id || 'Gatilho não informado')
  }

  function getTriggerEmoji(id: string) {
    return defaultTriggers.find(t => t.id === id)?.emoji ?? '💭'
  }

  function getMoodEmoji(id?: string) {
    return moodOptions.find(m => m.id === id)?.emoji ?? ''
  }

  function formatDate(iso: string) {
    const d = new Date(iso)
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="min-h-screen bg-fundo flex flex-col pb-safe mb-nav">
      <div className="max-w-md mx-auto w-full px-5 pt-10 flex flex-col gap-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen size={18} className="text-azul" />
              <h1 className="text-xl font-bold text-tinta">Meu diário</h1>
            </div>
            <p className="text-suave text-sm mt-0.5">
              {logs.length > 0 ? `${logs.length} registros` : 'Nenhum registro ainda'}
            </p>
          </div>
          <div className="ml-2 flex gap-2"><button
            id="btn-new-trigger"
            aria-label="Novo registro"
            onClick={() => setShowForm(true)}
            className="w-10 h-10 rounded-xl bg-acao flex items-center justify-center"
          >
            <Plus size={20} className="text-sobre" />
          </button><SettingsLink /></div>
        </div>



        {/* Success message toast */}
        {successMessage && (
          <div role="status" className="bg-verde/10 text-verde border border-verde/20 p-3.5 rounded-xl text-sm font-medium animate-float-up flex items-center justify-center gap-2">
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form inline */}
        {showForm && (
          <div className="glass-card p-5 animate-slide-in">
            <h2 className="text-tinta font-semibold mb-4">Novo registro</h2>
            <TriggerForm onSave={handleSave} saveError={saveError} onCancel={() => { setSaveError(null); setShowForm(false) }} />
          </div>
        )}

        {/* Empty state */}
        {logs.length === 0 && !showForm && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-cartao border border-tinta/15 flex items-center justify-center">
              <BookOpen size={28} className="text-suave" />
            </div>
            <div>
              <p className="text-tinta font-medium">Nenhum gatilho registrado</p>
              <p className="text-suave text-sm mt-1">
                Quando bater vontade, registre aqui.
                <br />
                Com o tempo, padrões ficam claros.
              </p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="px-6 py-3 rounded-xl bg-acao text-sobre font-medium text-sm"
            >
              Registrar primeiro gatilho
            </button>
          </div>
        )}

        {!showForm && <PatternSummary entries={logs} />}
        {logs.length > 0 && <div className="flex flex-col gap-2">
          <h2 className="font-semibold text-tinta">Histórico</h2>
          <div className="flex gap-2" role="group" aria-label="Filtrar histórico">
            {([{ id: 'all', label: 'Todos' }, { id: 'resisted', label: 'Não fumei' }, { id: 'smoked', label: 'Fumei' }] as const).map(item => (
              <button key={item.id} type="button" aria-pressed={filter === item.id}
                onClick={() => { setFilter(item.id); setVisibleCount(25) }}
                className={clsx('flex-1 rounded-xl border py-2 text-xs font-medium', filter === item.id ? 'bg-acao text-sobre' : 'border-tinta/15 text-suave')}>{item.label}</button>
            ))}
          </div>
          {!filtered.length && <p className="text-suave text-sm">Nenhum registro neste filtro.</p>}
        </div>}
        {/* Log list */}
        {logs.length > 0 && (
          <div className="flex flex-col gap-3">
            {filtered.slice(0, visibleCount).map(log => (
              <button
                key={log.id}
                onClick={() => setSelectedLog(log)}
                className={clsx(
                  'glass-card p-4 flex gap-3 w-full text-left cursor-pointer active:scale-[0.98] transition-transform',
                  log.resisted
                    ? 'border-verde/15'
                    : 'border-rosa/15'
                )}
              >
                <div className="text-2xl shrink-0 pt-0.5">{getTriggerEmoji(log.trigger)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-tinta font-medium text-sm truncate">
                      {getTriggerLabel(log.trigger)}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      {log.resisted
                        ? <span className="text-xs text-verde flex items-center gap-1"><CigaretteOff size={14} aria-hidden="true" /> Não fumei</span>
                        : <span className="text-xs text-rosa flex items-center gap-1"><Cigarette size={14} aria-hidden="true" /> Fumei</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-suave text-xs">{formatDate(log.timestamp)}</span>
                    {log.mood && <span className="text-xs">{getMoodEmoji(log.mood)}</span>}
                    {/* Intensity dots */}
                    {!log.intensityUnreported && <div className="flex gap-0.5 ml-auto">
                      {[1,2,3,4,5].map(n => (
                        <div
                          key={n}
                          className={clsx(
                            'w-1.5 h-1.5 rounded-full',
                            n <= log.intensity ? 'bg-azul' : 'bg-fraco'
                          )}
                        />
                      ))}
                    </div>}
                  </div>
                  {log.notes && (
                    <p className="text-suave text-xs mt-1.5 line-clamp-2">{log.notes}</p>
                  )}
                </div>
              </button>
            ))}
            {visibleCount < filtered.length && <button type="button" onClick={() => setVisibleCount(n => n + 25)} className="rounded-xl border border-tinta/20 py-3 text-sm">Carregar mais registros</button>}
          </div>
        )}
      </div>

      {selectedLog && (
        <DiaryDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
      )}

      <BottomNav />
    </div>
  )
}
