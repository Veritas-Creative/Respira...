// Consulta leve, sem dado pessoal, para o banco grátis do Supabase não pausar por falta de uso.
import { readFileSync } from 'node:fs'
const codigo = readFileSync(new URL('../src/lib/contagem.ts', import.meta.url), 'utf8')
const [, base] = codigo.match(/'(https:[^']+\/rpc\/)respira_sinal'/)
const [, chave] = codigo.match(/'(sb_publishable_[^']+)'/)
const pede = caminho => fetch(caminho, { method: 'POST', headers: { apikey: chave, 'Content-Type': 'application/json' }, body: '{}' })
const saude = await pede(`${base}respira_saude`)
if (!saude.ok || (await saude.json()) !== true) throw new Error(`Banco não respondeu: ${saude.status}`)
const fechado = await fetch(base.replace('rpc/', 'aparelhos'), { headers: { apikey: chave } })
if (fechado.ok) throw new Error('A tabela de aparelhos está aberta para a internet')
console.log('Banco acordado e tabelas fechadas.')
