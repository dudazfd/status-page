import type { DiaUptime, Incidente, IncidenteJson, Servico, StatusServico } from '../types'

export const MINUTOS_DIA = 1440
/** Na simulação, 1 segundo real conta como 1 minuto de indisponibilidade (tempo acelerado). */
export const ACELERACAO_SIMULACAO = 60

const doisDigitos = (n: number) => String(n).padStart(2, '0')

/** Data local no formato AAAA-MM-DD. */
export function dataIso(d: Date): string {
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`
}

export function diasAtras(n: number, agora: Date): Date {
  return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - n)
}

/** Converte os incidentes do JSON (relativos a hoje) em datas reais. */
export function incidentesDoJson(lista: IncidenteJson[], agora: Date): Incidente[] {
  return lista.map((i) => {
    const [h, m] = i.inicioHora.split(':').map(Number)
    const dia = diasAtras(i.inicioDiasAtras, agora)
    const inicio = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), h, m)
    return {
      id: i.id, titulo: i.titulo, impacto: i.impacto, servicos: i.servicos, inicio,
      atualizacoes: i.atualizacoes.map((a) => ({
        etapa: a.etapa, mensagem: a.mensagem, em: new Date(inicio.getTime() + a.minutosAposInicio * 60_000),
      })),
    }
  })
}

export const etapaAtual = (i: Incidente) => i.atualizacoes[i.atualizacoes.length - 1].etapa
export const estaResolvido = (i: Incidente) => etapaAtual(i) === 'resolvido'

/** Minutos simulados de um incidente simulado até agora (ou até ser resolvido). */
export function minutosSimulados(i: Incidente, agora: Date): number {
  const fim = estaResolvido(i) ? i.atualizacoes[i.atualizacoes.length - 1].em : agora
  return Math.max(1, Math.round(((fim.getTime() - i.inicio.getTime()) / 1000) * (ACELERACAO_SIMULACAO / 60)))
}

/**
 * Monta os 30 dias de uptime de um serviço, do mais antigo para hoje.
 * Uptime = minutos sem queda ÷ minutos do dia (hoje: só os minutos que já passaram).
 * Degradação não derruba o uptime, mas pinta o dia de amarelo.
 */
export function diasDeUptime(servico: Servico, incidentes: Incidente[], agora: Date, quantidade = 30): DiaUptime[] {
  const minutosHoje = Math.max(1, agora.getHours() * 60 + agora.getMinutes())
  return Array.from({ length: quantidade }, (_, i) => {
    const atras = quantidade - 1 - i
    const data = dataIso(diasAtras(atras, agora))
    const registro = servico.historico.find((h) => h.diasAtras === atras)
    let fora = registro?.minutosFora ?? 0
    let degradado = registro?.minutosDegradado ?? 0
    const doDia = incidentes.filter((inc) => inc.servicos.includes(servico.id) && dataIso(inc.inicio) === data)

    for (const inc of doDia.filter((x) => x.simulado)) {
      const minutos = minutosSimulados(inc, agora)
      if (inc.efeito === 'fora') fora += minutos
      else degradado += minutos
    }

    const total = atras === 0 ? minutosHoje : MINUTOS_DIA
    fora = Math.min(fora, total)
    const uptime = ((total - fora) / total) * 100
    const status: StatusServico = fora > 0 ? 'fora' : degradado > 0 ? 'degradado' : 'operacional'
    return { data, uptime, minutosFora: fora, minutosDegradado: degradado, status, incidentes: doDia.map((x) => x.titulo) }
  })
}

/** Uptime do período inteiro, ponderado pelos minutos de cada dia. */
export function uptimeDoPeriodo(dias: DiaUptime[], agora: Date): number {
  const minutosHoje = Math.max(1, agora.getHours() * 60 + agora.getMinutes())
  let total = 0
  let fora = 0
  dias.forEach((d, i) => {
    const minutos = i === dias.length - 1 ? minutosHoje : MINUTOS_DIA
    total += minutos
    fora += d.minutosFora
  })
  return ((total - fora) / total) * 100
}

/** Quanto tempo de queda cabe no mês para cada meta de SLA (ex.: 99,9% = 43 min). */
export const minutosPermitidos = (slaPercentual: number, dias = 30) =>
  Math.round(dias * MINUTOS_DIA * (1 - slaPercentual / 100))
