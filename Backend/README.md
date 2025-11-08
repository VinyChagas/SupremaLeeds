# Backend - SupremaLeeds

## Pré-requisitos

- Node.js 20.x (utilize `nvm use 20` se necessário)
- npm (instalado junto com o Node)

## Instalação

```bash
npm install
```

## Configuração de variáveis de ambiente

Crie um arquivo `.env` na pasta `Backend/` com as variáveis abaixo:

```
PORT=4000
JWT_SECRET=sua_chave_jwt
LOGIN_USER=usuario
LOGIN_PASS=senha
GOOGLE_MAPS_API_KEY=sua_chave_google_maps
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE=sua_chave_service_role
```

> **Importante:** o backend exige a chave **Service Role** do Supabase (`SUPABASE_SERVICE_ROLE`). Mantenha esse valor em segurança e nunca o exponha no frontend.

## Execução em desenvolvimento

```bash
npm run dev
```

O servidor será iniciado em `http://localhost:4000`.

## Build e produção

Gerar os arquivos compilados:

```bash
npm run build
```

Executar a versão compilada:

```bash
npm run start
```

## Endpoints principais

- `POST /auth/login` – autenticação com usuário único e retorno de JWT.
- `POST /search/start` – inicia uma busca de leads (requer token no header `Authorization`).
- `GET /events/:runId` – SSE para acompanhar o progresso da busca.
- `GET /runs/:runId/export` – exporta os leads de uma execução em CSV.

Todos os endpoints protegidos exigem o header `Authorization: Bearer <token>`.

