import type { QueryClient } from '@tanstack/react-query'
import type { NomeRelacao, NomeTabela } from './contract'
import type { Backend } from './backend'

/**
 * Convenção das chaves de consulta: o primeiro elemento é sempre o nome da tabela
 * ou vista lida (ex.: `['mapa_linhas', projetoId]`, `['artigos_preco_atual', filtros]`).
 *
 * Esta ponte escuta o Realtime de cada tabela e invalida as consultas afetadas,
 * agrupando as mudanças (uma tarefa grava dezenas de linhas seguidas).
 */
const AFETA: Record<NomeTabela, NomeRelacao[]> = {
  projetos: ['projetos', 'projetos_resumo', 'projeto_pendencias'],
  ficheiros: ['ficheiros'],
  ficheiro_folhas: ['ficheiro_folhas', 'ficheiros'],
  capitulos: ['capitulos'],
  mapa_linhas: ['mapa_linhas', 'projeto_pendencias'],
  artigos: ['artigos', 'artigos_preco_atual', 'composicoes_resumo', 'composicao_linhas'],
  precos: ['precos', 'artigos_preco_atual', 'composicoes_resumo', 'fornecedores_resumo'],
  fornecedores: ['fornecedores', 'fornecedores_resumo', 'artigos_preco_atual', 'compras_linhas'],
  stock: ['stock', 'compras_linhas'],
  composicoes: ['composicoes', 'composicoes_resumo'],
  composicao_linhas: ['composicao_linhas', 'composicoes_resumo'],
  orcamentos: ['orcamentos', 'orcamento_linhas', 'orcamento_capitulos', 'proposta_cliente', 'projetos_resumo', 'projeto_pendencias', 'composicoes_resumo'],
  orcamento_capitulos: ['orcamento_capitulos', 'proposta_cliente'],
  orcamento_linhas: ['orcamento_linhas', 'proposta_cliente', 'projeto_pendencias'],
  orcamento_linha_componentes: ['orcamento_linha_componentes'],
  propostas: ['propostas'],
  cronograma_atividades: ['cronograma_atividades'],
  cronograma_atividade_linhas: ['cronograma_atividades'],
  compras_linhas: ['compras_linhas'],
  tarefas: ['tarefas'],
  tarefa_passos: ['tarefa_passos'],
  sincronizacoes: ['sincronizacoes'],
  ligacoes_propostas: ['ligacoes_propostas', 'artigos_preco_atual'],
  utilizadores: ['utilizadores'],
  definicoes: ['definicoes'],
}

export function ligarRealtime(backend: Backend, qc: QueryClient): () => void {
  const pendentes = new Set<string>()
  let temporizador: ReturnType<typeof setTimeout> | undefined

  const despejar = () => {
    const alvo = new Set(pendentes)
    pendentes.clear()
    void qc.invalidateQueries({ predicate: (q) => alvo.has(String(q.queryKey[0])) })
  }

  const cancelamentos = (Object.keys(AFETA) as NomeTabela[]).map((t) =>
    backend.subscrever(t, null, () => {
      AFETA[t].forEach((r) => pendentes.add(r))
      clearTimeout(temporizador)
      temporizador = setTimeout(despejar, 160)
    }),
  )
  return () => {
    clearTimeout(temporizador)
    cancelamentos.forEach((c) => c())
  }
}
