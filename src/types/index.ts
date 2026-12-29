// Tipos centrais da Status Page.

export type StatusServico = 'operacional' | 'degradado' | 'fora'

/** Configuração opcional para checar um serviço de verdade, via fetch. */
export interface HealthCheckConfig {
  url: string
  /** Tempo máximo de espera (padrão 5000 ms). Passou disso: fora do ar. */
  timeoutMs?: number
  /** Acima desta latência o serviço é considerado degradado (padrão 1000 ms). */
  limiarLentoMs?: number
  /**
   * 'cors' lê o status HTTP (o servidor precisa permitir CORS).
   * 'no-cors' só confirma que o servidor respondeu (útil para sites de terceiros).
   */
  modo?: 'cors' | 'no-cors'
}

/** Um dia com problema no histórico (dias sem registro são 100% operacionais). */
export interface OcorrenciaDia {
  diasAtras: number
  minutosFora: number
  minutosDegradado: number
}

export interface Servico {
  id: string
  nome: string
  descricao: string
  grupo: string
  statusAtual: StatusServico
  /** Latência típica, usada quando não há health check real. */
  latenciaBaseMs: number
  healthCheck?: HealthCheckConfig
  historico: OcorrenciaDia[]
}

export type ImpactoIncidente = 'menor' | 'maior' | 'critico'
export type EtapaIncidente = 'investigando' | 'identificado' | 'resolvido'

/** Formato do incidente no JSON (datas relativas a hoje). */
export interface IncidenteJson {
  id: string
  titulo: string
  impacto: ImpactoIncidente
  servicos: string[]
  inicioDiasAtras: number
  inicioHora: string // "HH:MM"
  atualizacoes: { etapa: EtapaIncidente; mensagem: string; minutosAposInicio: number }[]
}

export interface AtualizacaoIncidente {
  etapa: EtapaIncidente
  mensagem: string
  em: Date
}

/** Incidente pronto para a tela, com datas reais. */
export interface Incidente {
  id: string
  titulo: string
  impacto: ImpactoIncidente
  servicos: string[]
  inicio: Date
  atualizacoes: AtualizacaoIncidente[] // da mais antiga para a mais recente
  simulado?: boolean
  /** Para incidentes simulados: qual status o serviço assume enquanto não resolve. */
  efeito?: Exclude<StatusServico, 'operacional'>
  /** Nome do serviço afetado (incidentes simulados). */
  nomeServico?: string
}

export type StatusDia = StatusServico | 'sem-dados'

export interface DiaUptime {
  data: string // AAAA-MM-DD
  uptime: number // 0 a 100
  minutosFora: number
  minutosDegradado: number
  status: StatusDia
  incidentes: string[] // títulos
}

export interface ResultadoCheck {
  status: StatusServico
  latenciaMs: number | null
  verificadoEm: Date
  detalhe: string
}
