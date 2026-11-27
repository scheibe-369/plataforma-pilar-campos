# AI handoff · front-end-sistema-angola (Plataforma Pilar Campos)

## Estado atual
- Última tag: "HANDOFF-pilar-front-20261127-200838-claude"
- Status: concluído
- Resumo: projeto versionado em git e publicado no GitHub (público): https://github.com/scheibe-369/plataforma-pilar-campos

## [HANDOFF · pilar-front · 2026-11-27T20:08:38-03:00 · claude]
Status: concluído
Objetivo: criar o repositório do projeto e publicá-lo como público.
Feito:
- `git init` (branch `main`), primeiro commit com todo o código, PRD, identidade visual e `tasks/`.
- Repositório público `scheibe-369/plataforma-pilar-campos` criado e com push.
- `.gitignore` passa a ignorar `.playwright-mcp/` (screenshots de teste), `.claude/` e `*.db` (Thumbs).
- `README.md` curto (estado, stack, comandos).
Próximo passo:
- Nada pendente. Commits e pushes seguintes continuam a exigir pedido explícito do usuário.
Arquivos tocados: `.gitignore`, `README.md`, `tasks/ai-handoff.md`.
Decisões/contexto: o Pages `plataforma-pilar-campos` continua com deploy manual por wrangler (não ligado ao repo).
Tag: "HANDOFF-pilar-front-20261127-200838-claude"

## [HANDOFF · pilar-front · 2026-11-26T23:35:56-03:00 · claude]
Status: concluído
Objetivo: aplicar o feedback do usuário (lentidão ao mudar de ecrã, menu recolhível, Definições num rolar enorme, glitch ao filtrar Composições).
Feito:
- `src/app/paginas.ts`: carregadores dos ecrãs e pré-carregamento em segundo plano depois de entrar; latência do mock 40 a 120 ms. 1.ª visita: 6 a 214 ms (antes 600 a 1000 ms + dados).
- Menu recolhível (`layout/estadoMenu.ts`, botão na borda, Ctrl+B, escolha guardada; abaixo de 1280 px abre por cima).
- `useIndicador` substitui `layoutId` no menu, separadores do projeto, Segmentado e Definições.
- Definições em `/definicoes/:seccao`, navegação fixa, aviso "Sair sem guardar?" (Empresa e Valores).
- Composições: aviso estável, lista troca em fade; `LimparFiltros` com lugar reservado nas 4 barras de filtros; `scrollbar-gutter: stable`.
Próximo passo:
- Nada pendente desta ronda. Supabase real quando o backend do Matheus existir (ver entrada anterior).
Arquivos tocados: `src/app/{paginas.ts,router.tsx,layout/*}`, `src/shared/ui/{useIndicador.ts,LimparFiltros.tsx,Segmentado.tsx}`, `src/modules/{definicoes,composicoes,projetos,precos,fornecedores}`, `src/mock/index.ts`, `src/styles/global.css`, `CLAUDE.md`, `tasks/`.
Decisões/contexto: indicadores nunca com `layoutId`; ao filtrar nada acima da lista muda de altura (ver `tasks/lessons.md`).
Tag: "HANDOFF-pilar-front-20261126-233556-claude"

## [HANDOFF · pilar-front · 2026-11-27T00:05:00-03:00 · claude]
Status: concluído
Objetivo: front completo das 14 telas do PRD, com mock no lugar do Supabase.
Feito:
- T5 a T14 implementadas (módulos ficheiros, quantificacao, orcamento, proposta, cronograma, compras, precos, composicoes, fornecedores, definicoes).
- Ecrã de arranque, barra de progresso de navegação, menu compacto abaixo de 1280 px.
- Verificação visual e de fluxo no build de produção; publicado em https://plataforma-pilar-campos.pages.dev (Pages da Growth Hub).
Próximo passo:
- Quando o backend do Matheus existir: escrever `supabaseBackend` com a interface de `src/shared/api/backend.ts` e trocar em `src/shared/api/index.ts`.
- Opcional: mover o hook `useGeracao` (duplicado em cronograma e compras) para `modules/tarefas`.
Arquivos tocados: `src/`, `index.html`, `CLAUDE.md`, `tasks/`.
Decisões/contexto: ver `CLAUDE.md`. Deploy: `npx wrangler pages deploy dist --project-name=plataforma-pilar-campos --branch=main --commit-dirty=true` (token DEPLOY).
Tag: "HANDOFF-pilar-front-20261127-000500-claude"

## [HANDOFF · pilar-front · 2026-11-26T23:15:00-03:00 · claude]
Status: em andamento
Objetivo: front completo das 14 telas do PRD, com mock no lugar do Supabase.
Feito:
- Scaffold Vite/React/TS/Tailwind v4/shadcn customizado com a identidade (sálvia, bronze, grafite, Montserrat + Geist).
- Backend de demonstração em `src/mock` com todas as RPCs do contrato, vistas, tarefas com progresso, storage e semente de 8 projetos.
- UI partilhada em `src/shared/ui`, módulos `auth`, `referencias`, `tarefas`, `projetos` (T1 a T4) validados no navegador.
Próximo passo:
- Implementar T5/T6 (ficheiros, quantificação), T7/T8 (orçamento, proposta), T11/T12 (preços, composições), T9/T10/T13/T14.
- Verificação visual em 1440 e 1024, lint, build, deploy em plataforma-pilar-campos.pages.dev.
Arquivos tocados: todo o `src/`, `CLAUDE.md`, `tasks/`.
Decisões/contexto: ver `CLAUDE.md` (decisões fechadas e convenções de chaves e parâmetros de URL).
Tag: "HANDOFF-pilar-front-20261126-231500-claude"
