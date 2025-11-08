# Frontend - SupremaLeeds

## Pré-requisitos

- Node.js 20.x (use `nvm use 20` se estiver disponível)
- npm 10+

## Instalação

```bash
npm install
```

## Variáveis de ambiente

Crie ou ajuste o arquivo `.env` na pasta `Frontend/` com:

```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY=sua_chave_publica
VITE_BACKEND_URL=http://localhost:4000
```

> **Observação:** utilize apenas a chave **pública** do Supabase no frontend.

## Scripts

- `npm run dev` – inicia o Vite em modo desenvolvimento.
- `npm run build` – gera os artefatos de produção.
- `npm run preview` – pré-visualiza o build gerado.
- `npm run lint` – executa a checagem de lint.

## Fluxo principal

1. Login simples usando token armazenado no `localStorage`.
2. Página de módulos com acesso ao coletor de leads.
3. Coletor de leads integra com o backend para iniciar buscas, acompanhar progresso via SSE e exportar dados.

## Estrutura de pastas (resumo)

```
src/
 ├─ pages/
 │   ├─ Login.tsx
 │   ├─ Modules.tsx
 │   └─ LeadsCollector.tsx
 ├─ utils/
 │   └─ supabase.ts
 ├─ api.ts
 └─ App.tsx
```

## Executando em desenvolvimento

```bash
npm run dev
```

O frontend ficará acessível em `http://localhost:5173` (ou porta indicada pelo Vite).

## Build de produção

```bash
npm run build
npm run preview
```

O comando `preview` ajuda a validar o build antes do deploy.
# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
