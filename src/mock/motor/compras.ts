import { ErroBackend, type ComprasLinha, type Uuid } from '@/shared/api/contract'
import { atualizarLinha, bd, eliminarLinhas, inserirLinha, porId } from '../db'
import { arred } from './composicoes'
import { atividadesDoProjeto, dataLimite } from './cronograma'
import { emitidoMaisRecente, orcamentoDeReferencia } from './orcamento'
import { precoAtual } from './precos'

function stockDisponivel(artigoId: Uuid): number {
  const armazens = new Set(bd.definicoes[0]?.armazens_stock ?? [])
  return bd.stock.filter((s) => s.artigo_id === artigoId && (!armazens.size || armazens.has(s.armazem))).reduce((t, s) => t + s.quantidade, 0)
}

/** Recalcula stock abatido, quantidade a comprar (se não foi forçada), preço, total e data limite. */
export function calcularLinhaCompra(l: ComprasLinha, quantidadeForcada?: number): Partial<ComprasLinha> {
  const art = porId('artigos', l.artigo_id)
  const fator = art?.fator_compra && art.fator_compra > 0 ? art.fator_compra : 1
  const stock = l.abater_stock ? Math.min(stockDisponivel(l.artigo_id), l.quantidade_necessaria) : 0
  const falta = Math.max(0, l.quantidade_necessaria - stock)
  const comprar = quantidadeForcada ?? Math.ceil(arred(falta / fator, 4))
  const pa = precoAtual(l.artigo_id)
  const precoUnit = arred((pa.valor ?? 0) * fator)
  return {
    stock_abatido: arred(stock, 3),
    quantidade_comprar: comprar,
    unidade_compra: art?.unidade_compra ?? l.unidade,
    preco_unit: precoUnit,
    total: arred(precoUnit * comprar),
    data_limite: dataLimite(l.atividade_id, l.fornecedor_id),
  }
}

export function gerarCompras(projetoId: Uuid) {
  const orc = orcamentoDeReferencia(projetoId)
  if (!orc) throw new ErroBackend('sem_orcamento', 'Ainda não há orçamento neste projeto. Orçamente antes de gerar a lista de compras.')
  eliminarLinhas('compras_linhas', (c) => c.projeto_id === projetoId)

  const ativPorCapitulo = new Map<Uuid, Uuid>()
  const ativs = atividadesDoProjeto(projetoId)
  for (const al of bd.cronograma_atividade_linhas) {
    const at = ativs.find((a) => a.id === al.atividade_id)
    const ol = porId('orcamento_linhas', al.orcamento_linha_id)
    if (at && ol && !ativPorCapitulo.has(ol.capitulo_id)) ativPorCapitulo.set(ol.capitulo_id, at.id)
  }
  const ativPorNome = new Map(ativs.map((a) => [a.nome, a.id]))

  const agregados = new Map<Uuid, { qtd: number; unidade: string; capitulo: Uuid; ordemCap: number }>()
  for (const l of bd.orcamento_linhas.filter((x) => x.orcamento_id === orc.id)) {
    const cap = porId('capitulos', l.capitulo_id)
    for (const c of bd.orcamento_linha_componentes.filter((x) => x.orcamento_linha_id === l.id)) {
      if (!c.artigo_id || c.tipo !== 'material') continue
      const ag = agregados.get(c.artigo_id)
      const q = c.rendimento * l.quantidade
      if (ag) {
        ag.qtd += q
        if ((cap?.ordem ?? 999) < ag.ordemCap) {
          ag.capitulo = l.capitulo_id
          ag.ordemCap = cap?.ordem ?? 999
        }
      } else agregados.set(c.artigo_id, { qtd: q, unidade: c.unidade, capitulo: l.capitulo_id, ordemCap: cap?.ordem ?? 999 })
    }
  }

  const provisorio = orc.estado !== 'emitido' || emitidoMaisRecente(projetoId)?.id !== orc.id
  for (const [artigoId, ag] of agregados) {
    const pa = precoAtual(artigoId)
    const capNome = porId('capitulos', ag.capitulo)?.nome ?? ''
    const base = inserirLinha('compras_linhas', {
      projeto_id: projetoId,
      orcamento_id: orc.id,
      artigo_id: artigoId,
      quantidade_necessaria: arred(ag.qtd, 3),
      unidade: ag.unidade,
      abater_stock: true,
      stock_abatido: 0,
      quantidade_comprar: 0,
      unidade_compra: ag.unidade,
      fornecedor_id: pa.preco?.fornecedor_id ?? null,
      preco_unit: 0,
      total: 0,
      atividade_id: ativPorCapitulo.get(ag.capitulo) ?? ativPorNome.get(capNome) ?? null,
      data_limite: null,
      provisorio,
    })
    atualizarLinha('compras_linhas', base.id, calcularLinhaCompra(base))
  }
}

export function atualizarCompraLinha(
  linhaId: Uuid,
  alt: { fornecedor_id?: Uuid | null; quantidade_comprar?: number; abater_stock?: boolean },
): ComprasLinha {
  const l = porId('compras_linhas', linhaId)
  if (!l) throw new ErroBackend('nao_encontrado', 'Linha de compras não encontrada.')
  if (alt.fornecedor_id !== undefined) l.fornecedor_id = alt.fornecedor_id
  if (alt.abater_stock !== undefined) l.abater_stock = alt.abater_stock
  if (alt.quantidade_comprar !== undefined && (alt.quantidade_comprar < 0 || !Number.isFinite(alt.quantidade_comprar)))
    throw new ErroBackend('quantidade_invalida', 'A quantidade a comprar tem de ser um número positivo.')
  const calc = calcularLinhaCompra(l, alt.quantidade_comprar)
  return atualizarLinha('compras_linhas', linhaId, {
    fornecedor_id: l.fornecedor_id,
    abater_stock: l.abater_stock,
    ...calc,
  })!
}
