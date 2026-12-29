'use client'

import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import type { ControleNuvem } from '@/lib/nuvem/codigo-acesso.mjs'
import { aplicarRegistros, paraRegistros } from '@/lib/nuvem/registros'
import { AO_SALVAR, clearAppData, getStorageError, loadAppData, saveAppData } from '@/lib/storage'

let controle: ControleNuvem | null = null
let estado: '' | 'Ligado' | 'Erro' = ''
const ouvintes = new Set<() => void>()
const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }

/** '' desligado, 'Ligado' ou 'Erro'. */
export const useNuvem = () => useSyncExternalStore(assinar, () => estado, () => '' as const)
export const abrirNuvem = () => controle?.abrir()
export const entrarNuvem = () => controle?.entrar()
export const apagarNuvem = async () => { if (controle?.ligada()) await controle.apagarNuvem() }
export const buscarNuvem = () => controle?.mudou()

/** Liga o "Salvar na nuvem" e redesenha a tela quando chega algo de outro aparelho. */
export default function Nuvem({ children }: { children: React.ReactNode }) {
  const [versao, setVersao] = useState(0)
  const pathname = usePathname()
  const rota = useRef(pathname)
  useEffect(() => { rota.current = pathname }, [pathname])

  useEffect(() => {
    let vivo = true
    const mudou = () => controle?.mudou()
    void import('@/lib/nuvem/codigo-acesso.mjs').then(({ iniciarCodigo }) => {
      if (!vivo) return
      controle = iniciarCodigo({
        prefixo: 'respira',
        nomeApp: 'Respira',
        oQue: 'seus registros',
        cor: '#0b3a5b',
        url: 'https://tnozfkqmdukyhxrezqje.supabase.co',
        chavePublica: 'sb_publishable_mv9Oiw_dDjkxn-NW2-h9Kg_nZDkPBQH',
        avisos: ['<b>Vão para a nuvem</b> seu perfil, vontades, recaídas, diário, plano, registros de medicamentos e acompanhamento diário. Lembretes ficam em cada aparelho.'],
        avisoJuntar: 'Este aparelho já tem registros. Eles vão se juntar aos que estão na nuvem.\n\nJuntar?',
        temDados: () => Boolean(loadAppData().profile),
        ler: () => paraRegistros(loadAppData()),
        aplicar({ trazidos, removidos }) {
          if (!saveAppData(aplicarRegistros(loadAppData(), trazidos, removidos))) throw new Error(getStorageError() ?? 'Não foi possível salvar.')
          // No meio do SOS ou de um registro, a tela não pode recomeçar: o dado já está salvo e aparece depois.
          if (!/^\/(sos|triggers|recovery|plan|report)/.test(rota.current)) setVersao(v => v + 1)
        },
        limparLocal() { clearAppData(); location.replace('/onboarding') },
        aoMudarEstado(novo) { estado = novo; ouvintes.forEach(f => f()) },
      })
      window.addEventListener(AO_SALVAR, mudou)
    })
    return () => {
      vivo = false
      window.removeEventListener(AO_SALVAR, mudou)
      controle?.encerrar()
      controle = null
    }
  }, [])

  return <Fragment key={versao}>{children}</Fragment>
}
