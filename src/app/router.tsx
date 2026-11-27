import { createBrowserRouter, Navigate } from 'react-router'
import { DefinirPalavraPassePage } from '@/modules/auth/pages/DefinirPalavraPassePage'
import { EntrarPage } from '@/modules/auth/pages/EntrarPage'
import { Arranque } from './Arranque'
import { AppShell } from './layout/AppShell'
import { ErroRota, NaoEncontrado } from './NaoEncontrado'
import { paginas } from './paginas'

/**
 * Rotas (PRD secção 3). Cada módulo carrega só quando é aberto (e em segundo plano depois
 * de entrar, ver `paginas.ts`). Dentro de um projeto, os separadores seguem a ordem do trabalho.
 */
export const router = createBrowserRouter([
  { path: '/entrar', element: <EntrarPage />, errorElement: <ErroRota /> },
  { path: '/definir-palavra-passe', element: <DefinirPalavraPassePage />, errorElement: <ErroRota /> },
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErroRota />,
    HydrateFallback: Arranque,
    children: [
      { index: true, element: <Navigate to="/projetos" replace /> },
      { path: 'projetos', lazy: () => paginas.projetos().then((m) => ({ Component: m.ProjetosPage })) },
      { path: 'projetos/novo', lazy: () => paginas.novoProjeto().then((m) => ({ Component: m.NovoProjetoPage })) },
      {
        path: 'projetos/:id',
        lazy: () => paginas.projeto().then((m) => ({ Component: m.ProjetoLayout })),
        children: [
          { index: true, lazy: () => paginas.resumo().then((m) => ({ Component: m.ResumoPage })) },
          { path: 'ficheiros', lazy: () => paginas.ficheiros().then((m) => ({ Component: m.FicheirosPage })) },
          { path: 'quantificacao', lazy: () => paginas.quantificacao().then((m) => ({ Component: m.QuantificacaoPage })) },
          { path: 'orcamento', lazy: () => paginas.orcamento().then((m) => ({ Component: m.OrcamentoPage })) },
          { path: 'proposta', lazy: () => paginas.proposta().then((m) => ({ Component: m.PropostaPage })) },
          { path: 'cronograma', lazy: () => paginas.cronograma().then((m) => ({ Component: m.CronogramaPage })) },
          { path: 'compras', lazy: () => paginas.compras().then((m) => ({ Component: m.ComprasPage })) },
        ],
      },
      { path: 'precos', lazy: () => paginas.precos().then((m) => ({ Component: m.PrecosPage })) },
      { path: 'precos/:artigoId', lazy: () => paginas.artigo().then((m) => ({ Component: m.ArtigoPage })) },
      { path: 'composicoes', lazy: () => paginas.composicoes().then((m) => ({ Component: m.ComposicoesPage })) },
      { path: 'composicoes/nova', lazy: () => paginas.composicao().then((m) => ({ Component: m.ComposicaoEditorPage })) },
      { path: 'composicoes/:id', lazy: () => paginas.composicao().then((m) => ({ Component: m.ComposicaoEditorPage })) },
      { path: 'fornecedores', lazy: () => paginas.fornecedores().then((m) => ({ Component: m.FornecedoresPage })) },
      { path: 'definicoes/:seccao?', lazy: () => paginas.definicoes().then((m) => ({ Component: m.DefinicoesPage })) },
      { path: '*', element: <NaoEncontrado /> },
    ],
  },
])
