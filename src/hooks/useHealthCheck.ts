import { useEffect, useEffectEvent, useState } from 'react'
import type { HealthCheckConfig, ResultadoCheck, Servico } from '../types'

/**
 * Faz um health check real com fetch e classifica o resultado.
 *
 * - Respondeu dentro do limiar  → operacional
 * - Respondeu, mas devagar      → degradado
 * - HTTP 5xx                    → fora do ar   (modo 'cors')
 * - HTTP 4xx                    → degradado    (modo 'cors')
 * - Erro de rede ou timeout     → fora do ar
 *
 * No modo 'no-cors' o navegador não revela o status HTTP (resposta "opaca"),
 * então só dá para saber se o servidor respondeu e quanto tempo levou.
 */
export async function verificarServico(config: HealthCheckConfig, buscar: typeof fetch = fetch): Promise<ResultadoCheck> {
  const timeoutMs = config.timeoutMs ?? 5000
  const limiarLentoMs = config.limiarLentoMs ?? 1000
  const controle = new AbortController()
  const timer = setTimeout(() => controle.abort(), timeoutMs)
  const inicio = performance.now()
  try {
    const resposta = await buscar(config.url, { method: 'GET', mode: config.modo ?? 'cors', cache: 'no-store', signal: controle.signal })
    const latenciaMs = Math.round(performance.now() - inicio)
    const verificadoEm = new Date()
    if (resposta.type !== 'opaque') {
      if (resposta.status >= 500) return { status: 'fora', latenciaMs, verificadoEm, detalhe: `HTTP ${resposta.status}` }
      if (resposta.status >= 400) return { status: 'degradado', latenciaMs, verificadoEm, detalhe: `HTTP ${resposta.status}` }
    }
    if (latenciaMs > limiarLentoMs) {
      return { status: 'degradado', latenciaMs, verificadoEm, detalhe: `Resposta lenta (acima de ${limiarLentoMs} ms)` }
    }
    return { status: 'operacional', latenciaMs, verificadoEm, detalhe: resposta.type === 'opaque' ? 'Respondeu' : `HTTP ${resposta.status}` }
  } catch (erro) {
    const tempoEsgotado = controle.signal.aborted
    return { status: 'fora', latenciaMs: null, verificadoEm: new Date(),
      detalhe: tempoEsgotado ? `Sem resposta em ${timeoutMs / 1000} s` : `Falha de rede: ${(erro as Error).message}` }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Checa periodicamente os serviços que têm `healthCheck` no JSON.
 * Devolve o último resultado de cada um e uma função para checar agora.
 */
export function useHealthCheck(servicos: Servico[], { ativo = true, intervaloMs = 30_000 } = {}) {
  const [resultados, setResultados] = useState<Record<string, ResultadoCheck>>({})
  const [verificando, setVerificando] = useState(false)

  async function checarAgora() {
    const monitorados = servicos.filter((s) => s.healthCheck)
    if (!monitorados.length) return
    setVerificando(true)
    const pares = await Promise.all(monitorados.map(async (s) => [s.id, await verificarServico(s.healthCheck!)] as const))
    setResultados((atual) => ({ ...atual, ...Object.fromEntries(pares) }))
    setVerificando(false)
  }

  // Sempre usa a lista de serviços mais recente, sem reiniciar o intervalo a cada render.
  const checarNoIntervalo = useEffectEvent(() => {
    void checarAgora()
  })

  useEffect(() => {
    if (!ativo) return
    const primeira = setTimeout(checarNoIntervalo, 0) // logo após montar
    const id = setInterval(checarNoIntervalo, intervaloMs)
    return () => {
      clearTimeout(primeira)
      clearInterval(id)
    }
  }, [ativo, intervaloMs])

  return { resultados: ativo ? resultados : {}, verificando, checarAgora }
}
