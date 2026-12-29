const INSTAGRAM_URL = 'https://www.instagram.com/jamesoliveiramg/'
const APPS_URL = 'https://jamesoliveira.vercel.app/apps'
const LINK = 'inline-flex min-h-11 items-center gap-1.5 px-2 transition-colors hover:text-tinta'

export default function Credit({ className = '' }: { className?: string }) {
  return (
    <p className={`mx-auto flex items-center justify-center gap-2 text-sm text-suave ${className}`}>
      <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Criado por @jamesoliveiramg no Instagram" className={LINK}>
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
        </svg>
        by @jamesoliveiramg
      </a>
      <a href={APPS_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
        Mais apps
        <svg className="james" viewBox="0 0 262 100" width="47" height="18" role="img" aria-label="james"><circle cx="24" cy="12" r="11" fill="#f0562b"/><path d="M24 32v42a16 16 0 0 1-20 15M66 36a18 18 0 1 0 0 36 18 18 0 1 0 0-36M84 32v44M104 76V32M104 52a13 13 0 0 1 26 0v24M130 52a13 13 0 0 1 26 0v24M173 55h36a18 18 0 1 0-5 12M252 41q-7-6-15-5c-14 2-13 14 1 17s14 16-1 17q-9 1-16-6" fill="none" stroke="currentColor" strokeWidth="15"/></svg>
      </a>
    </p>
  )
}
