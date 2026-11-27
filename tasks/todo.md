# Plataforma Pilar Campos · front end

Plano aprovado em 26/11/2026. Fonte: `2026-11-26-prd-telas.md` + `id-visual/`.
Decisões: dados só em mock (interface pronta para Supabase), crédito "Desenvolvido por Method Growth Hub" no login.

## Fase 0 · Fundação
- [x] Scaffold Vite + React + TS + Tailwind v4 + shadcn customizado
- [x] Assets da marca em WebP (logo, logo branco, símbolo, favicon, curva SVG)
- [x] Tokens, fontes (Montserrat + Geist), motion base
- [x] shared/lib (format Kz e datas, cn, pilar-utils)
- [x] shared/ui (DataState, Tag, Money, InlineEditCell, ConfirmDialog, SidePanel, KpiCard, PageHeader)
- [x] shared/api/backend (interface) + mock (store, seed, rpc, tarefas, storage)
- [x] AppShell, router, guarda de sessão, transições de rota
- [x] CLAUDE.md do projeto, lessons.md, ai-handoff.md

## Fase 1
- [x] T1 Entrar + definir palavra-passe
- [x] T14 Definições (empresa, valores, utilizadores, Odoo, BC3, ligações)
- [x] T11 Base de preços (lista + detalhe)

## Fase 2
- [x] T2 Projetos
- [x] T3 Novo projeto
- [x] Layout do projeto (cabeçalho, separadores, tarefa em curso)
- [x] T4 Resumo
- [x] T5 Ficheiros
- [x] T6 Quantificação

## Fase 3
- [x] T12 Composições
- [x] T7 Orçamento
- [x] T8 Proposta

## Fase 4
- [x] T10 Compras
- [x] T13 Fornecedores
- [x] T9 Cronograma

## Fase 5 · Acabamento
- [x] Passe de motion e estados
- [x] Verificação 1440 e 1024, consola limpa, fluxo ponta a ponta
- [x] Zero travessão, lint, build
- [x] Deploy pages.dev validado

## Revisão (27/11/2026)
- 14 telas do PRD implementadas (T1 a T14) sobre o backend de demonstração, com os nomes exatos do contrato.
- Verificado no navegador em 1440 e 1024: login, lista, novo projeto, resumo, ficheiros (miniaturas pdf.js), quantificação
  (repetir folha falhada), orçamento (painel da linha, recalcular), proposta (ecrã e impressão), cronograma (Gantt),
  compras, preços, composições (confirmar IA), fornecedores, definições.
- Fluxo ponta a ponta confirmado: confirmar composição IA → orçamento fica desatualizado → recalcular → alerta baixa
  de 4 para 3 e o contador do menu atualiza por Realtime.
- `tsc` 0 erros, ESLint limpo, zero travessões, build OK. Pré-visualização: https://plataforma-pilar-campos.pages.dev
- Falta (fora do escopo pedido): adaptador Supabase real quando o backend existir.

## Ronda 2 · Feedback do usuário (26/11/2026)
Medição no site publicado: 1.ª visita a cada separador fica ~0,7 s parada (pedaço lazy a descarregar),
depois esqueleto com 140 a 360 ms de latência simulada por pedido. Glitch das Composições: o aviso
some, a barra de filtros sobe 91 px e o indicador `layoutId` atravessa na diagonal.
- [x] Velocidade: pré-carregar o código de todos os ecrãs em segundo plano após entrar; baixar a latência do mock
- [x] Barra lateral recolhível (botão + Ctrl+B, preferência guardada; abaixo de 1280 px abre por cima)
- [x] Definições: uma secção por ecrã (`/definicoes/:seccao`), navegação lateral fixa, aviso ao sair com alterações por guardar
- [x] Composições: indicador do filtro segmentado relativo ao grupo (corrige todos os Segmentado), aviso estável, troca da lista em fade
- [x] Barras de filtros: lugar do "limpar filtros" sempre reservado; `scrollbar-gutter: stable` (sem deslize lateral)
- [x] Lint, build, verificação no navegador, deploy

### Revisão da ronda 2
- Primeira visita a cada ecrã no site publicado: 6 a 214 ms já com dados (antes 600 a 1000 ms parado + dados).
- Composições: tabela fica no mesmo y ao alternar Todas / Por confirmar / Confirmadas em 1440, 1366, 1280 e 1024;
  o indicador desliza só na horizontal.
- Menu: recolhe e expande com o botão da borda e Ctrl+B (escolha guardada); em 1024 abre por cima, fecha ao navegar e com Esc.
- Definições: `/definicoes` abre Empresa, `#bc3` antigo redireciona para `/definicoes/bc3`, navegação fixa ao rolar,
  aviso "Sair sem guardar?" com alterações por guardar (cancelar mantém o texto).
- `tsc` e ESLint limpos, zero travessões, consola sem erros nem avisos.
