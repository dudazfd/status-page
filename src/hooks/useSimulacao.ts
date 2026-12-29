import { useReducer } from 'react'
import { PROXIMA_ETAPA } from '../lib/status'
import { estaResolvido, etapaAtual } from '../lib/uptime'
import type { EtapaIncidente, Incidente, Servico } from '../types'

export type TipoQueda = 'degradado' | 'fora'

type Acao =
  | { tipo: 'simular'; servico: Servico; queda: TipoQueda; agora: Date }
  | { tipo: 'avancar'; id: string; agora: Date }
  | { tipo: 'resolver'; id: string; agora: Date }
  | { tipo: 'limpar' }

/** Mensagens de exemplo para a linha do tempo de um incidente simulado. */
export function mensagem(etapa: EtapaIncidente, servico: string, queda: TipoQueda): string {
  const problema = queda === 'fora' ? 'indisponível' : 'com lentidão'
  if (etapa === 'investigando') return `${servico} está ${problema}. Nosso monitoramento detectou o problema e a equipe está investigando.`
  if (etapa === 'identificado') {
    return queda === 'fora'
      ? `Causa identificada em ${servico}: uma instância parou de responder ao health check. Estamos direcionando o tráfego para instâncias saudáveis.`
      : `Causa identificada em ${servico}: uso de CPU acima de 90% após um pico de tráfego. Estamos escalando horizontalmente.`
  }
  return `${servico} voltou a operar normalmente. Seguiremos monitorando e publicaremos a análise da causa raiz.`
}

let contador = 0

export function reducer(estado: Incidente[], acao: Acao): Incidente[] {
  switch (acao.tipo) {
    case 'simular': {
      // Um incidente aberto por serviço: simular de novo só atualiza a gravidade.
      const aberto = estado.find((i) => !estaResolvido(i) && i.servicos[0] === acao.servico.id)
      if (aberto) return estado.map((i) => (i === aberto ? { ...i, efeito: acao.queda, impacto: acao.queda === 'fora' ? 'critico' : 'menor' } : i))
      const novo: Incidente = {
        id: `sim-${Date.now()}-${++contador}`,
        titulo: `${acao.servico.nome} ${acao.queda === 'fora' ? 'fora do ar' : 'com desempenho degradado'} (simulação)`,
        impacto: acao.queda === 'fora' ? 'critico' : 'menor',
        servicos: [acao.servico.id],
        inicio: acao.agora,
        simulado: true,
        efeito: acao.queda,
        nomeServico: acao.servico.nome,
        atualizacoes: [{ etapa: 'investigando', mensagem: mensagem('investigando', acao.servico.nome, acao.queda), em: acao.agora }],
      }
      return [novo, ...estado]
    }
    case 'avancar':
    case 'resolver':
      return estado.map((i) => {
        if (i.id !== acao.id || estaResolvido(i)) return i
        const proxima = acao.tipo === 'resolver' ? 'resolvido' : PROXIMA_ETAPA[etapaAtual(i)]
        if (!proxima) return i
        const nome = i.nomeServico ?? i.servicos[0]
        return { ...i, atualizacoes: [...i.atualizacoes, { etapa: proxima, mensagem: mensagem(proxima, nome, i.efeito ?? 'degradado'), em: acao.agora }] }
      })
    case 'limpar':
      return []
  }
}

/** Estado dos incidentes simulados pelos visitantes (fica só na memória da aba). */
export function useSimulacao() {
  const [incidentes, despachar] = useReducer(reducer, [])
  return {
    incidentes,
    simular: (servico: Servico, queda: TipoQueda) => despachar({ tipo: 'simular', servico, queda, agora: new Date() }),
    avancar: (id: string) => despachar({ tipo: 'avancar', id, agora: new Date() }),
    resolver: (id: string) => despachar({ tipo: 'resolver', id, agora: new Date() }),
    limpar: () => despachar({ tipo: 'limpar' }),
  }
}
