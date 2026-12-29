export interface AppNuvem {
  prefixo: string
  nomeApp: string
  oQue: string
  cor: string
  url: string
  chavePublica: string
  avisos?: string[]
  avisoJuntar?: string
  temDados?: () => boolean
  ler: () => Record<string, unknown>
  aplicar: (mudancas: { trazidos: Record<string, unknown>; removidos: string[] }) => void
  limparLocal: () => void
  aoMudarEstado?: (estado: '' | 'Ligado' | 'Erro') => void
}
export interface ControleNuvem {
  abrir: () => void
  entrar: () => void
  mudou: () => void
  ligada: () => boolean
  apagarNuvem: () => Promise<void>
  encerrar: () => void
}
export function iniciarCodigo(app: AppNuvem): ControleNuvem
