<h1 align="center">Sentinela · Status Page</h1>

<p align="center">
  <b>Página de status no estilo Better Stack / statuspage.io: uptime de 30 dias por serviço, incidentes com linha do tempo, health check real via <code>fetch</code> e um painel para simular quedas ao vivo.</b>
</p>

<p align="center">
  <a href="https://dudazfd.github.io/status-page/"><b>▶ Abrir a demonstração ao vivo</b></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-MVP-8B5CF6?style=flat-square&labelColor=0D0D12" alt="Status">
  <img src="https://github.com/dudazfd/status-page/actions/workflows/ci.yml/badge.svg" alt="CI">
  <img src="https://img.shields.io/badge/React-19-0D0D12?style=flat-square&logo=react&logoColor=8B5CF6" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-0D0D12?style=flat-square&logo=typescript&logoColor=8B5CF6" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4-0D0D12?style=flat-square&logo=tailwindcss&logoColor=8B5CF6" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Vite-0D0D12?style=flat-square&logo=vite&logoColor=8B5CF6" alt="Vite">
  <img src="https://img.shields.io/badge/Vitest-24%20testes-0D0D12?style=flat-square&logo=vitest&logoColor=8B5CF6" alt="24 testes">
</p>

<p align="center">
  <img src="docs/img/visao-geral.png" alt="Visão geral da status page" width="860">
</p>

---

## 🎯 Problema

Quando um sistema cai, a primeira pergunta de clientes e da própria equipe é: **"é só comigo ou está fora para todo mundo?"**. Sem uma página de status, a resposta chega pelo suporte, que fica lotado de chamados repetidos enquanto a equipe técnica tenta resolver o problema.

Uma boa status page responde isso sozinha: mostra o que está funcionando, o histórico de disponibilidade e a evolução de cada incidente, de forma transparente.

## 💡 Solução

O **Sentinela** é uma status page completa, com marca própria, pensada para mostrar conceitos de **infraestrutura e observabilidade** na prática.

**Funcionalidades**
- **Status geral** no topo: *Todos os sistemas operacionais*, *Desempenho degradado* ou *Interrupção em andamento*
- **Serviços monitorados** agrupados (Núcleo, Borda, Proteção de dados), cada um com status *Operacional*, *Degradado* ou *Fora do ar*
- **Barra de uptime de 30 dias** por serviço, com **tooltip** mostrando data, % de uptime, minutos fora do ar ou degradados e os incidentes do dia
- **Métricas por serviço:** uptime de 30 dias, latência e cumprimento do **SLA de 99,9%**
- **Incidentes recentes** com linha do tempo **Investigando → Identificado → Resolvido**, horário de cada atualização e duração
- **Health check real:** o *Painel Web* é verificado com `fetch` a cada 30 segundos (dá para ligar, desligar ou checar na hora)
- **Simular queda:** qualquer visitante escolhe um serviço e o tipo de problema e vê a página reagir ao vivo. Status, barra de hoje, incidente e linha do tempo se atualizam, com avanço automático das etapas a cada 8 s ou manual
- **Dark mode** com acento roxo, responsivo e acessível

| Tooltip da barra de uptime | Simulação de queda em andamento | No celular |
|---|---|---|
| <img src="docs/img/tooltip-uptime.png" width="360" alt="Tooltip da barra de uptime"> | <img src="docs/img/simulacao-queda.png" width="360" alt="Simulação de queda"> | <img src="docs/img/celular.png" width="150" alt="Versão para celular"> |

> Os serviços, o histórico e os incidentes são **fictícios**. As datas são relativas ao dia de hoje, então a demonstração sempre parece atual.

## 🏗️ Arquitetura e Tecnologias

```mermaid
flowchart LR
    J[(servicos.json<br>incidentes.json)] --> U[lib/uptime.ts<br>30 dias por serviço]
    HC[useHealthCheck<br>fetch + timeout] --> S[lib/status.ts<br>status efetivo]
    SIM[useSimulacao<br>reducer] --> S
    SIM --> U
    J --> S
    S --> UI[Componentes React<br>Tailwind CSS]
    U --> UI
```

**Status efetivo de cada serviço, em ordem de prioridade:**
1. incidente **simulado** ainda aberto;
2. resultado do **health check real** (se o serviço tiver um);
3. status definido no **JSON**.

| Camada | Tecnologia | Por que escolhi |
|---|---|---|
| Interface | React 19 + TypeScript + Vite | Componentes tipados e build rápido |
| Estilo | Tailwind CSS 4 (tema em `@theme`) | Cores do projeto como utilitários (`bg-superficie`, `text-roxo`) e design consistente |
| Dados | JSON estruturado | Fácil de editar; pronto para ser trocado por uma API |
| Monitoramento | `fetch` + `AbortController` | Health check real com timeout e medição de latência |
| Estado da simulação | `useReducer` | Transições de etapa previsíveis e testáveis |
| Testes | Vitest + Testing Library | Regras, hooks e a página inteira testados |
| Entrega | GitHub Actions + GitHub Pages (ou Vercel) | Testes a cada push e demonstração pública |

