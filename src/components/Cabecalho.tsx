import { tempoRelativo } from '../lib/formato'

interface Props {
  agora: Date
  ultimaVerificacao: Date | null
  verificando: boolean
  monitoramentoReal: boolean
  aoMudarMonitoramento: (valor: boolean) => void
  aoVerificar: () => void
}

function Logo() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#8B5CF6" />
      <path d="M7 17h4l2.5-6 4 11 2.5-5h5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Cabecalho({ agora, ultimaVerificacao, verificando, monitoramentoReal, aoMudarMonitoramento, aoVerificar }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Logo />
        <div>
          <p className="text-lg font-bold leading-tight">Sentinela</p>
          <p className="text-sm text-texto-2">Status dos serviços</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-texto-2">
          <input type="checkbox" role="switch" checked={monitoramentoReal} onChange={(e) => aoMudarMonitoramento(e.target.checked)} className="peer sr-only" />
          <span aria-hidden="true" className="relative h-5 w-9 rounded-full bg-borda transition peer-checked:bg-roxo peer-focus-visible:ring-2 peer-focus-visible:ring-roxo-claro after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-4" />
          Health check real
        </label>
        <span className="text-texto-2" aria-live="polite">
          {verificando ? 'Verificando...' : ultimaVerificacao ? `Verificado ${tempoRelativo(ultimaVerificacao, agora)}` : 'Aguardando verificação'}
        </span>
        <button type="button" onClick={aoVerificar} disabled={verificando || !monitoramentoReal}
          className="rounded-lg border border-borda px-3 py-1.5 font-medium transition hover:border-texto-2 disabled:opacity-40">
          Verificar agora
        </button>
      </div>
    </header>
  )
}
