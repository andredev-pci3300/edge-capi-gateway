# Edge CAPI Gateway

Server-Side Tracking Gateway para envio de eventos de conversão à Meta Conversions API usando Cloudflare Workers. O projeto simula uma landing page de Direct Response que não carrega pixel, SDK ou script de terceiros no navegador; ela apenas envia um `POST` para um Worker, que normaliza o payload e encaminha o evento pelo lado do servidor.

## Visão Geral

Este microsserviço fica entre a landing page e a Meta CAPI. O objetivo é reduzir dependência de rastreamento client-side e preservar sinais técnicos úteis para atribuição e deduplicação, como `event_id`, IP e User-Agent.

Benefícios operacionais e técnicos:

- **Elevado Event Match Quality (EMQ):** Envio nativo de parâmetros de servidor (`IP` e `User-Agent`) sem interceção no client-side.
- **Zero Overhead no Client:** Eliminação de scripts pesados de terceiros no navegador, reduzindo o tempo de carregamento (LCP) da LP/VSL.
- **Bypass de Restrições Client-Side:** Mitigação de perdas de rastreamento causadas por AdBlocks, ITP (Intelligent Tracking Prevention) e restrições de privacidade (iOS 14+).
- **Soberania de Infraestrutura:** Substituição de ferramentas intermediárias pagas (como Stape) por uma solução nativa e de baixíssima latência rodando no Edge da Cloudflare.

## Arquitetura de Dados

```mermaid
sequenceDiagram
  participant Client as Landing Page React
  participant Worker as Cloudflare Worker /track
  participant Meta as Meta Conversions API

  Client->>Worker: POST /track {event_name, event_id, value, currency}
  Worker->>Worker: Extrai cf-connecting-ip e User-Agent
  Worker->>Worker: Sanitiza campos e monta schema CAPI
  Worker->>Meta: POST /{PIXEL_ID}/events?access_token=...
  Meta-->>Worker: Status e corpo da operação
  Worker-->>Client: HTTP status + resposta normalizada
```

Payload mínimo enviado pelo frontend:

```json
{
  "event_name": "Purchase",
  "event_id": "purchase_<uuid>",
  "event_source_url": "https://lp.exemplo.com/oferta",
  "value": 197,
  "currency": "BRL"
}
```

Payload CAPI montado no Worker:

```json
{
  "data": [
    {
      "event_name": "Purchase",
      "event_time": 1783110000,
      "event_id": "purchase_<uuid>",
      "action_source": "website",
      "event_source_url": "https://lp.exemplo.com/oferta",
      "user_data": {
        "client_ip_address": "203.0.113.10",
        "client_user_agent": "Mozilla/5.0 ..."
      },
      "custom_data": {
        "value": 197,
        "currency": "BRL"
      }
    }
  ]
}
```

## Estrutura

```text
.
├── worker
│   ├── src
│   │   ├── http
│   │   ├── meta
│   │   └── utils
│   ├── wrangler.jsonc
│   └── .dev.vars.example
└── frontend
    ├── src
    └── .env.example
```

## Setup Local

Instale as dependências na raiz:

```bash
npm install
```

Crie as variáveis locais do Worker:

```bash
cp worker/.dev.vars.example worker/.dev.vars
```

Edite `worker/.dev.vars`:

```bash
META_ACCESS_TOKEN=EAAB_REPLACE_WITH_META_SYSTEM_USER_TOKEN
PIXEL_ID=123456789012345
META_API_VERSION=v20.0
ALLOWED_ORIGIN=http://localhost:5173
```

Crie as variáveis locais do frontend:

```bash
cp frontend/.env.example frontend/.env
```

Suba o Worker:

```bash
npm run dev:worker
```

Em outro terminal, suba o frontend:

```bash
npm run dev:frontend
```

Acesse `http://localhost:5173` e clique em `Disparar evento`.

## Deploy

Configure os secrets no Cloudflare:

```bash
cd worker
npx wrangler secret put META_ACCESS_TOKEN
npx wrangler secret put PIXEL_ID
```

Ajuste `ALLOWED_ORIGIN` em `worker/wrangler.jsonc` para o domínio real da landing page:

```jsonc
{
  "vars": {
    "META_API_VERSION": "v20.0",
    "ALLOWED_ORIGIN": "https://lp.seudominio.com"
  }
}
```

Faça o deploy:

```bash
npm run deploy -w worker
```

No frontend, aponte `VITE_WORKER_URL` para a URL pública do Worker e faça o build:

```bash
VITE_WORKER_URL=https://edge-capi-gateway.seu-subdominio.workers.dev npm run build -w frontend
```

## Segurança e Operação

- Nunca versionar `.dev.vars`, `.env` ou tokens da Meta.
- Usar `wrangler secret put` para credenciais em produção.
- Manter `ALLOWED_ORIGIN` restrito ao domínio da landing page.
- Reutilizar o mesmo `event_id` caso também exista pixel client-side em outra implementação, permitindo deduplicação.
- Validar eventos no Meta Events Manager antes de tráfego real.

## Referências

- [Cloudflare Workers Best Practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/)
- [Wrangler Configuration](https://developers.cloudflare.com/workers/wrangler/configuration/)
