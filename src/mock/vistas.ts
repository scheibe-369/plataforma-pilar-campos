import type {
  ArtigoPrecoAtual,
  ComposicaoResumo,
  FornecedorResumo,
  NomeVista,
  ProjetoPendencias,
  ProjetoResumo,
  PropostaClienteLinha,
  Vistas,
} from '@/shared/api/contract'
import { bd, porId, versaoBd } from './db'
import { composicaoResumo } from './motor/composicoes'
import { orcamentosDoProjeto, rascunhoDoProjeto } from './motor/orcamento'
import { artigoComPreco, precoAtual } from './motor/precos'

/** Vistas só de leitura (PRD 7.2), calculadas a partir das tabelas. */

const cache = new Map<NomeVista, { versao: number; linhas: unknown[] }>()

function comCache<V extends NomeVista>(nome: V, calcular: () => Vistas[V][]): Vistas[V][] {
  const c = cache.get(nome)
  if (c && c.versao === versaoBd) return c.linhas as Vistas[V][]
  const linhas = calcular()
  cache.set(nome, { versao: versaoBd, linhas })
  return linhas
}

function projetosResumo(): ProjetoResumo[] {
  return bd.projetos.map((p) => {
    const recente = orcamentosDoProjeto(p.id)[0]
    return { ...p, total_com_iva: recente?.total_com_iva ?? null, versao_atual: recente?.versao ?? null }
  })
}

function pendencias(): ProjetoPendencias[] {
  return bd.projetos.map((p) => {
    const mapa = bd.mapa_linhas.filter((l) => l.projeto_id === p.id)
    const orc = rascunhoDoProjeto(p.id) ?? orcamentosDoProjeto(p.id)[0]
    const linhas = orc ? bd.orcamento_linhas.filter((l) => l.orcamento_id === orc.id) : []
    const ids = new Set(linhas.map((l) => l.id))
    const comps = orc ? bd.orcamento_linha_componentes.filter((c) => ids.has(c.orcamento_linha_id)) : []
    const artigosSemPreco = new Set(comps.filter((c) => c.alertas.includes('sem_preco')).map((c) => c.artigo_id))
    const precosAntigos = new Set(comps.filter((c) => c.alertas.includes('preco_antigo')).map((c) => c.artigo_id))
    const compsPorConfirmar = new Set(
      linhas.filter((l) => l.alertas.includes('composicao_por_confirmar')).map((l) => l.composicao_id),
    )
    return {
      projeto_id: p.id,
      linhas_por_confirmar: mapa.filter((l) => l.estado !== 'confirmada').length,
      linhas_sem_quantidade: mapa.filter((l) => l.quantidade === null).length,
      linhas_sem_composicao: linhas.filter((l) => l.alertas.includes('sem_composicao')).length,
      artigos_sem_preco: artigosSemPreco.size,
      composicoes_por_confirmar: compsPorConfirmar.size,
      precos_antigos: precosAntigos.size,
    }
  })
}

function artigos(): ArtigoPrecoAtual[] {
  return bd.artigos.map(artigoComPreco)
}

function composicoes(): ComposicaoResumo[] {
  return bd.composicoes.map((c) => composicaoResumo(c.id)!).filter(Boolean)
}

function fornecedores(): FornecedorResumo[] {
  const contagem = new Map<string, number>()
  for (const a of bd.artigos) {
    if (!a.ativo) continue
    const pa = precoAtual(a.id)
    const f = pa.preco?.fornecedor_id
    if (f) contagem.set(f, (contagem.get(f) ?? 0) + 1)
  }
  const ultima = new Map<string, string>()
  for (const p of bd.precos) {
    if (p.fonte !== 'odoo_compra' || !p.fornecedor_id) continue
    const atual = ultima.get(p.fornecedor_id)
    if (!atual || p.data_preco > atual) ultima.set(p.fornecedor_id, p.data_preco)
  }
  return bd.fornecedores.map((f) => ({
    ...f,
    n_artigos_com_preco: contagem.get(f.id) ?? 0,
    ultima_compra: ultima.get(f.id) ?? null,
  }))
}

function propostaCliente(): PropostaClienteLinha[] {
  const ocultos = new Set(bd.orcamento_capitulos.filter((c) => c.oculto_cliente).map((c) => `${c.orcamento_id}:${c.capitulo_id}`))
  return bd.orcamento_linhas
    .filter((l) => !ocultos.has(`${l.orcamento_id}:${l.capitulo_id}`))
    .map((l) => {
      const cap = porId('capitulos', l.capitulo_id)
      return {
        orcamento_id: l.orcamento_id,
        capitulo_id: l.capitulo_id,
        capitulo_codigo: cap?.codigo ?? '',
        capitulo_nome: cap?.nome ?? '',
        capitulo_ordem: cap?.ordem ?? 0,
        ordem: l.ordem,
        descricao: l.descricao,
        unidade: l.unidade,
        quantidade: l.quantidade,
        preco_venda_unit: l.preco_venda_unit,
        total_venda: l.total_venda,
        e_estimativa: l.e_estimativa,
      }
    })
}

export function linhasDaVista<V extends NomeVista>(nome: V): Vistas[V][] {
  switch (nome) {
    case 'projetos_resumo':
      return comCache('projetos_resumo', projetosResumo) as Vistas[V][]
    case 'projeto_pendencias':
      return comCache('projeto_pendencias', pendencias) as Vistas[V][]
    case 'artigos_preco_atual':
      return comCache('artigos_preco_atual', artigos) as Vistas[V][]
    case 'composicoes_resumo':
      return comCache('composicoes_resumo', composicoes) as Vistas[V][]
    case 'fornecedores_resumo':
      return comCache('fornecedores_resumo', fornecedores) as Vistas[V][]
    case 'proposta_cliente':
      return comCache('proposta_cliente', propostaCliente) as Vistas[V][]
    default:
      return []
  }
}

export const VISTAS: NomeVista[] = [
  'projetos_resumo',
  'projeto_pendencias',
  'artigos_preco_atual',
  'composicoes_resumo',
  'fornecedores_resumo',
  'proposta_cliente',
]