**Decisões técnicas**
- **Uptime calculado em minutos:** queda reduz o uptime; degradação pinta o dia de amarelo sem reduzir o uptime, como nas status pages de mercado. O dia de hoje conta só os minutos que já passaram.
- **Percentual nunca arredondado para cima:** 99,996% aparece como 99,99%, porque uma página de status não pode mostrar 100% quando houve queda.
- **Health check honesto sobre CORS:** no modo `cors`, o hook lê o status HTTP (5xx = fora do ar, 4xx = degradado). No modo `no-cors`, o navegador esconde a resposta, então o hook só confirma que o servidor respondeu e mede a latência.
- **Simulação em tempo acelerado:** cada segundo de simulação conta como 1 minuto na barra de hoje, para o efeito aparecer durante a visita.
- **Acessibilidade:**
  - as cores de status sempre vêm com ícone e texto;
  - cada barra tem um resumo em texto para leitores de tela;
  - o status geral é anunciado quando muda (`aria-live`);
  - o site respeita a preferência por menos animação.

## 📁 Estrutura

```text
src/
├── components/         # Cabecalho, StatusGeral, CartaoServico, BarraUptime,
│                       # IncidentesRecentes, PainelSimulacao, StatusBadge
├── data/
│   ├── servicos.json   # serviços, latência base, histórico e health check
│   └── incidentes.json # incidentes com linha do tempo
├── hooks/
│   ├── useHealthCheck.ts  # checagem real com fetch, timeout e intervalo
│   ├── useSimulacao.ts    # reducer da simulação de queda
│   └── useAgora.ts        # relógio para tempos relativos
├── lib/                # regras puras: uptime, status e formatação
├── types/              # tipos TypeScript
└── App.tsx
```

## 🔌 Monitorar um serviço de verdade

Acrescente `healthCheck` a qualquer serviço em `src/data/servicos.json`:

```json
{
  "id": "minha-api",
  "nome": "Minha API",
  "descricao": "Endpoint de saúde da API",
  "grupo": "Núcleo",
  "statusAtual": "operacional",
  "latenciaBaseMs": 100,
  "healthCheck": {
    "url": "https://api.exemplo.com/health",
    "timeoutMs": 5000,
    "limiarLentoMs": 800,
    "modo": "cors"
  },
  "historico": []
}
```

| Campo | Significado |
|---|---|
| `url` | Endereço checado |
| `timeoutMs` | Sem resposta nesse tempo = **fora do ar** (padrão 5000) |
| `limiarLentoMs` | Acima dessa latência = **degradado** (padrão 1000) |
| `modo` | `cors` lê o status HTTP (o servidor precisa liberar CORS); `no-cors` só confirma que respondeu |

## 🚀 Como executar

**Pré-requisito:** Node.js 20 ou superior.

```bash
git clone https://github.com/dudazfd/status-page.git
cd status-page
npm install
npm run dev        # http://localhost:5173
```

**Testes, verificação de código e build:**
```bash
npm test
npm run lint
npm run build      # gera a pasta dist/
npm run preview    # serve o build localmente
```

## ☁️ Deploy

### Opção 1: GitHub Pages (já configurado)
1. Envie o projeto para um repositório no GitHub.
2. Em **Settings → Pages**, em **Source**, escolha **GitHub Actions**.
3. O workflow `.github/workflows/pages.yml` publica a cada push na `main`.
4. O site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

O `vite.config.ts` usa `base: './'`, então o mesmo build funciona em qualquer subpasta.

### Opção 2: Vercel
1. Entre em [vercel.com](https://vercel.com) com a sua conta do GitHub e clique em **Add New → Project**.
2. Importe o repositório. A Vercel detecta o Vite sozinha: build `npm run build` e pasta de saída `dist`.
3. Clique em **Deploy**. Cada push na `main` gera uma nova versão, e cada pull request ganha um link de prévia.

## 🧠 Aprendizados

- [Ex.: Como calcular uptime em minutos e por que degradação e queda são coisas diferentes]
- [Ex.: Os limites do health check no navegador (CORS e respostas opacas) e como lidar com eles]
- [Ex.: Modelar as etapas de um incidente com um reducer, deixando as transições testáveis]
- [Ex.: Ligação com o meu trabalho em infraestrutura: SLA, janelas de backup e comunicação de incidentes]

## 🗺️ Próximos passos

- [ ] Back-end coletando os checks 24 horas por dia (cron ou worker) e guardando o histórico em banco de dados
- [ ] Alertas por e-mail, Slack ou Telegram quando um serviço cair
- [ ] Gráfico de latência ao longo do dia
- [ ] Manutenções programadas e inscrição de usuários para receber avisos
- [ ] Página de cada incidente com a análise da causa raiz (postmortem)

---

<p align="center">
  Feito por <a href="https://github.com/dudazfd">Duda Santos</a> ·
  <a href="https://www.linkedin.com/in/mariaeduardaferreirasantos">LinkedIn</a>
</p>
