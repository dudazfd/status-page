import { describe, expect, it } from 'vitest'
import type { Incidente, Servico } from '../types'
import { duracao, percentualUptime, tempoRelativo } from './formato'
import { piorStatus, resumoGeral, statusEfetivo } from './status'
import { dataIso, diasDeUptime, incidentesDoJson, minutosPermitidos, minutosSimulados, uptimeDoPeriodo } from './uptime'

// "Agora" fixo: 17/12/2026 às 12:00 (720 minutos do dia já passaram).
const AGORA = new Date(2026, 11, 17, 12, 0)

const servico: Servico = {
  id: 'api', nome: 'API', descricao: '', grupo: 'Núcleo', statusAtual: 'operacional', latenciaBaseMs: 100,
  historico: [
    { diasAtras: 3, minutosFora: 0, minutosDegradado: 42 },
    { diasAtras: 10, minutosFora: 144, minutosDegradado: 0 },
  ],
}

describe('uptime', () => {
  const dias = diasDeUptime(servico, [], AGORA)

  it('gera 30 dias, do mais antigo até hoje', () => {
    expect(dias).toHaveLength(30)
    expect(dias.at(-1)!.data).toBe('2026-12-17')
    expect(dias[0].data).toBe('2026-11-18')
  })

  it('dia com queda fica vermelho e perde uptime; degradação fica amarela sem perder uptime', () => {
    const queda = dias[29 - 10]
    expect(queda.status).toBe('fora')
    expect(queda.uptime).toBeCloseTo(90) // 144 de 1440 minutos
    const lento = dias[29 - 3]
    expect(lento.status).toBe('degradado')
    expect(lento.uptime).toBe(100)
  })

  it('uptime do período pondera os minutos (hoje conta só o que já passou)', () => {
    const total = 29 * 1440 + 720
    expect(uptimeDoPeriodo(dias, AGORA)).toBeCloseTo(((total - 144) / total) * 100, 6)
  })

  it('orçamento de erro do SLA', () => {
    expect(minutosPermitidos(99.9)).toBe(43)
    expect(minutosPermitidos(99.99)).toBe(4)
  })

  it('converte incidentes do JSON para datas reais', () => {
    const [i] = incidentesDoJson([{ id: 'x', titulo: 'X', impacto: 'menor', servicos: ['api'], inicioDiasAtras: 2,
      inicioHora: '14:10', atualizacoes: [{ etapa: 'investigando', mensagem: 'a', minutosAposInicio: 0 },
        { etapa: 'resolvido', mensagem: 'b', minutosAposInicio: 25 }] }], AGORA)
    expect(dataIso(i.inicio)).toBe('2026-12-15')
    expect(i.inicio.getHours()).toBe(14)
    expect(i.atualizacoes[1].em.getTime() - i.inicio.getTime()).toBe(25 * 60_000)
  })

  it('incidente simulado entra na barra de hoje em tempo acelerado (1 s = 1 min)', () => {
    const inicio = new Date(AGORA.getTime() - 30_000) // 30 s atrás
    const simulado: Incidente = { id: 's', titulo: 'Simulado', impacto: 'critico', servicos: ['api'], inicio,
      simulado: true, efeito: 'fora', atualizacoes: [{ etapa: 'investigando', mensagem: '', em: inicio }] }
    expect(minutosSimulados(simulado, AGORA)).toBe(30)
    const hoje = diasDeUptime(servico, [simulado], AGORA).at(-1)!
    expect(hoje.status).toBe('fora')
    expect(hoje.minutosFora).toBe(30)
    expect(hoje.incidentes).toEqual(['Simulado'])
  })
})

describe('status', () => {
  it('pior status vence', () => {
    expect(piorStatus(['operacional', 'degradado'])).toBe('degradado')
    expect(piorStatus(['degradado', 'fora', 'operacional'])).toBe('fora')
    expect(piorStatus([])).toBe('operacional')
  })

  it('prioridade: simulação aberta > health check > JSON', () => {
    const aberto: Incidente = { id: 's', titulo: '', impacto: 'menor', servicos: ['api'], inicio: AGORA, simulado: true,
      efeito: 'degradado', atualizacoes: [{ etapa: 'investigando', mensagem: '', em: AGORA }] }
    const check = { status: 'fora' as const, latenciaMs: null, verificadoEm: AGORA, detalhe: '' }
    expect(statusEfetivo(servico, [aberto], check)).toBe('degradado')
    expect(statusEfetivo(servico, [], check)).toBe('fora')
    expect(statusEfetivo(servico, [])).toBe('operacional')
    const resolvido = { ...aberto, atualizacoes: [...aberto.atualizacoes, { etapa: 'resolvido' as const, mensagem: '', em: AGORA }] }
    expect(statusEfetivo(servico, [resolvido])).toBe('operacional')
  })

  it('resumo geral', () => {
    expect(resumoGeral(['operacional', 'operacional']).titulo).toBe('Todos os sistemas operacionais')
    expect(resumoGeral(['operacional', 'degradado']).detalhe).toBe('1 de 2 serviços afetados')
    expect(resumoGeral(['fora', 'degradado', 'operacional']).titulo).toBe('Interrupção em andamento')
  })
})

describe('formatação', () => {
  it('nunca arredonda para 100% quando houve queda', () => {
    expect(percentualUptime(100)).toBe('100%')
    expect(percentualUptime(99.996)).toBe('99,99%')
    expect(percentualUptime(99.5)).toBe('99,50%')
  })

  it('duração e tempo relativo', () => {
    expect(duracao(0)).toBe('nenhum')
    expect(duracao(42)).toBe('42 min')
    expect(duracao(95)).toBe('1 h 35 min')
    expect(duracao(120)).toBe('2 h')
    expect(tempoRelativo(new Date(AGORA.getTime() - 10_000), AGORA)).toBe('agora')
    expect(tempoRelativo(new Date(AGORA.getTime() - 5 * 60_000), AGORA)).toBe('há 5 min')
    expect(tempoRelativo(new Date(AGORA.getTime() - 3 * 86_400_000), AGORA)).toBe('há 3 dias')
  })
})
