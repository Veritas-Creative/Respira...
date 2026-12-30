'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getStorageError, loadAppData, saveProfile, clearAppData } from '@/lib/storage'
import type { UserProfile } from '@/types'
import { defaultTriggers, quitReasons } from '@/data/triggers'
import { formatDateTimeLocal, parseDateTimeLocal } from '@/lib/dates'
import BottomNav from '@/components/BottomNav'
import Credit from '@/components/Credit'
import { abrirNuvem, entrarNuvem, apagarNuvem, useNuvem } from '@/components/Nuvem'
import InstallApp from '@/components/InstallApp'
import Coletivo from '@/components/Coletivo'
import NotificationSettings from '@/components/NotificationSettings'
import { Settings, Heart, AlertTriangle, ChevronRight, User, ExternalLink, HeartHandshake, Cloud, Smartphone, KeyRound } from 'lucide-react'

export default function SettingsPage() {
  const router = useRouter()
  const nuvem = useNuvem()
  const [apagando, setApagando] = useState(false)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [cigs, setCigs] = useState('')
  const [price, setPrice] = useState('')
  const [cigsPerPack, setCigsPerPack] = useState('')
  const [lastSmoked, setLastSmoked] = useState('')
  const [reason, setReason] = useState('')
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>([])
  const [formError, setFormError] = useState<string | null>(null)
  const [clearError, setClearError] = useState<string | null>(null)

  function populateForm(value: UserProfile) {
    setCigs(String(value.cigarettesPerDay))
    setPrice(String(value.packPrice))
    setCigsPerPack(String(value.cigarettesPerPack))
    setLastSmoked(formatDateTimeLocal(new Date(value.lastSmoked)))
    setReason(value.quitReason)
    setSelectedTriggers(value.triggers || [])
  }

  useEffect(() => {
    const data = loadAppData()
    if (data.profile) {
      setProfile(data.profile)
      setCigs(String(data.profile.cigarettesPerDay))
      setPrice(String(data.profile.packPrice))
      setCigsPerPack(String(data.profile.cigarettesPerPack))
      setLastSmoked(formatDateTimeLocal(new Date(data.profile.lastSmoked)))
      setReason(data.profile.quitReason)
      setSelectedTriggers(data.profile.triggers || [])
    } else {
      router.replace('/onboarding')
    }
  }, [router])

  function startEditing() {
    if (profile) populateForm(profile)
    setFormError(null)
    setIsEditing(true)
  }

  function toggleTrigger(id: string) {
    setSelectedTriggers(current => current.includes(id)
      ? current.filter(item => item !== id)
      : [...current, id])
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!profile) return
    setFormError(null)

    const cigarettesPerDay = Number(cigs)
    const packPrice = Number(price)
    const cigarettesPerPack = Number(cigsPerPack)
    const lastSmokedIso = parseDateTimeLocal(lastSmoked)

    if (!Number.isFinite(cigarettesPerDay) || cigarettesPerDay <= 0 || cigarettesPerDay > 200) {
      setFormError('Informe entre 1 e 200 cigarros por dia.')
      return
    }
    if (!Number.isFinite(packPrice) || packPrice < 0 || packPrice > 10000) {
      setFormError('Informe um preço de maço válido.')
      return
    }
    if (!Number.isFinite(cigarettesPerPack) || cigarettesPerPack <= 0 || cigarettesPerPack > 200) {
      setFormError('Informe uma quantidade válida de cigarros por maço.')
      return
    }
    if (!lastSmokedIso || Date.parse(lastSmokedIso) > Date.now()) {
      setFormError('A data do último cigarro precisa ser válida e não pode estar no futuro.')
      return
    }

    const updated: UserProfile = {
      ...profile,
      cigarettesPerDay,
      packPrice,
      cigarettesPerPack,
      lastSmoked: lastSmokedIso,
      quitReason: reason,
      triggers: selectedTriggers,
    }
    if (!saveProfile(updated)) {
      setFormError(getStorageError() || 'Não foi possível salvar as alterações. Tente novamente.')
      return
    }
    setProfile(updated)
    setIsEditing(false)
  }

  async function handleClearData() {
    setClearError(null)
    setApagando(true)
    try {
      await apagarNuvem()
    } catch {
      setClearError('Não consegui apagar da nuvem agora. Confira a internet e tente de novo. Nada foi apagado.')
      return
    } finally {
      setApagando(false)
    }
    if (!clearAppData()) {
      setClearError(getStorageError() || 'Não foi possível apagar os dados locais.')
      return
    }
    router.replace('/onboarding')
  }

  if (!profile) return null

  const triggerLabels = profile.triggers.map(id => defaultTriggers.find(trigger => trigger.id === id)?.label || id)

  return (
    <div className="min-h-screen bg-fundo flex flex-col pb-safe mb-nav">
      <div className="max-w-md mx-auto w-full px-5 pt-10 flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <Settings size={20} className="text-azul" />
          <h1 className="text-xl font-bold text-tinta">Configurações</h1>
        </div>

        <section className="glass-card p-4 flex flex-col gap-3" aria-labelledby="dados-title">
          <h2 id="dados-title" className="font-semibold text-tinta">Seus dados</h2>
          <div className="flex items-start gap-3 rounded-xl bg-fundo p-3">
            {nuvem ? <Cloud size={20} className="shrink-0 text-azul" aria-hidden="true"/> : <Smartphone size={20} className="shrink-0 text-azul" aria-hidden="true"/>}
            <div className="flex-1"><p className="font-medium text-sm">{nuvem === 'Ligado' ? 'Salvamento na nuvem ativo' : nuvem === 'Erro' ? 'Confira o salvamento na nuvem' : 'Somente neste aparelho'}</p>
              <p className="text-xs text-suave mt-1">{nuvem === 'Ligado' ? 'Seus registros também são sincronizados de forma criptografada. Guarde seu código.' : nuvem === 'Erro' ? 'Não consegui confirmar a sincronização. Seus registros locais continuam aqui.' : 'Se formatar, perder o aparelho ou apagar os dados do navegador, poderá perder seu histórico. Não enviamos seus registros de saúde sem sua escolha.'}</p></div>
          </div>
          <button type="button" onClick={abrirNuvem} className="flex min-h-12 w-full items-center gap-3 rounded-xl bg-acao text-sobre p-3 text-left">
            <Cloud size={21} className="shrink-0" aria-hidden="true"/><span className="flex-1"><span className="block font-semibold">{nuvem ? 'Gerenciar salvamento na nuvem' : 'Salvar na nuvem'}</span><span className="block text-xs opacity-90">{nuvem ? 'Ver código e opções de sincronização' : 'Gere um código. Acesse em outros aparelhos, sem e-mail ou senha.'}</span></span>
            <ChevronRight size={16} aria-hidden="true"/>
          </button>
          {!nuvem && <button type="button" onClick={entrarNuvem} className="flex w-full items-center gap-3 min-h-11 border border-tinta/20 rounded-xl p-3 text-left"><KeyRound size={20} className="shrink-0 text-azul" aria-hidden="true"/><span className="flex-1"><span className="block font-semibold text-sm">Entrar</span><span className="block text-xs text-suave">Já salvou seus dados? Use seu código de acesso.</span></span><ChevronRight size={16} aria-hidden="true"/></button>}
          {!nuvem && <p className="text-xs text-suave">Continuar somente neste aparelho não exige nenhuma ação. Você pode mudar de ideia depois.</p>}
        </section>

        <InstallApp />

        <div className="glass-card overflow-hidden">
          <div className="p-4 border-b border-tinta/15 flex justify-between items-center bg-fraco/50">
            <div className="flex items-center gap-2 text-tinta font-medium">
              <User size={16} className="text-azul" />
              Meus dados
            </div>
            {!isEditing ? (
              <button type="button" onClick={startEditing} className="text-azul text-sm font-medium">
                Editar perfil
              </button>
            ) : (
              <button type="button" onClick={() => { populateForm(profile); setFormError(null); setIsEditing(false) }} className="text-suave text-sm">
                Cancelar
              </button>
            )}
          </div>

          {!isEditing ? (
            <div className="p-4 flex flex-col gap-3">
              <div className="flex justify-between gap-4">
                <span className="text-suave text-sm">Cigarros por dia</span>
                <span className="text-tinta font-medium">{profile.cigarettesPerDay}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-suave text-sm">Preço do maço</span>
                <span className="text-tinta font-medium">R$ {profile.packPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-suave text-sm">Cigarros no maço</span>
                <span className="text-tinta font-medium">{profile.cigarettesPerPack}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-suave text-sm">Último cigarro</span>
                <span className="text-right text-tinta text-sm">{new Date(profile.lastSmoked).toLocaleString('pt-BR')}</span>
              </div>
              <div className="flex flex-col mt-1">
                <span className="text-suave text-sm mb-1">Motivo principal</span>
                <span className="text-tinta font-medium text-sm p-3 rounded-lg bg-fraco">
                  {profile.quitReason || 'Nenhum motivo definido'}
                </span>
              </div>
              <div className="flex flex-col mt-1">
                <span className="text-suave text-sm mb-1">Gatilhos selecionados</span>
                <span className="text-tinta text-sm p-3 rounded-lg bg-fraco">
                  {triggerLabels.length ? triggerLabels.join(', ') : 'Nenhum gatilho selecionado'}
                </span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="p-4 flex flex-col gap-4">
              <div>
                <label htmlFor="profile-cigarettes-per-day" className="block text-suave text-sm mb-1">Cigarros por dia</label>
                <input id="profile-cigarettes-per-day" type="number" min="1" max="200" required value={cigs} onChange={e => setCigs(e.target.value)} className="w-full bg-fundo border border-tinta/30 rounded-lg px-3 py-2 text-tinta" />
              </div>
              <div>
                <label htmlFor="profile-pack-price" className="block text-suave text-sm mb-1">Preço do maço (R$)</label>
                <input id="profile-pack-price" type="number" min="0" max="10000" step="0.01" required value={price} onChange={e => setPrice(e.target.value)} className="w-full bg-fundo border border-tinta/30 rounded-lg px-3 py-2 text-tinta" />
              </div>
              <div>
                <label htmlFor="profile-cigarettes-per-pack" className="block text-suave text-sm mb-1">Cigarros por maço</label>
                <input id="profile-cigarettes-per-pack" type="number" min="1" max="200" required value={cigsPerPack} onChange={e => setCigsPerPack(e.target.value)} className="w-full bg-fundo border border-tinta/30 rounded-lg px-3 py-2 text-tinta" />
              </div>
              <div>
                <label htmlFor="profile-last-smoked" className="block text-suave text-sm mb-1">Data e horário do último cigarro</label>
                <input id="profile-last-smoked" type="datetime-local" max={formatDateTimeLocal(new Date())} required value={lastSmoked} onChange={e => setLastSmoked(e.target.value)} className="w-full bg-fundo border border-tinta/30 rounded-lg px-3 py-2 text-tinta " />
              </div>
              <div>
                <label htmlFor="profile-quit-reason" className="block text-suave text-sm mb-1">Motivo principal</label>
                <select id="profile-quit-reason" value={reason} onChange={e => setReason(e.target.value)} className="w-full bg-fundo border border-tinta/30 rounded-lg px-3 py-2 text-tinta">
                  <option value="">Selecione...</option>
                  {quitReasons.map(item => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <fieldset>
                <legend className="block text-suave text-sm mb-2">Gatilhos que você quer acompanhar</legend>
                <div className="grid grid-cols-2 gap-2">
                  {defaultTriggers.filter(item => item.id !== 'outro').map(item => (
                    <button key={item.id} type="button" aria-pressed={selectedTriggers.includes(item.id)} onClick={() => toggleTrigger(item.id)} className={'rounded-lg border px-3 py-2 text-left text-sm ' + (selectedTriggers.includes(item.id) ? 'border-azul bg-azul/10 text-azul' : 'border-tinta/15 text-suave')}>
                      <span aria-hidden="true">{item.emoji}</span> {item.label}
                    </button>
                  ))}
                </div>
              </fieldset>
              {formError && <p role="alert" className="rounded-lg border border-rosa/30 bg-rosa/10 p-3 text-sm text-rosa">{formError}</p>}
              <button type="submit" className="w-full py-3 rounded-xl bg-acao text-sobre font-semibold mt-2">
                Salvar alterações
              </button>
            </form>
          )}
          {!isEditing && formError && <p role="alert" className="mx-4 mb-4 rounded-lg border border-rosa/30 bg-rosa/10 p-3 text-sm text-rosa">{formError}</p>}
        </div>

        <Coletivo />

        <div id="lembretes" className="scroll-mt-4"><NotificationSettings /></div>

        <section className="glass-card p-4 flex flex-col gap-3" aria-labelledby="support-resources-title">
          <div className="flex items-center gap-2">
            <HeartHandshake size={19} className="text-verde" aria-hidden="true" />
            <h2 id="support-resources-title" className="font-semibold text-tinta">Apoio profissional gratuito</h2>
          </div>
          <p className="text-sm leading-6 text-suave">
            Você não precisa fazer isso sozinho. O SUS oferece tratamento para parar de fumar. Procure a Unidade Básica de Saúde (UBS) da sua região para saber como acessar o acompanhamento.
          </p>
          <a href="https://www.gov.br/inca/pt-br/assuntos/causas-e-prevencao-do-cancer/tabagismo/como-parar-de-fumar" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-xl bg-fraco p-3 text-sm text-azul">
            Como parar de fumar (INCA)
            <ExternalLink size={15} aria-hidden="true" />
          </a>
          <a href="https://www.saude.mg.gov.br/vidasaudavel/tabagismo/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-xl bg-fraco p-3 text-sm text-azul">
            Tratamento em Minas Gerais
            <ExternalLink size={15} aria-hidden="true" />
          </a>
          <p className="text-xs leading-5 text-tenue">Em Minas Gerais, o Disque Saúde 136 também orienta sobre o acesso ao tratamento.</p>
        </section>

        <div className="flex flex-col gap-3 mt-1">
          <Link href="/settings/donate" className="glass-card p-4 flex items-center justify-between border-verde/15 hover:bg-verde/5 transition-colors">
            <div className="flex items-center gap-3">
              <Heart size={18} className="text-verde" />
              <span className="text-tinta font-medium text-sm">Apoie o projeto</span>
            </div>
            <ChevronRight size={16} className="text-suave" />
          </Link>
          <a href="https://github.com/Veritas-Creative/Respira..." target="_blank" rel="noopener noreferrer" className="text-center text-tenue text-xs underline underline-offset-4 pt-2 pb-4">
            Código-fonte no GitHub
          </a>
        </div>

        <div className="mt-4 mb-4">
          {!showClearConfirm ? (
            <button type="button" onClick={() => { setClearError(null); setShowClearConfirm(true) }} className="w-full py-3 text-rosa text-sm font-medium  transition-opacity">
              {nuvem ? 'Apagar dados da nuvem' : 'Apagar meus dados'}
            </button>
          ) : (
            <div className="glass-card p-4 border-rosa/30 bg-rosa/5 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-rosa font-semibold">
                <AlertTriangle size={18} />
                {nuvem ? 'Apagar dados da nuvem?' : 'Apagar meus dados?'}
              </div>
              <p className="text-suave text-xs leading-relaxed">
                {nuvem
                  ? 'Apaga tudo da nuvem e deste aparelho, e o seu código para de funcionar. Não dá para desfazer. Resumos já somados às estatísticas coletivas não podem ser separados.'
                  : 'Apaga seu histórico, dias sem fumar e gatilhos deste aparelho. Não dá para desfazer. Resumos já somados às estatísticas coletivas não podem ser separados.'}
              </p>
              {clearError && <p role="alert" className="text-sm text-rosa">{clearError}</p>}
              <div className="flex gap-2 mt-2">
                <button type="button" onClick={() => setShowClearConfirm(false)} className="flex-1 py-2.5 rounded-lg border border-tinta/20 text-tinta text-sm">
                  Cancelar
                </button>
                <button type="button" onClick={handleClearData} disabled={apagando} className="flex-1 py-2.5 rounded-lg bg-rosa text-fundo font-medium text-sm">
                  {apagando ? 'Apagando...' : 'Apagar'}
                </button>
              </div>
            </div>
          )}
          <Credit />
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
