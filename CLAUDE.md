# CLAUDE.md · Plataforma Pilar Campos (front end)

Cliente: Pilar Campos, Engenharia e Construção (Angola). Fonte da verdade das telas:
`2026-11-26-prd-telas.md` (T1 a T14 + contrato de dados da secção 7). Identidade: `id-visual/`.
Vale junto com o CLAUDE.md global e o da pasta CIPHER.

## Decisões fechadas (26/11/2026)
- **Dados só em mock** por agora. O backend Supabase (Matheus) ainda não existe. Toda a leitura e
  escrita passa por `src/shared/api` (interface `Backend`). Para ligar o Supabase: escrever
  `supabaseBackend` com a mesma interface e trocar a linha em `src/shared/api/index.ts`.
- **Visual profissional com animações** (substitui a regra 2.1 "visual básico" do PRD a pedido do
  usuário). O resto do PRD vale: pt-AO, `1 234 567,89 Kz`, `dd/mm/aaaa` fuso Luanda, sem modo
  escuro, sem telemóvel (não partir em 1024), sem cálculo no front.
- **Crédito** só na tela de login: "Desenvolvido por Method Growth Hub" (methodgrowthhub.com.br).
- Preview: Cloudflare Pages da Growth Hub, projeto `plataforma-pilar-campos` (noindex).

## Stack
Vite 8 + React 19 + TS 5.9 + Tailwind v4 + shadcn/ui (radix-ui, customizado) + React Router 8
(lazy por módulo) + TanStack Query 5 + Motion 14 (`motion/react`) + Phosphor (nomes `*Icon`) +
sonner + dnd-kit + Recharts + pdf-lib + pdfjs-dist 6 + SheetJS (CDN) + idb-keyval.

## Arquitetura (modular-arch)
- `src/components/ui/` primitivas shadcn agnósticas. `src/shared/ui/` componentes agnósticos da casa:
  `Estados` (Vazio, Erro, TabelaEsqueleto), `Tag`, `Numero` (Kz, NumeroAnimado), `EdicaoEmLinha`
  (+ IndicadorGravacao), `Confirmacao`, `PainelLateral`, `Segmentado`, `BarraProgresso`,
  `Paginacao`, `Layout` (CabecalhoPagina, Cartao, CartaoCabecalho, Campo, Pesquisa, Aviso),
  `Seletor`, `ZonaEnvio`, `CartaoTotal`, `CampoData`, `LimparFiltros`, `useIndicador`, `motion.ts`.
- `src/app/`: `paginas.ts` (carregadores dos ecrãs + `precarregarPaginas`, chamado no AppShell),
  `layout/estadoMenu.ts` (menu recolhível: escolha guardada em ecrã largo, sobreposto abaixo de 1280 px).
- `src/shared/lib/`: `format` (formatKz, formatData, formatQtd, formatPct, parseNumero...),
  `erros` (mensagemDeErro, toastErro), `pilar-utils` (dividirPdf, lerFolhaCalculo, gerarExcel,
  descarregarBlob, desenharPaginaPdf, paraCsv).
- `src/modules/<x>/` uma vertical por tela: `pages/`, `components/`, `api.ts`, `hooks/`.
  Módulos transversais: `referencias` (estados e cores fixas do PRD 2.9, capítulos, utilizadores,
  fornecedores, definições), `tarefas` (criar, acompanhar, repetir passo, ProgressoTarefa,
  ObservadorTarefas), `auth`, `projetos` (`useProjetoAtual()` dentro de `/projetos/:id`).
- `src/mock/`: backend de demonstração (db em IndexedDB, vistas, RPCs com os nomes do contrato,
  motor de orçamento/cronograma/compras/quantificação, tarefas com progresso, storage, semente).

## Convenções
- **Chave de consulta**: o primeiro elemento é o nome da tabela ou vista lida
  (`['mapa_linhas', projetoId]`). `src/shared/api/realtime.ts` invalida por Realtime.
- Onde o contrato tem função, usar a função (`backend.rpc`). Escrita direta só onde o PRD permite.
- Estados obrigatórios em toda a lista: a carregar (esqueleto), vazio (texto + próximo passo), erro
  (mensagem + "Tentar de novo"). Confirmação só no irreversível (`Confirmacao`).
- Parâmetros de URL entre telas: ficheiros `?enviar=planta|imagem|listagem_promob|outro`;
  quantificação `?filtro=todas|por_confirmar|estimativas|sem_quantidade`, `?importar=1`, `?quantificar=1`;
  orçamento `?alerta=<AlertaLinha>`; composições `?estado=por_confirmar`;
  preços `?filtro=antigos|sem_preco`, fornecedores `?id=`; definições `/definicoes/<secção>`
  (`empresa|valores|utilizadores|odoo|bc3|ligacoes|demonstracao`; o antigo `#bc3` redireciona).
- Indicador de item ativo (menu, separadores, filtros): `useIndicador`, nunca `layoutId` (salta na
  diagonal quando o conteúdo acima muda). Ao filtrar, nada acima da lista muda de altura.
- Copy em pt-AO (utilizador, ficheiro, orçamentação, equipa, ecrã, palavra-passe, separador,
  eliminar, guardar). **Zero travessões** (— –).
- Imagens: WebP, `loading="lazy"` abaixo da dobra, logótipo do topo eager.

## Comandos
```
npm run dev        # http://localhost:5173
npm run build      # tsc -b + vite build
npm run lint
```
Login de demonstração: botão "Preencher o acesso de demonstração" na tela de entrada.
Repor dados de demonstração: Definições (ou apagar o IndexedDB `keyval-store`).
