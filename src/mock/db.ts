import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval'
import type { NomeTabela, Tabelas, Uuid } from '@/shared/api/contract'

/**
 * Base de dados em memória do modo de demonstração.
 * Persiste no IndexedDB (o volume ultrapassa o localStorage) e emite eventos de
 * mudança por tabela, que fazem o papel do Realtime do Supabase.
 */

const CHAVE = 'pilar-campos-demo-v1'

export type Bd = { [T in NomeTabela]: Tabelas[T][] }

export const TABELAS: NomeTabela[] = [
  'projetos',
  'ficheiros',
  'ficheiro_folhas',
  'capitulos',
  'mapa_linhas',
  'artigos',
  'precos',
  'fornecedores',
  'stock',
  'composicoes',
  'composicao_linhas',
  'orcamentos',
  'orcamento_capitulos',
  'orcamento_linhas',
  'orcamento_linha_componentes',
  'propostas',
  'cronograma_atividades',
  'cronograma_atividade_linhas',
  'compras_linhas',
  'tarefas',
  'tarefa_passos',
  'sincronizacoes',
  'ligacoes_propostas',
  'utilizadores',
  'definicoes',
]

export function bdVazia(): Bd {
  return Object.fromEntries(TABELAS.map((t) => [t, []])) as unknown as Bd
}

export let bd: Bd = bdVazia()

/* ───────── Índices por id (reconstruídos sob demanda) ───────── */

const indices = new Map<NomeTabela, Map<Uuid, unknown>>()

function indice<T extends NomeTabela>(t: T): Map<Uuid, Tabelas[T]> {
  let ix = indices.get(t) as Map<Uuid, Tabelas[T]> | undefined
  if (!ix) {
    ix = new Map(bd[t].map((r) => [(r as { id: Uuid }).id, r]))
    indices.set(t, ix as Map<Uuid, unknown>)
  }
  return ix
}

export function porId<T extends NomeTabela>(t: T, id: Uuid | null | undefined): Tabelas[T] | undefined {
  if (!id) return undefined
  return indice(t).get(id)
}

/* ───────── Eventos (Realtime falso) ───────── */

type Evento = { tabela: NomeTabela; tipo: 'INSERT' | 'UPDATE' | 'DELETE'; linha: unknown }
type Ouvinte = (e: Evento) => void
const ouvintes = new Set<Ouvinte>()

export function ouvir(cb: Ouvinte): () => void {
  ouvintes.add(cb)
  return () => ouvintes.delete(cb)
}

/** Contador de escritas: as vistas calculadas usam-no como chave de cache. */
export let versaoBd = 0

function emitir(e: Evento) {
  versaoBd++
  // Entrega assíncrona, como uma mensagem de Realtime.
  queueMicrotask(() => ouvintes.forEach((o) => o(e)))
}

/* ───────── Utilitários ───────── */

export function uid(): Uuid {
  return crypto.randomUUID()
}

export function agora(): string {
  return new Date().toISOString()
}

/* ───────── Escrita ───────── */

export function inserirLinha<T extends NomeTabela>(t: T, valores: Partial<Tabelas[T]>): Tabelas[T] {
  const ts = agora()
  const linha = { id: uid(), criado_em: ts, atualizado_em: ts, ...valores } as Tabelas[T]
  bd[t].push(linha)
  indice(t).set((linha as { id: Uuid }).id, linha)
  emitir({ tabela: t, tipo: 'INSERT', linha })
  agendarGravacao()
  return linha
}

export function atualizarLinha<T extends NomeTabela>(t: T, id: Uuid, alteracoes: Partial<Tabelas[T]>): Tabelas[T] | undefined {
  const atual = porId(t, id)
  if (!atual) return undefined
  Object.assign(atual as object, alteracoes, { atualizado_em: agora() })
  emitir({ tabela: t, tipo: 'UPDATE', linha: atual })
  agendarGravacao()
  return atual
}

export function eliminarLinhas<T extends NomeTabela>(t: T, predicado: (r: Tabelas[T]) => boolean): number {
  const antes = bd[t].length
  const removidas: Tabelas[T][] = []
  bd[t] = bd[t].filter((r) => {
    if (predicado(r)) {
      removidas.push(r)
      return false
    }
    return true
  }) as Bd[T]
  if (removidas.length) {
    const ix = indice(t)
    removidas.forEach((r) => {
      ix.delete((r as { id: Uuid }).id)
      emitir({ tabela: t, tipo: 'DELETE', linha: r })
    })
    agendarGravacao()
  }
  return antes - bd[t].length
}

/* ───────── Persistência ───────── */

let temporizador: ReturnType<typeof setTimeout> | undefined
let gravacaoSuspensa = false

export function agendarGravacao() {
  if (gravacaoSuspensa) return
  clearTimeout(temporizador)
  temporizador = setTimeout(() => {
    void idbSet(CHAVE, bd).catch(() => {
      /* sem IndexedDB (janela privada): os dados vivem só nesta sessão */
    })
  }, 400)
}

/** Executa escritas em massa sem gravar a cada linha (usado pela semente). */
export function emLote(fn: () => void) {
  gravacaoSuspensa = true
  try {
    fn()
  } finally {
    gravacaoSuspensa = false
    agendarGravacao()
  }
}

export async function carregarBd(semear: () => Bd): Promise<void> {
  let guardada: Bd | undefined
  try {
    guardada = await idbGet<Bd>(CHAVE)
  } catch {
    guardada = undefined
  }
  if (guardada && TABELAS.every((t) => Array.isArray(guardada![t]))) {
    bd = guardada
  } else {
    bd = semear()
    agendarGravacao()
  }
  indices.clear()
}

export async function reporDemonstracao(semear: () => Bd): Promise<void> {
  try {
    await idbDel(CHAVE)
  } catch {
    /* ignora */
  }
  bd = semear()
  indices.clear()
  agendarGravacao()
}

/** Substitui a base atual (usado pela semente, que constrói sobre `bd`). */
export function definirBd(nova: Bd) {
  bd = nova
  indices.clear()
}
