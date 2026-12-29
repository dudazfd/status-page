import { useState } from 'react'
import type { TipoQueda } from '../hooks/useSimulacao'
import { ROTULO_ETAPA } from '../lib/status'
import { estaResolvido, etapaAtual } from '../lib/uptime'
import type { Incidente, Servico } from '../types'

interface Props {
  servicos: Servico[]
  incidentes: Incidente[]
  autoAvanco: boolean
  aoMudarAutoAvanco: (valor: boolean) => void
  aoSimular: (servico: Servico, queda: TipoQueda) => void
  aoAvancar: (id: string) => void
  aoResolver: (id: string) => void
  aoLimpar: () => void
}

export function PainelSimulacao({ servicos, incidentes, autoAvanco, aoMudarAutoAvanco, aoSimular, aoAvancar, aoResolver, aoLimpar }: Props) {
  const [servicoId, setServicoId] = useState(servicos[0]?.id ?? '')
  const [queda, setQueda] = useState<TipoQueda>('fora')
  const abertos = incidentes.filter((i) => !estaResolvido(i))
  const servico = servicos.find((s) => s.id === servicoId)

  return (
    <section aria-labelledby="titulo-simulacao" className="rounded-2xl border border-roxo/40 bg-gradient-to-b from-roxo/[0.10] to-superficie p-5">
      <div className="mb-1 flex items-center gap-2">
        <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-lg bg-roxo text-sm text-white">⚡</span>
        <h2 id="titulo-simulacao" className="text-lg font-semibold">Simular queda</h2>
      </div>
      <p className="mb-4 text-sm text-texto-2">Teste ao vivo como a página reage a um incidente. Só muda nesta aba.</p>

      <label className="mb-3 block text-sm">
        <span className="mb-1 block text-texto-2">Serviço</span>
        <select value={servicoId} onChange={(e) => setServicoId(e.target.value)}
          className="w-full rounded-lg border border-borda bg-fundo px-3 py-2 focus:border-roxo focus:outline-none focus:ring-2 focus:ring-roxo/30">
          {servicos.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
        </select>
      </label>

      <fieldset className="mb-4">
        <legend className="mb-1 text-sm text-texto-2">Tipo de problema</legend>
        <div className="grid grid-cols-2 gap-2">
          {([['degradado', 'Degradado'], ['fora', 'Fora do ar']] as const).map(([valor, rotulo]) => (
            <label key={valor}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm font-medium transition ${queda === valor ? 'border-roxo bg-roxo/15 text-texto' : 'border-borda text-texto-2 hover:border-texto-2'}`}>
              <input type="radio" name="tipo-queda" value={valor} checked={queda === valor} onChange={() => setQueda(valor)} className="sr-only" />
              {rotulo}
            </label>
          ))}
        </div>
      </fieldset>

      <button type="button" disabled={!servico} onClick={() => servico && aoSimular(servico, queda)}
        className="w-full rounded-lg bg-roxo px-4 py-2.5 font-semibold text-white transition hover:bg-roxo-escuro focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-roxo-claro disabled:opacity-50">
        Simular queda
      </button>

      <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 text-sm">
        <span>
          Avançar etapas sozinho
          <span className="block text-xs text-texto-2">Investigando → Identificado → Resolvido, a cada 8 s</span>
        </span>
        <input type="checkbox" role="switch" checked={autoAvanco} onChange={(e) => aoMudarAutoAvanco(e.target.checked)}
          className="peer sr-only" />
        <span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-borda transition peer-checked:bg-roxo peer-focus-visible:ring-2 peer-focus-visible:ring-roxo-claro after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
      </label>

      {abertos.length > 0 && (
        <div className="mt-5 space-y-2 border-t border-borda pt-4">
          <h3 className="text-sm font-semibold">Em andamento</h3>
          {abertos.map((i) => (
            <div key={i.id} className="rounded-lg border border-borda bg-fundo/60 p-3 text-sm">
              <p className="font-medium">{i.nomeServico}</p>
              <p className="mb-2 text-xs text-texto-2">Etapa: {ROTULO_ETAPA[etapaAtual(i)]}</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => aoAvancar(i.id)}
                  className="flex-1 rounded-md border border-borda px-2 py-1.5 text-xs font-semibold hover:border-texto-2">Avançar etapa</button>
                <button type="button" onClick={() => aoResolver(i.id)}
                  className="flex-1 rounded-md border border-ok/50 px-2 py-1.5 text-xs font-semibold text-ok hover:bg-ok/10">Resolver</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {incidentes.length > 0 && (
        <button type="button" onClick={aoLimpar} className="mt-4 w-full text-center text-xs text-texto-2 underline-offset-2 hover:text-texto hover:underline">
          Limpar simulações
        </button>
      )}
      <p className="mt-3 text-xs text-texto-2">Tempo acelerado: cada segundo de simulação conta como 1 minuto na barra de hoje.</p>
    </section>
  )
}
