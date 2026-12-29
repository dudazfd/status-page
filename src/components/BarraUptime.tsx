import { useState } from 'react'
import { dataCurta, duracao, percentualUptime } from '../lib/formato'
import { ROTULO_STATUS } from '../lib/status'
import type { DiaUptime } from '../types'

const COR_DIA: Record<DiaUptime['status'], string> = {
  operacional: 'bg-ok',
  degradado: 'bg-aviso',
  fora: 'bg-critico',
  'sem-dados': 'bg-borda',
}

/** Uma barra por dia (estilo Better Stack / statuspage.io) com tooltip ao passar o mouse ou tocar. */
export function BarraUptime({ dias, nomeServico }: { dias: DiaUptime[]; nomeServico: string }) {
  const [ativo, setAtivo] = useState<number | null>(null)
  const contagem = {
    operacional: dias.filter((d) => d.status === 'operacional').length,
    degradado: dias.filter((d) => d.status === 'degradado').length,
    fora: dias.filter((d) => d.status === 'fora').length,
  }
  const dia = ativo !== null ? dias[ativo] : null
  // Mantém o tooltip dentro do cartão nas pontas da barra.
  const posicao = ativo === null ? '' : ativo < 4 ? 'left-0' : ativo > dias.length - 5 ? 'right-0' : '-translate-x-1/2'
  const esquerda = ativo === null || ativo < 4 || ativo > dias.length - 5 ? undefined : `${((ativo + 0.5) / dias.length) * 100}%`

  return (
    <div className="relative">
      <p className="sr-only">
        {nomeServico}, últimos {dias.length} dias: {contagem.operacional} dias operacionais, {contagem.degradado} com
        degradação e {contagem.fora} com queda.
      </p>
      <div className="flex h-9 items-stretch gap-[3px]" onMouseLeave={() => setAtivo(null)} aria-hidden="true">
        {dias.map((d, i) => (
          <div
            key={d.data}
            data-testid="dia-uptime"
            data-status={d.status}
            className={`flex-1 cursor-pointer rounded-[3px] transition-opacity ${COR_DIA[d.status]} ${ativo !== null && ativo !== i ? 'opacity-50' : ''}`}
            onMouseEnter={() => setAtivo(i)}
            onClick={() => setAtivo(ativo === i ? null : i)}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-texto-2" aria-hidden="true">
        <span>{dias.length} dias atrás</span>
        <span>Hoje</span>
      </div>

      {dia && (
        <div role="tooltip" style={{ left: esquerda }}
          className={`pointer-events-none absolute bottom-full z-20 mb-2 w-64 rounded-xl border border-borda bg-superficie-2 p-3 text-sm shadow-2xl shadow-black/50 ${posicao}`}>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <strong>{dataCurta(dia.data)}{ativo === dias.length - 1 ? ' (hoje)' : ''}</strong>
            <span className="tabular-nums text-texto-2">{percentualUptime(dia.uptime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-sm ${COR_DIA[dia.status]}`} />
            {dia.status === 'operacional' ? 'Sem ocorrências' : ROTULO_STATUS[dia.status as 'degradado' | 'fora']}
          </div>
          {dia.minutosFora > 0 && <p className="mt-1 text-texto-2">Fora do ar: <span className="text-texto">{duracao(dia.minutosFora)}</span></p>}
          {dia.minutosDegradado > 0 && <p className="mt-1 text-texto-2">Degradado: <span className="text-texto">{duracao(dia.minutosDegradado)}</span></p>}
          {dia.incidentes.length > 0 && (
            <ul className="mt-2 border-t border-borda pt-2 text-xs text-texto-2">
              {dia.incidentes.map((t) => <li key={t}>• {t}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
