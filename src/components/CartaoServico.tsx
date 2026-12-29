import { percentualUptime } from '../lib/formato'
import type { DiaUptime, ResultadoCheck, Servico, StatusServico } from '../types'
import { BarraUptime } from './BarraUptime'
import { StatusBadge } from './StatusBadge'

export const SLA_PERCENTUAL = 99.9

interface Props {
  servico: Servico
  status: StatusServico
  dias: DiaUptime[]
  uptime: number
  latenciaMs: number | null
  check?: ResultadoCheck
}

export function CartaoServico({ servico, status, dias, uptime, latenciaMs, check }: Props) {
  const dentroDoSla = uptime >= SLA_PERCENTUAL
  return (
    <article className="rounded-2xl border border-borda bg-superficie p-4 sm:p-5" aria-label={servico.nome}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-2 font-semibold">
            {servico.nome}
            {servico.healthCheck && (
              <span className="rounded-md bg-roxo/15 px-1.5 py-0.5 text-[0.7rem] font-semibold text-roxo-claro"
                title="Este serviço é checado de verdade com fetch">check real</span>
            )}
          </h3>
          <p className="mt-0.5 text-sm text-texto-2">{servico.descricao}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <BarraUptime dias={dias} nomeServico={servico.nome} />

      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-borda pt-3 text-sm">
        <div>
          <dt className="text-xs text-texto-2">Uptime (30 dias)</dt>
          <dd className="font-semibold tabular-nums">{percentualUptime(uptime)}</dd>
        </div>
        <div>
          <dt className="text-xs text-texto-2">Latência</dt>
          <dd className="font-semibold tabular-nums" title={check?.detalhe}>
            {latenciaMs === null ? '—' : `${latenciaMs} ms`}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-texto-2">SLA {SLA_PERCENTUAL.toLocaleString('pt-BR')}%</dt>
          <dd className={`font-semibold ${dentroDoSla ? 'text-texto' : 'text-critico'}`}>{dentroDoSla ? 'Cumprido' : 'Violado'}</dd>
        </div>
      </dl>
    </article>
  )
}
