import { useId } from 'react'

export const FOLHA = 'M53 72C52 48 51 28 57 10C76 14 92 36 92 58C92 74 72 80 53 72Z'
const VEIOS = 'M55 34C62 44 72 50 79 60M45 34C38 44 28 50 21 60M54 52C59 58 64 61 70 65M46 52C41 58 36 61 30 65'
const ESPELHO = 'translate(100 0) scale(-1 1)'

/** Duas folhas como pulmões. `nivel` (0 a 1) é o quanto elas estão cheias. */
export default function Pulmoes({ nivel = 1, className = '', titulo }: { nivel?: number; className?: string; titulo?: string }) {
  const corte = useId()
  const cheio = Math.max(0, Math.min(1, nivel))
  const topo = 77 - cheio * 67
  return (
    <svg viewBox="6 8 88 71" className={className} {...(titulo ? { role: 'img', 'aria-label': titulo } : { 'aria-hidden': true })}>
      <clipPath id={corte}><rect x="0" y={topo} width="100" height={100 - topo} /></clipPath>
      <g fill="var(--color-vazio)">
        <path d={FOLHA} />
        <path d={FOLHA} transform={ESPELHO} />
      </g>
      <g fill="var(--color-folha)" clipPath={`url(#${corte})`}>
        <path d={FOLHA} />
        <path d={FOLHA} transform={ESPELHO} />
      </g>
      <path d={VEIOS} fill="none" stroke="var(--color-fundo)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
