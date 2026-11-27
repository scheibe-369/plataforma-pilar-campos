/**
 * Carregadores dos ecrãs: um pedaço de código por ecrã, para a primeira abertura ser leve.
 * Depois de entrar, `precarregarPaginas` descarrega todos em segundo plano: sem isso, a primeira
 * visita a cada separador ficava ~0,7 s parada à espera do código.
 */
export const paginas = {
  projetos: () => import('@/modules/projetos/pages/ProjetosPage'),
  novoProjeto: () => import('@/modules/projetos/pages/NovoProjetoPage'),
  projeto: () => import('@/modules/projetos/pages/ProjetoLayout'),
  resumo: () => import('@/modules/projetos/pages/ResumoPage'),
  ficheiros: () => import('@/modules/ficheiros/pages/FicheirosPage'),
  quantificacao: () => import('@/modules/quantificacao/pages/QuantificacaoPage'),
  orcamento: () => import('@/modules/orcamento/pages/OrcamentoPage'),
  proposta: () => import('@/modules/proposta/pages/PropostaPage'),
  cronograma: () => import('@/modules/cronograma/pages/CronogramaPage'),
  compras: () => import('@/modules/compras/pages/ComprasPage'),
  precos: () => import('@/modules/precos/pages/PrecosPage'),
  composicoes: () => import('@/modules/composicoes/pages/ComposicoesPage'),
  composicao: () => import('@/modules/composicoes/pages/ComposicaoEditorPage'),
  fornecedores: () => import('@/modules/fornecedores/pages/FornecedoresPage'),
  definicoes: () => import('@/modules/definicoes/pages/DefinicoesPage'),
  // O histórico de preços traz a biblioteca de gráficos (a maior): fica por último.
  artigo: () => import('@/modules/precos/pages/ArtigoPage'),
}

let feito = false

/** Descarrega o código de todos os ecrãs quando o navegador estiver livre (uma vez por sessão). */
export function precarregarPaginas() {
  if (feito) return () => {}
  const tarefa = () => {
    feito = true
    for (const carregar of Object.values(paginas)) {
      // Uma falha aqui não interessa: a navegação volta a pedir o pedaço.
      carregar().catch(() => {})
    }
  }
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(tarefa, { timeout: 2000 })
    return () => window.cancelIdleCallback(id)
  }
  const id = setTimeout(tarefa, 800)
  return () => clearTimeout(id)
}
