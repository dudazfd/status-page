import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

describe('Status Page', () => {
  beforeEach(() => {
    // Health check real do "Painel Web": responde rápido e com sucesso.
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, type: 'basic', ok: true }) as Response))
  })

  it('mostra os serviços, as barras de 30 dias e os incidentes do JSON', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Todos os sistemas operacionais' })).toBeInTheDocument()
    for (const nome of ['API Principal', 'Banco de Dados', 'Autenticação', 'CDN', 'Painel Web', 'Backup e Recuperação']) {
      expect(screen.getByRole('article', { name: nome })).toBeInTheDocument()
    }
    expect(screen.getAllByTestId('dia-uptime')).toHaveLength(6 * 30)
    expect(screen.getByRole('article', { name: 'Lentidão na API Principal' })).toBeInTheDocument()
    expect(await screen.findByText(/Verificado/)).toBeInTheDocument() // health check real rodou
  })

  it('tooltip da barra mostra o dia ao passar o mouse', async () => {
    const usuario = userEvent.setup()
    render(<App />)
    const api = screen.getByRole('article', { name: 'API Principal' })
    const dias = within(api).getAllByTestId('dia-uptime')
    await usuario.hover(dias[dias.length - 4]) // há 3 dias: lentidão de 42 min
    const dica = screen.getByRole('tooltip')
    expect(dica).toHaveTextContent('Degradado')
    expect(dica).toHaveTextContent('42 min')
    expect(dica).toHaveTextContent('Lentidão na API Principal')
  })

  it('simular queda muda o status, cria o incidente e resolver volta ao normal', async () => {
    const usuario = userEvent.setup()
    render(<App />)
    const painel = screen.getByRole('region', { name: 'Simular queda' })
    await usuario.selectOptions(within(painel).getByLabelText('Serviço'), 'banco-de-dados')
    await usuario.click(within(painel).getByLabelText('Fora do ar'))
    await usuario.click(within(painel).getByRole('button', { name: 'Simular queda' }))

    expect(screen.getByRole('heading', { name: 'Interrupção em andamento' })).toBeInTheDocument()
    const banco = screen.getByRole('article', { name: 'Banco de Dados' })
    expect(within(banco).getByText('Fora do ar')).toBeInTheDocument()
    expect(within(banco).getAllByTestId('dia-uptime').at(-1)).toHaveAttribute('data-status', 'fora')
    expect(screen.getByRole('article', { name: 'Banco de Dados fora do ar (simulação)' })).toBeInTheDocument()

    await usuario.click(within(painel).getByRole('button', { name: 'Avançar etapa' }))
    expect(within(painel).getByText('Etapa: Identificado')).toBeInTheDocument()
    await usuario.click(within(painel).getByRole('button', { name: 'Resolver' }))
    expect(screen.getByRole('heading', { name: 'Todos os sistemas operacionais' })).toBeInTheDocument()
    expect(within(banco).getByText('Operacional')).toBeInTheDocument()
  })

  it('degradação deixa o status geral amarelo', async () => {
    const usuario = userEvent.setup()
    render(<App />)
    const painel = screen.getByRole('region', { name: 'Simular queda' })
    await usuario.click(within(painel).getByLabelText('Degradado'))
    await usuario.click(within(painel).getByRole('button', { name: 'Simular queda' }))
    expect(screen.getByRole('heading', { name: 'Desempenho degradado' })).toBeInTheDocument()
  })
})
