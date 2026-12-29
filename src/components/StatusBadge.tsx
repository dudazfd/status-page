import { ROTULO_ETAPA, ROTULO_STATUS } from '../lib/status'
import type { EtapaIncidente, StatusServico } from '../types'

// Cores de status sempre acompanhadas de ícone + texto (nunca só a cor).
const ESTILO_STATUS: Record<StatusServico, { classe: string; icone: string }> = {
  operacional: { classe: 'text-ok border-ok/40 bg-ok/10', icone: '✓' },
  degradado: { classe: 'text-aviso border-aviso/40 bg-aviso/10', icone: '!' },
  fora: { classe: 'text-critico border-critico/50 bg-critico/10', icone: '✕' },
}

export function IconeStatus({ status, tamanho = 'h-5 w-5 text-[0.7rem]' }: { status: StatusServico; tamanho?: string }) {
  const cor = { operacional: 'bg-ok text-fundo', degradado: 'bg-aviso text-fundo', fora: 'bg-critico text-white' }[status]
  return (
    <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center rounded-full font-bold ${tamanho} ${cor}`}>
      {ESTILO_STATUS[status].icone}
    </span>
  )
}

export function StatusBadge({ status }: { status: StatusServico }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ESTILO_STATUS[status].classe}`}>
      <IconeStatus status={status} tamanho="h-3.5 w-3.5 text-[0.55rem]" />
      {ROTULO_STATUS[status]}
    </span>
  )
}

const ESTILO_ETAPA: Record<EtapaIncidente, string> = {
  investigando: 'text-critico border-critico/40',
  identificado: 'text-aviso border-aviso/40',
  resolvido: 'text-ok border-ok/40',
}

export function EtapaBadge({ etapa }: { etapa: EtapaIncidente }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${ESTILO_ETAPA[etapa]}`}>
      {ROTULO_ETAPA[etapa]}
    </span>
  )
}
