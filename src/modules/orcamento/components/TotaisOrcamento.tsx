import type { Orcamento } from '@/shared/api'
import { formatPct } from '@/shared/lib/format'
import { CartaoTotal } from '@/shared/ui/CartaoTotal'

/** Cartões de totais do orçamento (valores vindos do backend; o front só mostra). */
export function TotaisOrcamento({ orcamento: o }: { orcamento: Orcamento }) {
  const margemEfetiva = o.total_custo > 0 ? (o.total_margem / o.total_custo) * 100 : 0
  return (
    <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-2">
      <CartaoTotal rotulo="Custo de materiais" valor={o.total_material} />
      <CartaoTotal rotulo="Custo de mão de obra" valor={o.total_mao_de_obra} />
      <CartaoTotal rotulo="Meios auxiliares" valor={o.total_auxiliares} />
      <CartaoTotal rotulo="Custo total" valor={o.total_custo} />
      <CartaoTotal rotulo="Margem" valor={o.total_margem} detalhe={`${formatPct(Number(margemEfetiva.toFixed(1)))} sobre o custo`} />
      <CartaoTotal rotulo="Venda sem IVA" valor={o.total_venda} />
      <CartaoTotal rotulo={`IVA (${formatPct(o.iva_pct)})`} valor={o.total_iva} />
      <CartaoTotal rotulo="Total com IVA" valor={o.total_com_iva} destaque />
    </div>
  )
}
