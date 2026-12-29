import { dataLonga, duracao, hora, tempoRelativo } from '../lib/formato'
import { ROTULO_IMPACTO } from '../lib/status'
import { estaResolvido, etapaAtual } from '../lib/uptime'
import type { Incidente, Servico } from '../types'
import { EtapaBadge } from './StatusBadge'

const COR_IMPACTO = { menor: 'text-aviso', maior: 'text-[#f18a59]', critico: 'text-critico' } as const

function minutosDuracao(i: Incidente, agora: Date): number {
  const fim = estaResolvido(i) ? i.atualizacoes[i.atualizacoes.length - 1].em : agora
  return Math.max(0, Math.round((fim.getTime() - i.inicio.getTime()) / 60_000))
}

function CartaoIncidente({ incidente, servicos, agora }: { incidente: Incidente; servicos: Servico[]; agora: Date }) {
  const resolvido = estaResolvido(incidente)
  const nomes = incidente.servicos.map((id) => servicos.find((s) => s.id === id)?.nome ?? id)
  const linhaDoTempo = [...incidente.atualizacoes].reverse() // mais recente primeiro
  return (
    <article aria-label={incidente.titulo}
      className={`rounded-2xl border bg-superficie p-4 sm:p-5 ${resolvido ? 'border-borda' : 'border-critico/50 shadow-[0_0_0_1px_rgba(220,60,61,0.15)]'}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold">{incidente.titulo}</h3>
          <p className="mt-0.5 text-sm text-texto-2">
            <span className={`font-medium ${COR_IMPACTO[incidente.impacto]}`}>{ROTULO_IMPACTO[incidente.impacto]}</span>
            {' · '}{nomes.join(', ')}
            {' · '}{dataLonga(incidente.inicio)}
          </p>
        </div>
        <EtapaBadge etapa={etapaAtual(incidente)} />
      </div>

      <ol className="mt-4 space-y-4 border-l border-borda pl-5">
        {linhaDoTempo.map((a, i) => (
          <li key={`${a.etapa}-${a.em.getTime()}`} className="relative">
            <span aria-hidden="true" className={`absolute -left-[1.6rem] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-superficie ${i === 0 ? 'bg-roxo' : 'bg-borda'}`} />
            <div className="flex flex-wrap items-center gap-2">
              <EtapaBadge etapa={a.etapa} />
              <time className="text-xs text-texto-2" dateTime={a.em.toISOString()} title={a.em.toLocaleString('pt-BR')}>
                {hora(a.em)} · {tempoRelativo(a.em, agora)}
              </time>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-texto/90">{a.mensagem}</p>
          </li>
        ))}
      </ol>

      <p className="mt-4 border-t border-borda pt-3 text-xs text-texto-2">
        {resolvido ? 'Duração' : 'Em andamento há'}: <span className="text-texto">{duracao(minutosDuracao(incidente, agora)) === 'nenhum' ? 'menos de 1 min' : duracao(minutosDuracao(incidente, agora))}</span>
        {incidente.simulado && ' · simulado por um visitante'}
      </p>
    </article>
  )
}

export function IncidentesRecentes({ incidentes, servicos, agora }: { incidentes: Incidente[]; servicos: Servico[]; agora: Date }) {
  const ordenados = [...incidentes].sort((a, b) => {
    const abertoA = estaResolvido(a) ? 1 : 0
    const abertoB = estaResolvido(b) ? 1 : 0
    return abertoA - abertoB || b.inicio.getTime() - a.inicio.getTime()
  })
  return (
    <section aria-labelledby="titulo-incidentes">
      <h2 id="titulo-incidentes" className="mb-3 text-lg font-semibold">Incidentes recentes</h2>
      {ordenados.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-borda p-6 text-center text-texto-2">Nenhum incidente nos últimos 30 dias.</p>
      ) : (
        <div className="space-y-3">
          {ordenados.map((i) => <CartaoIncidente key={i.id} incidente={i} servicos={servicos} agora={agora} />)}
        </div>
      )}
    </section>
  )
}
