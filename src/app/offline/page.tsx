import Link from "next/link";
import { CloudOff, RefreshCw } from "lucide-react";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-fundo px-6 py-12 text-tinta">
      <section className="w-full max-w-sm text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-azul/25 bg-cartao text-azul">
          <CloudOff size={32} aria-hidden="true" />
        </div>
        <p className="mt-6 text-xs font-semibold text-azul">RESPIRA · MODO OFFLINE</p>
        <h1 className="mt-3 text-2xl font-bold">Sem conexão por enquanto.</h1>
        <p className="mt-3 text-sm leading-6 text-suave">
          Seus registros ficam neste dispositivo. Quando a conexão voltar, você poderá continuar navegando normalmente. Respire com calma; uma vontade de cada vez.
        </p>
        <div className="mt-7 flex flex-col gap-3">
          <Link
            href="/home"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-acao px-5 py-3 font-semibold text-sobre"
          >
            <RefreshCw size={16} aria-hidden="true" />
            Tentar novamente
          </Link>
          <p className="text-xs text-tenue">O exercício de respiração também pode ajudar enquanto você espera.</p>
        </div>
      </section>
    </main>
  );
}
