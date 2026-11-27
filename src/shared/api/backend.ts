import type {
  Balde,
  EdgeFunctions,
  Linha,
  NomeRelacao,
  NomeRpc,
  NomeTabela,
  Rpcs,
  Tabelas,
  Uuid,
} from './contract'

/**
 * Interface única de acesso a dados.
 * As telas nunca falam com o backend direto: usam `modules/<x>/api`, que usa isto.
 * Hoje a implementação é o mock (`src/mock`). Para ligar ao Supabase, escreve-se
 * `supabaseBackend` com esta mesma interface (from/rpc/channel/storage) e troca-se
 * a linha em `src/shared/api/index.ts`. Nenhuma tela muda.
 */

export type Operador = 'eq' | 'neq' | 'in' | 'is' | 'gt' | 'gte' | 'lt' | 'lte' | 'ilike'
export type Filtro = [coluna: string, operador: Operador, valor: unknown]

export interface Consulta {
  filtros?: Filtro[]
  /** Pesquisa de texto em várias colunas (equivale a `.or('a.ilike.%t%,b.ilike.%t%')`). */
  pesquisa?: { termo: string; colunas: string[] }
  ordem?: { coluna: string; asc?: boolean }[]
  /** Paginação no servidor: [inicio, fim] inclusivo, como `.range()`. */
  intervalo?: [number, number]
}

export interface Resultado<T> {
  linhas: T[]
  total: number
}

export interface Sessao {
  utilizador_id: Uuid
  email: string
  nome: string
}

export type EventoMudanca<T> = { tipo: 'INSERT' | 'UPDATE' | 'DELETE'; linha: T }

export interface Backend {
  /** Indica se é o backend de demonstração (para o aviso discreto no login). */
  readonly demonstracao: boolean
  /** Acesso de demonstração para preencher o login (só no modo de demonstração). */
  readonly acessoDemonstracao: { email: string; palavraPasse: string } | null
  /** Só no modo de demonstração: repõe os dados de origem. */
  reporDemonstracao?: () => Promise<void>

  auth: {
    sessao(): Promise<Sessao | null>
    entrar(email: string, palavraPasse: string): Promise<Sessao>
    sair(): Promise<void>
    recuperarPalavraPasse(email: string): Promise<void>
    definirPalavraPasse(palavraPasse: string): Promise<Sessao>
    aoMudar(cb: (s: Sessao | null) => void): () => void
  }

  selecionar<R extends NomeRelacao>(relacao: R, consulta?: Consulta): Promise<Resultado<Linha<R>>>
  obter<R extends NomeRelacao>(relacao: R, id: Uuid): Promise<Linha<R> | null>
  inserir<T extends NomeTabela>(tabela: T, valores: Partial<Tabelas[T]>): Promise<Tabelas[T]>
  atualizar<T extends NomeTabela>(tabela: T, id: Uuid, alteracoes: Partial<Tabelas[T]>): Promise<Tabelas[T]>
  eliminar<T extends NomeTabela>(tabela: T, id: Uuid): Promise<void>

  rpc<F extends NomeRpc>(funcao: F, params: Rpcs[F]['params']): Promise<Rpcs[F]['result']>
  invocar<F extends keyof EdgeFunctions>(funcao: F, corpo: EdgeFunctions[F]['body']): Promise<EdgeFunctions[F]['result']>

  /** Realtime: escuta mudanças numa tabela, opcionalmente filtradas por coluna = valor. */
  subscrever<T extends NomeTabela>(
    tabela: T,
    filtro: { coluna: string; valor: unknown } | null,
    cb: (evento: EventoMudanca<Tabelas[T]>) => void,
  ): () => void

  storage: {
    enviar(balde: Balde, caminho: string, ficheiro: Blob, onProgresso?: (fracao: number) => void): Promise<void>
    descarregar(balde: Balde, caminho: string): Promise<Blob>
    urlAssinado(balde: Balde, caminho: string): Promise<string>
    remover(balde: Balde, caminhos: string[]): Promise<void>
  }
}
