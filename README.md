# Plataforma Pilar Campos (front end)

Plataforma de orçamentação e gestão de obra da Pilar Campos, Engenharia e Construção (Angola).
As telas seguem o PRD em `2026-11-26-prd-telas.md` (T1 a T14) e a identidade em `id-visual/`.

Preview: https://plataforma-pilar-campos.pages.dev

## Estado

Os dados correm num backend de demonstração (`src/mock`, guardado em IndexedDB). Toda a leitura e
escrita passa pela interface `Backend` em `src/shared/api`; para ligar o Supabase basta escrever um
`supabaseBackend` com a mesma interface e trocá-lo em `src/shared/api/index.ts`.

## Stack

Vite + React 19 + TypeScript + Tailwind v4 + shadcn/ui + React Router + TanStack Query + Motion.

## Comandos

```
npm install
npm run dev      # http://localhost:5173
npm run build
npm run lint
```

Login de demonstração: botão "Preencher o acesso de demonstração" na tela de entrada.

Desenvolvido por [Method Growth Hub](https://methodgrowthhub.com.br).
