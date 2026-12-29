'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, Bell, CheckCircle2, Clock, ShieldCheck } from 'lucide-react'
import { getStorageError, loadAppData, saveSettings } from '@/lib/storage'
import { showLocalNotification } from '@/lib/notifications'

type PermissionState = NotificationPermission | 'unsupported'

export default function NotificationSettings() {
  const [supported, setSupported] = useState(false)
  const [initialized, setInitialized] = useState(false)
  const [permission, setPermission] = useState<PermissionState>('default')
  const [enabled, setEnabled] = useState(false)
  const [patternEnabled, setPatternEnabled] = useState(false)
  const [reminderTime, setReminderTime] = useState('20:00')
  const [message, setMessage] = useState('')
  const [messageIsError, setMessageIsError] = useState(false)

  useEffect(() => {
    const apiAvailable = window.isSecureContext && 'Notification' in window
    setSupported(apiAvailable)
    setInitialized(true)
    setPermission('Notification' in window ? Notification.permission : 'unsupported')

    const settings = loadAppData().settings
    setEnabled(Boolean(settings.notificationsEnabled))
    setPatternEnabled(Boolean(settings.patternAlertsEnabled))
    setReminderTime(settings.reminderTime || '20:00')
  }, [])

  async function toggleReminders() {
    setMessage('')
    setMessageIsError(false)

    if (enabled) {
      if (!saveSettings({ notificationsEnabled: false })) {
        setMessage(getStorageError() || 'Não foi possível salvar essa preferência.')
        setMessageIsError(true)
        return
      }
      setEnabled(false)
      setMessage('Lembretes pausados. Você pode reativá-los quando quiser.')
      return
    }

    if (!supported) {
      setMessage('Este navegador precisa oferecer notificações em uma conexão segura (HTTPS ou localhost).')
      setMessageIsError(true)
      return
    }

    if (Notification.permission === 'denied') {
      setPermission('denied')
      setMessage('As notificações estão bloqueadas pelo navegador. Altere a permissão deste site nas configurações do navegador.')
      setMessageIsError(true)
      return
    }

    const nextPermission =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission()

    setPermission(nextPermission)
    if (nextPermission !== 'granted') {
      setMessage('Nenhuma notificação será enviada sem sua permissão.')
      setMessageIsError(true)
      return
    }

    if (!saveSettings({ notificationsEnabled: true, reminderTime })) {
      setMessage(getStorageError() || 'A permissão foi concedida, mas a preferência não pôde ser salva.')
      setMessageIsError(true)
      return
    }
    setEnabled(true)
    setMessage('Lembrete diário ativado neste navegador.')
    setMessageIsError(false)
  }

  async function togglePatternAlerts() {
    setMessage('')
    setMessageIsError(false)
    try {
      if (!patternEnabled) {
        if (!supported) throw new Error('Este navegador não permite notificações.')
        const next = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
        setPermission(next)
        if (next !== 'granted') throw new Error('Nenhum alerta será enviado sem sua permissão.')
      }
      if (!saveSettings({ patternAlertsEnabled: !patternEnabled })) {
        throw new Error(getStorageError() || 'Não foi possível salvar essa preferência.')
      }
      setPatternEnabled(!patternEnabled)
      setMessage(patternEnabled ? 'Alertas de padrões pausados.' : 'Alertas de padrões ativados neste navegador.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível alterar os alertas.')
      setMessageIsError(true)
    }
  }

  function changeReminderTime(value: string) {
    const previous = reminderTime
    setReminderTime(value)
    if (!saveSettings({ reminderTime: value })) {
      setReminderTime(previous)
      setMessage(getStorageError() || 'Não foi possível salvar o horário do lembrete.')
      setMessageIsError(true)
      return
    }
    setMessage('Horário salvo neste navegador.')
    setMessageIsError(false)
  }

  async function testNotification() {
    setMessage('')
    setMessageIsError(false)
    const shown = await showLocalNotification(
      'Respira: teste de notificação',
      'Está tudo funcionando. Uma vontade de cada vez.',
      '/home',
    )
    setMessage(
      shown
        ? 'Notificação de teste enviada.'
        : 'Não foi possível exibir a notificação. Confira a permissão do navegador.',
    )
    setMessageIsError(!shown)
  }

  return (
    <section className="glass-card flex flex-col gap-4 p-4" aria-labelledby="notification-settings-title">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-azul/10 text-azul">
          <Bell size={19} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="notification-settings-title" className="font-semibold text-tinta">
            Lembrete diário
          </h2>
          <p className="mt-1 text-sm leading-6 text-suave">
            Um lembrete discreto para fazer uma pausa e lembrar do seu motivo. Você escolhe se quer receber.
          </p>
        </div>
      </div>

      {!initialized ? (
        <p className="text-xs text-tenue">Verificando suporte do navegador…</p>
      ) : !supported ? (
        <div className="flex items-start gap-2 rounded-xl bg-fraco p-3 text-sm text-suave">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-ambar" />
          <p>Este navegador não oferece notificações aqui. Use HTTPS e, no iPhone, pode ser necessário adicionar o Respira à Tela de Início.</p>
        </div>
      ) : null}

      {permission === 'denied' && (
        <div className="flex items-start gap-2 rounded-xl bg-fraco p-3 text-sm text-suave">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-ambar" />
          <p>O navegador bloqueou as notificações. Para reativar, altere a permissão deste site nas configurações do navegador.</p>
        </div>
      )}

      {enabled && (
        <label className="flex items-center gap-3 rounded-xl border border-tinta/15 bg-fundo/60 p-3">
          <Clock size={18} className="shrink-0 text-verde" aria-hidden="true" />
          <span className="flex-1 text-sm text-tinta">Horário do lembrete</span>
          <input
            type="time"
            value={reminderTime}
            onChange={event => changeReminderTime(event.target.value)}
            className="rounded-lg border border-tinta/15 bg-cartao px-3 py-2 text-sm text-tinta"
            aria-label="Horário do lembrete diário"
          />
        </label>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={toggleReminders}
          disabled={!initialized || (!supported && !enabled)}
          className="flex-1 rounded-xl bg-acao px-4 py-3 text-sm font-semibold text-fundo transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
        >
          {enabled ? 'Pausar lembretes' : 'Ativar lembretes'}
        </button>
        {enabled && permission === 'granted' && (
          <button
            type="button"
            onClick={testNotification}
            className="rounded-xl border border-tinta/25 px-4 py-3 text-sm font-medium text-tinta transition-colors hover:bg-tinta/5"
          >
            Testar
          </button>
        )}
      </div>

      <div className="border-t border-tinta/15 pt-4">
        <h3 className="font-semibold text-tinta">Alertas de padrões</h3>
        <p className="text-suave text-sm mt-1">Receba um aviso discreto antes de um horário que aparece repetidamente no seu diário. No máximo um por dia, sem detalhes pessoais na notificação.</p>
        <button type="button" onClick={togglePatternAlerts} disabled={!initialized || (!supported && !patternEnabled)}
          className="mt-3 w-full rounded-xl border border-tinta/25 px-4 py-3 text-sm font-medium disabled:opacity-40">
          {patternEnabled ? 'Pausar alertas de padrões' : 'Ativar alertas de padrões'}
        </button>
      </div>
      <div className="flex items-start gap-2 text-xs leading-5 text-tenue">
        <ShieldCheck size={15} className="mt-0.5 shrink-0 text-verde" aria-hidden="true" />
        <p>
          A preferência fica salva neste navegador. Sem servidor de notificações, o lembrete só pode ser verificado enquanto o Respira estiver aberto em segundo plano; o navegador não garante entrega com o app totalmente fechado.
        </p>
      </div>

      {message && (
        <p role={messageIsError ? 'alert' : 'status'} aria-live="polite" className={'flex items-center gap-2 text-sm ' + (messageIsError ? 'text-rosa' : 'text-verde')}>
          {messageIsError ? <AlertCircle size={16} aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
          {message}
        </p>
      )}
    </section>
  )
}
