'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, ShieldCheck } from 'lucide-react'
import { clearAppData, getStorageError, loadAppData } from '@/lib/storage'
import BackupControls from '@/components/BackupControls'
import { abrirNuvem, buscarNuvem, useNuvem } from '@/components/Nuvem'

export default function RecoveryPage() {
  const router = useRouter()
  const nuvem = useNuvem()
  const [error, setError] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    loadAppData()
    setError(getStorageError())
  }, [])

  function trazerDaNuvem() {
    if (!clearAppData()) {
      setError(getStorageError() || 'Não foi possível preparar este aparelho.')
      return
    }
    if (nuvem) buscarNuvem()
    else abrirNuvem()
    router.replace('/onboarding')
  }

  function resetCorruptData() {
    if (!clearAppData()) {
      setError(getStorageError() || 'Não foi possível apagar os dados locais.')
      return
    }
    router.replace('/onboarding')
  }

  return (
    <main className="min-h-screen bg-fundo px-5 py-12 text-tinta">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ambar/10 text-ambar">
            <AlertTriangle size={24} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Recuperar dados</h1>
            <p className="text-sm text-suave">Respira</p>
          </div>
        </div>

        <section className="glass-card p-5">
          <h2 className="font-semibold">O armazenamento local precisa de atenção.</h2>
          <p className="mt-2 text-sm leading-6 text-suave">
            O Respira encontrou dados inválidos e bloqueou novas gravações para evitar sobrescrever o conteúdo original.
          </p>
          {error && <p role="alert" className="mt-3 rounded-xl border border-rosa/30 bg-rosa/10 p-3 text-sm text-rosa">{error}</p>}
        </section>

        <section className="glass-card p-5 flex flex-col gap-3">
          <h2 className="font-semibold">1. Trazer da nuvem</h2>
          <p className="text-sm leading-6 text-suave">
            Se você usa Salvar na nuvem, seus registros voltam com o seu código. O conteúdo com defeito deste aparelho é substituído.
          </p>
          <button type="button" onClick={trazerDaNuvem} className="rounded-xl bg-acao px-4 py-3 font-semibold text-sobre">
            Trazer da nuvem
          </button>
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-suave">Tenho um arquivo de backup antigo</summary>
            <BackupControls />
          </details>
        </section>

        <section className="glass-card p-5 flex flex-col gap-3">
          <h2 className="font-semibold">2. Começar do zero</h2>
          <p className="text-sm leading-6 text-suave">
            Use esta opção só se não usa a nuvem ou não quer recuperar o histórico atual. A ação apaga os dados locais do Respira neste navegador.
          </p>
          {!confirmReset ? (
            <button type="button" onClick={() => setConfirmReset(true)} className="rounded-xl border border-rosa/30 px-4 py-3 text-sm font-semibold text-rosa">
              Apagar dados corrompidos
            </button>
          ) : (
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmReset(false)} className="flex-1 rounded-xl border border-tinta/15 px-4 py-3 text-sm text-suave">
                Cancelar
              </button>
              <button type="button" onClick={resetCorruptData} className="flex-1 rounded-xl bg-rosa px-4 py-3 text-sm font-semibold text-fundo">
                Confirmar exclusão
              </button>
            </div>
          )}
        </section>

        <p className="flex items-start gap-2 text-xs leading-5 text-tenue">
          <ShieldCheck size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          Para não perder seus registros, ligue Salvar na nuvem, em Configurações.
        </p>
      </div>
    </main>
  )
}
