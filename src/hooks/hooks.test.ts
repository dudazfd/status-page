import { describe, expect, it } from 'vitest'
import { etapaAtual } from '../lib/uptime'
import type { Servico } from '../types'
import { verificarServico } from './useHealthCheck'
import { reducer } from './useSimulacao'

const resposta = (status: number, type: ResponseType = 'basic') => ({ status, type, ok: status < 400 }) as Response
const fetchQueResponde = (r: Response) => (async () => r) as unknown as typeof fetch

describe('health check real (verificarServico)', () => {
  it('resposta rápida e OK → operacional', async () => {
    const r = await verificarServico({ url: '/x', limiarLentoMs: 10_000 }, fetchQueResponde(resposta(200)))
    expect(r.status).toBe('operacional')
    expect(r.latenciaMs).not.toBeNull()
  })

  it('resposta acima do limiar → degradado', async () => {
    const lento = (async () => { await new Promise((ok) => setTimeout(ok, 30)); return resposta(200) }) as unknown as typeof fetch
    const r = await verificarServico({ url: '/x', limiarLentoMs: 5 }, lento)
    expect(r.status).toBe('degradado')
    expect(r.detalhe).toContain('lenta')
  })

  it('HTTP 5xx → fora; 4xx → degradado', async () => {
    expect((await verificarServico({ url: '/x' }, fetchQueResponde(resposta(503)))).status).toBe('fora')
    expect((await verificarServico({ url: '/x' }, fetchQueResponde(resposta(404)))).status).toBe('degradado')
  })

  it('modo no-cors: resposta opaca conta como "respondeu"', async () => {
    const r = await verificarServico({ url: 'https://exemplo.com', modo: 'no-cors', limiarLentoMs: 10_000 },
      fetchQueResponde(resposta(0, 'opaque')))
    expect(r).toMatchObject({ status: 'operacional', detalhe: 'Respondeu' })
  })

  it('erro de rede → fora', async () => {
    const falha = (async () => { throw new TypeError('Failed to fetch') }) as unknown as typeof fetch
    const r = await verificarServico({ url: '/x' }, falha)
    expect(r).toMatchObject({ status: 'fora', latenciaMs: null })
    expect(r.detalhe).toContain('Falha de rede')
  })

  it('sem resposta dentro do timeout → fora', async () => {
    const travado = ((_: string, init: RequestInit) => new Promise((_ok, falhar) => {
      init.signal!.addEventListener('abort', () => falhar(new DOMException('Aborted', 'AbortError')))
    })) as unknown as typeof fetch
    const r = await verificarServico({ url: '/x', timeoutMs: 20 }, travado)
    expect(r.status).toBe('fora')
    expect(r.detalhe).toContain('Sem resposta')
  })
})

describe('simulação de queda (reducer)', () => {
  const api = { id: 'api', nome: 'API Principal' } as Servico
  const t = (s: number) => new Date(2026, 11, 17, 12, 0, s)

  it('percorre Investigando → Identificado → Resolvido', () => {
    let estado = reducer([], { tipo: 'simular', servico: api, queda: 'fora', agora: t(0) })
    expect(estado).toHaveLength(1)
    expect(estado[0]).toMatchObject({ simulado: true, efeito: 'fora', impacto: 'critico', nomeServico: 'API Principal' })
    expect(etapaAtual(estado[0])).toBe('investigando')
    estado = reducer(estado, { tipo: 'avancar', id: estado[0].id, agora: t(8) })
    expect(etapaAtual(estado[0])).toBe('identificado')
    estado = reducer(estado, { tipo: 'avancar', id: estado[0].id, agora: t(16) })
    expect(etapaAtual(estado[0])).toBe('resolvido')
    expect(estado[0].atualizacoes.map((a) => a.mensagem).every((m) => m.includes('API Principal'))).toBe(true)
    // Avançar depois de resolvido não muda nada.
    expect(reducer(estado, { tipo: 'avancar', id: estado[0].id, agora: t(20) })).toEqual(estado)
  })

  it('resolver pula direto para Resolvido', () => {
    const estado = reducer([], { tipo: 'simular', servico: api, queda: 'degradado', agora: t(0) })
    const resolvido = reducer(estado, { tipo: 'resolver', id: estado[0].id, agora: t(3) })
    expect(resolvido[0].atualizacoes.map((a) => a.etapa)).toEqual(['investigando', 'resolvido'])
  })

  it('simular de novo o mesmo serviço atualiza a gravidade, sem duplicar', () => {
    let estado = reducer([], { tipo: 'simular', servico: api, queda: 'degradado', agora: t(0) })
    estado = reducer(estado, { tipo: 'simular', servico: api, queda: 'fora', agora: t(2) })
    expect(estado).toHaveLength(1)
    expect(estado[0].efeito).toBe('fora')
    expect(reducer(estado, { tipo: 'limpar' })).toEqual([])
  })
})
