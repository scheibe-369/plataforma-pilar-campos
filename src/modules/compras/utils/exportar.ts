import type { Projeto } from '@/shared/api'
import { formatData, hojeLuanda } from '@/shared/lib/format'
import { descarregarBlob, gerarExcel, type Celula, type SeparadorExcel } from '@/shared/lib/pilar-utils'
import type { GrupoFornecedor } from './grupos'

/** Exportar Excel com um separador por fornecedor (PRD T10). */
export async function exportarCompras(projeto: Projeto, grupos: GrupoFornecedor[], provisorio: boolean) {
  const separadores: SeparadorExcel[] = grupos.map((g) => {
    const f = g.fornecedor
    const cabecalho: Celula[][] = [
      [`Lista de compras · ${projeto.codigo} · ${projeto.nome}`],
      [`Fornecedor: ${f?.nome ?? 'Por definir'}`],
      [f ? [f.email, f.telefone, f.prazo_entrega_dias !== null ? `Entrega em ${f.prazo_entrega_dias} dias` : 'Sem prazo de entrega definido'].filter(Boolean).join(' · ') : ''],
      [`Uso interno. Não enviar ao cliente.${provisorio ? ' Lista provisória.' : ''} Exportado em ${formatData(hojeLuanda())}.`],
      [],
      ['Código', 'Artigo', 'Necessário', 'Unidade', 'Stock abatido', 'A comprar', 'Unidade de compra', 'Preço unit. (Kz)', 'Total (Kz)', 'Data limite'],
    ]
    const linhas: Celula[][] = g.linhas.map(({ linha, artigo }) => [
      artigo?.codigo ?? '',
      artigo?.descricao ?? '',
      linha.quantidade_necessaria,
      linha.unidade,
      linha.stock_abatido,
      linha.quantidade_comprar,
      linha.unidade_compra,
      linha.preco_unit,
      linha.total,
      formatData(linha.data_limite),
    ])
    return {
      nome: f?.nome ?? 'Por definir',
      linhas: [...cabecalho, ...linhas, [], ['', 'Subtotal', '', '', '', '', '', '', g.subtotal, '']],
      larguras: [12, 46, 12, 9, 13, 11, 18, 15, 16, 12],
    }
  })
  const blob = await gerarExcel(separadores)
  descarregarBlob(blob, `Compras ${projeto.codigo}.xlsx`)
}
