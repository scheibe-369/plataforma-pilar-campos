import type { Definicoes, Orcamento, OrcamentoCapitulo, Projeto, PropostaClienteLinha } from '@/shared/api'
import type { Celula, SeparadorExcel } from '@/shared/lib/pilar-utils'
import { formatData, formatPct, hojeLuanda } from '@/shared/lib/format'
import { unidade } from '@/modules/referencias'

export interface CapituloProposta {
  capitulo_id: string
  codigo: string
  nome: string
  ordem: number
  linhas: PropostaClienteLinha[]
  /** Subtotal de venda vindo do backend. */
  subtotal: number
}

/** Agrupa as linhas da versão do cliente por capítulo (só organização, sem cálculo de valores). */
export function agruparPorCapitulo(linhas: PropostaClienteLinha[], subtotais: OrcamentoCapitulo[]): CapituloProposta[] {
  const mapa = new Map<string, CapituloProposta>()
  for (const l of linhas) {
    let c = mapa.get(l.capitulo_id)
    if (!c) {
      c = {
        capitulo_id: l.capitulo_id,
        codigo: l.capitulo_codigo,
        nome: l.capitulo_nome,
        ordem: l.capitulo_ordem,
        linhas: [],
        subtotal: subtotais.find((s) => s.capitulo_id === l.capitulo_id)?.subtotal_venda ?? 0,
      }
      mapa.set(l.capitulo_id, c)
    }
    c.linhas.push(l)
  }
  return [...mapa.values()].sort((a, b) => a.ordem - b.ordem).map((c) => ({ ...c, linhas: c.linhas.sort((a, b) => a.ordem - b.ordem) }))
}

export function numeroProposta(projeto: Projeto, orc: Orcamento) {
  return `${projeto.codigo}/V${orc.versao}`
}

export function dataProposta(orc: Orcamento) {
  return orc.emitido_em ? formatData(orc.emitido_em) : formatData(hojeLuanda())
}

/** Monta o separador do Excel com os mesmos dados da pré-visualização. */
export function separadorExcel({
  projeto,
  orc,
  definicoes,
  capitulos,
  soTotais,
}: {
  projeto: Projeto
  orc: Orcamento
  definicoes: Definicoes | null
  capitulos: CapituloProposta[]
  soTotais: boolean
}): SeparadorExcel {
  const L: Celula[][] = []
  if (definicoes) {
    L.push([definicoes.empresa_nome])
    L.push([`NIF ${definicoes.empresa_nif}`])
    L.push([definicoes.empresa_morada])
    L.push([definicoes.empresa_contactos])
    L.push([])
  }
  L.push(['Proposta', numeroProposta(projeto, orc)])
  L.push(['Data', dataProposta(orc)])
  L.push(['Cliente', projeto.cliente_nome])
  if (projeto.cliente_contacto) L.push(['Contacto', projeto.cliente_contacto])
  L.push(['Projeto', `${projeto.nome} (${projeto.codigo})`])
  L.push([])
  L.push(soTotais ? ['Capítulo', '', '', '', 'Total (Kz)'] : ['Descrição', 'Un.', 'Quantidade', 'Preço unitário (Kz)', 'Total (Kz)'])
  for (const c of capitulos) {
    if (soTotais) {
      L.push([`${c.codigo} ${c.nome}`, null, null, null, c.subtotal])
      continue
    }
    L.push([`${c.codigo} ${c.nome}`])
    for (const l of c.linhas) {
      L.push([`${l.descricao}${l.e_estimativa ? ' (estimativa)' : ''}`, unidade(l.unidade), l.quantidade, l.preco_venda_unit, l.total_venda])
    }
    L.push(['Subtotal do capítulo', null, null, null, c.subtotal])
    L.push([])
  }
  if (orc.total_ocultos_venda > 0) L.push(['Outros encargos', null, null, null, orc.total_ocultos_venda])
  L.push([])
  L.push(['Total sem IVA', null, null, null, orc.total_venda])
  L.push([`IVA (${formatPct(orc.iva_pct)})`, null, null, null, orc.total_iva])
  L.push(['Total com IVA', null, null, null, orc.total_com_iva])
  if (orc.condicoes?.trim()) {
    L.push([])
    L.push(['Condições'])
    for (const linha of orc.condicoes.split('\n').filter((x) => x.trim())) L.push([linha])
  }
  return { nome: `Proposta V${orc.versao}`, linhas: L, larguras: [62, 8, 12, 20, 20] }
}

export function nomeFicheiro(projeto: Projeto, orc: Orcamento, soTotais: boolean) {
  return `Proposta ${projeto.codigo} V${orc.versao}${soTotais ? ' (totais)' : ''}.xlsx`
}
