import { useEffect, useState } from 'react'
import { Cabecalho } from './components/Cabecalho'
import { CartaoServico } from './components/CartaoServico'
import { IncidentesRecentes } from './components/IncidentesRecentes'
import { PainelSimulacao } from './components/PainelSimulacao'
import { StatusGeral } from './components/StatusGeral'
import incidentesJson from './data/incidentes.json'
import servicosJson from './data/servicos.json'
import { useAgora } from './hooks/useAgora'
import { useHealthCheck } from './hooks/useHealthCheck'
import { useSimulacao } from './hooks/useSimulacao'
import { duracao, percentualUptime } from './lib/formato'
import { statusEfetivo } from './lib/status'
import { diasDeUptime, estaResolvido, incidentesDoJson, uptimeDoPeriodo } from './lib/uptime'
import type { IncidenteJson, Servico } from './types'

const SERVICOS = servicosJson as Servico[]

/** Latência simulada: varia um pouco a cada leitura, como num monitoramento real. */
function latenciaSimulada(base: number, semente: number): number {
  const variacao = Math.sin(semente * 12.9898 + base) * 0.18
  return Math.max(1, Math.round(base * (1 + variacao)))
}

export default function App() {
  const agora = useAgora(1000)
  const [monitoramentoReal, setMonitoramentoReal] = useState(true)
  const [autoAvanco, setAutoAvanco] = useState(true)
  const simulacao = useSimulacao()
  const { resultados, verificando, checarAgora } = useHealthCheck(SERVICOS, { ativo: monitoramentoReal, intervaloMs: 30_000 })

  // Incidentes do JSON (datas relativas a hoje) + os simulados pelo visitante.
  const [doJson] = useState(() => incidentesDoJson(incidentesJson as IncidenteJson[], new Date()))
  const incidentes = [...simulacao.incidentes, ...doJson]

  // Avança as etapas dos incidentes simulados sozinho, a cada 8 segundos.
  const { incidentes: simulados, avancar } = simulacao
  useEffect(() => {
    if (!autoAvanco) return
    const abertos = simulados.filter((i) => !estaResolvido(i))
    if (!abertos.length) return
    const id = setTimeout(() => abertos.forEach((i) => {
      if (Date.now() - i.atualizacoes[i.atualizacoes.length - 1].em.getTime() >= 7_500) avancar(i.id)
    }), 1000)
    return () => clearTimeout(id)
  }, [autoAvanco, simulados, avancar, agora])

  const semente = Math.floor(agora.getTime() / 5000) // latência simulada muda a cada 5 s
  const linhas = SERVICOS.map((servico) => {
    const check = resultados[servico.id]
    const status = statusEfetivo(servico, incidentes, check)
    const dias = diasDeUptime(servico, incidentes, agora)
    const simuladoAberto = simulacao.incidentes.some((i) => !estaResolvido(i) && i.servicos.includes(servico.id))
    let latenciaMs: number | null = check && !simuladoAberto ? check.latenciaMs : latenciaSimulada(servico.latenciaBaseMs, semente)
    if (status === 'fora') latenciaMs = null
    else if (status === 'degradado' && simuladoAberto && latenciaMs !== null) latenciaMs *= 7
    return { servico, check, status, dias, uptime: uptimeDoPeriodo(dias, agora), latenciaMs }
  })

  const grupos = [...new Set(SERVICOS.map((s) => s.grupo))]
  const uptimeMedio = linhas.reduce((t, l) => t + l.uptime, 0) / linhas.length
  const minutosFora = linhas.reduce((t, l) => t + l.dias.reduce((s, d) => s + d.minutosFora, 0), 0)
  const checks = Object.values(resultados)
  const ultimaVerificacao = checks.length ? new Date(Math.max(...checks.map((c) => c.verificadoEm.getTime()))) : null

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <Cabecalho agora={agora} ultimaVerificacao={ultimaVerificacao} verificando={verificando}
        monitoramentoReal={monitoramentoReal} aoMudarMonitoramento={setMonitoramentoReal} aoVerificar={checarAgora} />

      <main className="mt-8 space-y-6">
        <StatusGeral statuses={linhas.map((l) => l.status)} />

        <section aria-label="Resumo dos últimos 30 dias" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ['Uptime médio (30 dias)', percentualUptime(uptimeMedio)],
            ['Incidentes (30 dias)', String(incidentes.length)],
            ['Tempo total fora do ar', duracao(minutosFora)],
            ['Serviços monitorados', String(SERVICOS.length)],
          ].map(([rotulo, valor]) => (
            <div key={rotulo} className="rounded-2xl border border-borda bg-superficie p-4">
              <p className="text-xs text-texto-2">{rotulo}</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{valor}</p>
            </div>
          ))}
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-8">
            <section aria-labelledby="titulo-servicos">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <h2 id="titulo-servicos" className="text-lg font-semibold">Serviços</h2>
                <ul className="flex gap-4 text-xs text-texto-2" aria-label="Legenda das barras">
                  <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-ok" />Operacional</li>
                  <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-aviso" />Degradado</li>
                  <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-critico" />Queda</li>
                </ul>
              </div>
              <div className="space-y-6">
                {grupos.map((grupo) => (
                  <div key={grupo}>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-texto-2">{grupo}</h3>
                    <div className="space-y-3">
                      {linhas.filter((l) => l.servico.grupo === grupo).map((l) => <CartaoServico key={l.servico.id} {...l} />)}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <IncidentesRecentes incidentes={incidentes} servicos={SERVICOS} agora={agora} />
          </div>

          <aside className="space-y-4 lg:sticky lg:top-6">
            <PainelSimulacao servicos={SERVICOS} incidentes={simulacao.incidentes} autoAvanco={autoAvanco}
              aoMudarAutoAvanco={setAutoAvanco} aoSimular={simulacao.simular} aoAvancar={simulacao.avancar}
              aoResolver={simulacao.resolver} aoLimpar={simulacao.limpar} />
            <section className="rounded-2xl border border-borda bg-superficie p-5 text-sm text-texto-2">
              <h2 className="mb-2 font-semibold text-texto">Sobre esta página</h2>
              <p>Projeto de portfólio. Os serviços, o histórico e os incidentes são <strong className="text-texto">fictícios</strong>.
                O <strong className="text-texto">Painel Web</strong> é checado de verdade com <code className="text-roxo-claro">fetch</code> a cada 30 segundos.</p>
            </section>
          </aside>
        </div>
      </main>

      <footer className="mt-12 border-t border-borda pt-6 text-center text-sm text-texto-2">
        Feito por <a className="text-roxo-claro hover:underline" href="https://github.com/dudazfd">Duda Santos</a> · React, TypeScript e Tailwind CSS
      </footer>
    </div>
  )
}
