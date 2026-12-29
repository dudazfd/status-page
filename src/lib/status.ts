import type { EtapaIncidente, ImpactoIncidente, Incidente, ResultadoCheck, Servico, StatusServico } from '../types'
import { estaResolvido } from './uptime'

const GRAVIDADE: Record<StatusServico, number> = { operacional: 0, degradado: 1, fora: 2 }

export const piorStatus = (lista: StatusServico[]): StatusServico =>
  lista.reduce<StatusServico>((pior, s) => (GRAVIDADE[s] > GRAVIDADE[pior] ? s : pior), 'operacional')

/**
 * Status efetivo de um serviço, em ordem de prioridade:
 * 1. incidente simulado ainda aberto;
 * 2. resultado do health check real (se o serviço tiver um);
 * 3. status do JSON.
 */
export function statusEfetivo(servico: Servico, incidentes: Incidente[], check?: ResultadoCheck): StatusServico {
  const simulados = incidentes.filter((i) => i.simulado && !estaResolvido(i) && i.servicos.includes(servico.id))
  if (simulados.length) return piorStatus(simulados.map((i) => i.efeito ?? 'degradado'))
  if (check) return check.status
  return servico.statusAtual
}

export function resumoGeral(statuses: StatusServico[]) {
  const pior = piorStatus(statuses)
  const afetados = statuses.filter((s) => s !== 'operacional').length
  if (pior === 'fora') return { status: pior, titulo: 'Interrupção em andamento', detalhe: `${afetados} de ${statuses.length} serviços com problema` }
  if (pior === 'degradado') return { status: pior, titulo: 'Desempenho degradado', detalhe: `${afetados} de ${statuses.length} serviços afetados` }
  return { status: pior, titulo: 'Todos os sistemas operacionais', detalhe: `${statuses.length} serviços monitorados` }
}

export const ROTULO_STATUS: Record<StatusServico, string> = {
  operacional: 'Operacional',
  degradado: 'Degradado',
  fora: 'Fora do ar',
}

export const ROTULO_ETAPA: Record<EtapaIncidente, string> = {
  investigando: 'Investigando',
  identificado: 'Identificado',
  resolvido: 'Resolvido',
}

export const ROTULO_IMPACTO: Record<ImpactoIncidente, string> = {
  menor: 'Impacto menor',
  maior: 'Impacto maior',
  critico: 'Impacto crítico',
}

export const PROXIMA_ETAPA: Record<EtapaIncidente, EtapaIncidente | null> = {
  investigando: 'identificado',
  identificado: 'resolvido',
  resolvido: null,
}
