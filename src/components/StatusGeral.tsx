import { resumoGeral } from '../lib/status'
import type { StatusServico } from '../types'
import { IconeStatus } from './StatusBadge'

const FUNDO: Record<StatusServico, string> = {
  operacional: 'border-ok/30 bg-ok/[0.07]',
  degradado: 'border-aviso/40 bg-aviso/[0.08]',
  fora: 'border-critico/50 bg-critico/[0.10]',
}

export function StatusGeral({ statuses }: { statuses: StatusServico[] }) {
  const resumo = resumoGeral(statuses)
  return (
    <section aria-label="Status geral" className={`flex items-center gap-4 rounded-2xl border p-5 sm:p-6 ${FUNDO[resumo.status]}`}>
      <IconeStatus status={resumo.status} tamanho="h-10 w-10 text-lg" />
      <div aria-live="polite">
        <h2 className="text-xl font-bold sm:text-2xl">{resumo.titulo}</h2>
        <p className="text-sm text-texto-2">{resumo.detalhe}</p>
      </div>
    </section>
  )
}
