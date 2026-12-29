import Link from 'next/link'

export default function SOSButton() {
  return (
    <Link
      href="/sos"
      id="sos-button-main"
      className="flex min-h-[clamp(4.25rem,11.5dvh,6.5rem)] w-full flex-col items-center justify-center rounded-full bg-coral px-6 text-coral-texto transition-transform duration-150 active:scale-[0.98]"
    >
      <span className="text-[1.75rem] leading-tight font-bold tracking-tight">Bateu vontade?</span>
      <span className="text-base font-bold">Toca aqui</span>
    </Link>
  )
}
