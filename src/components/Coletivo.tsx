'use client'

import { useEffect, useRef, useState } from 'react'
import { HeartHandshake, ShieldCheck } from 'lucide-react'
import { loadAppData } from '@/lib/storage'
import { categorias, enviarColetivo, grupos, jaContribuiu, mesColetivo, resumoColetivo, type Resultado } from '@/lib/coletivo'

const mensagens: Partial<Record<Resultado, string>> = {
  ok: 'Obrigado por ajudar a melhorar o Respira. Seu resumo foi recebido.',
  ja_recebido: 'Sua contribuição deste mês já foi recebida.',
  sem_consentimento: 'Confirme se deseja enviar este resumo.',
  sem_dados: 'Não há categorias selecionadas para enviar.',
  sem_armazenamento: 'Não foi possível guardar o recibo neste navegador. Nenhum envio foi iniciado.',
  sem_conexao: 'Não foi possível confirmar o envio. Revise o resumo e tente novamente; o mesmo recibo evita duplicação.',
  periodo_invalido: 'O mês mudou. Abra o resumo novamente para revisar o novo período.',
  limite: 'O limite de contribuições do mês foi atingido.',
  dados_invalidos: 'Não foi possível validar o resumo. Atualize a página e tente novamente.',
}

export default function Coletivo() {
  const [mes, setMes] = useState('')
  const [disponiveis, setDisponiveis] = useState<string[]>([])
  const [selecionadas, setSelecionadas] = useState<string[]>([])
  const [aberto, setAberto] = useState(false)
  const [consentiu, setConsentiu] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const guard = useRef(false)
  useEffect(() => { setEnviado(jaContribuiu()) }, [])

  function revisar() {
    const atual = mesColetivo()
    const lista = resumoColetivo(loadAppData())
    setMes(atual)
    setDisponiveis(lista)
    setSelecionadas(lista)
    setConsentiu(false)
    setResultado(null)
    setEnviado(jaContribuiu(atual))
    setAberto(true)
  }
  async function enviar() {
    if (!consentiu || !selecionadas.length || guard.current) return
    guard.current = true
    setOcupado(true)
    try {
      const r = await enviarColetivo({ mes, categorias: selecionadas, consentiu })
      setResultado(r)
      if (r === 'ok' || r === 'ja_recebido') {
        setEnviado(true)
        setAberto(false)
        setConsentiu(false)
      }
    } finally { guard.current = false; setOcupado(false) }
  }

  return <section className="glass-card p-4 flex flex-col gap-3" aria-labelledby="coletivo-title">
    <div className="flex gap-2 items-center"><HeartHandshake size={21} className="text-verde" aria-hidden="true"/><h2 id="coletivo-title" className="font-semibold">Ajude a melhorar o Respira</h2></div>
    <p className="text-sm text-suave leading-relaxed">Se quiser, compartilhe um resumo das categorias registradas neste mês. Assim podemos entender quais situações e técnicas merecem mais atenção. Participar é opcional, mesmo sem salvar na nuvem.</p>
    <div className="rounded-xl bg-fundo p-3 flex gap-2 items-start"><ShieldCheck size={18} className="shrink-0 text-azul" aria-hidden="true"/><p className="text-xs text-suave">O resumo não contém nomes, textos do diário, medicamentos específicos, horários exatos, código de acesso ou identificador de conta. Os envios são combinados em contagens. Nenhum resumo é enviado automaticamente.</p></div>
    {enviado ? <p className="text-sm font-medium text-verde">Você já contribuiu neste mês.</p> : <button type="button" className="w-full min-h-11 rounded-xl border border-tinta/20 bg-cartao text-azul font-semibold text-sm" onClick={revisar}>Revisar resumo deste mês</button>}
    {aberto && !enviado && <div className="flex flex-col gap-3 border-t border-tinta/15 pt-3">
      <p className="text-sm font-semibold">O que você quer compartilhar?</p>
      <p className="text-xs text-suave">Desmarque qualquer categoria que prefira manter privada. Uma categoria conta uma vez por contribuição. Não enviamos a frequência dos seus registros.</p>
      {!disponiveis.length ? <p className="text-sm text-suave">Ainda não há categorias registradas neste mês. Continue usando o app normalmente.</p> : <>
        {Object.entries(grupos).map(([id, label]) => {
          const lista = categorias.filter(c => c.grupo === id && disponiveis.includes(c.key))
          return lista.length > 0 && <fieldset key={id} disabled={ocupado} className="border border-tinta/15 rounded-xl p-3">
            <legend className="text-xs font-semibold text-suave px-1">{label}</legend>
            <div className="flex flex-col gap-2">{lista.map(c => <label className="flex items-start gap-2 text-sm" key={c.key}><input className="h-4 w-4 shrink-0 accent-azul mt-0.5" type="checkbox" checked={selecionadas.includes(c.key)} onChange={e => { setSelecionadas(s => e.target.checked ? [...s, c.key] : s.filter(k => k !== c.key)); setConsentiu(false) }}/><span>{c.label}</span></label>)}</div>
          </fieldset>
        })}
        <p className="text-xs text-suave leading-relaxed">A equipe verá resultados por categoria somente com um número mínimo de contribuições e após o fechamento do mês. O servidor recebe um recibo aleatório para evitar envios repetidos. O provedor pode manter registros técnicos da conexão. Depois de somado às contagens, não será possível separar seu resumo para apagá-lo.</p>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consentiu} onChange={e => setConsentiu(e.target.checked)} disabled={ocupado} className="h-4 w-4 shrink-0 accent-azul mt-1"/><span>Autorizo o envio das categorias de saúde selecionadas, exclusivamente para melhorar o Respira. Entendo que posso continuar usando o app sem participar.</span></label>
        <button type="button" disabled={!consentiu || ocupado || !selecionadas.length} className="w-full py-3 rounded-xl bg-acao text-sobre font-semibold text-sm disabled:opacity-50" onClick={enviar}>{ocupado ? 'Enviando...' : 'Enviar resumo'}</button>
      </>}
      <button type="button" disabled={ocupado} onClick={() => { setAberto(false); setConsentiu(false); setSelecionadas([]); setResultado(null) }} className="w-full min-h-10 text-sm text-suave">Não participar agora</button>
    </div>}
    {resultado && <p role="status" className="text-sm text-suave">{mensagens[resultado]}</p>}
  </section>
}
