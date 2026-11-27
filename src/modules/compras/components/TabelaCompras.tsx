import { useState } from 'react'
import { TruckIcon, WarningIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { unidade } from '@/modules/referencias'
import type { Fornecedor } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { toastErro } from '@/shared/lib/erros'
import { diasAte, formatData, formatKz, formatQtd } from '@/shared/lib/format'
import { EdicaoEmLinha, IndicadorGravacao } from '@/shared/ui/EdicaoEmLinha'
import { Kz } from '@/shared/ui/Numero'
import { Seletor } from '@/shared/ui/Seletor'
import { Tag } from '@/shared/ui/Tag'
import { useAtualizarCompraLinha } from '../api'
import { SEM_FORNECEDOR, urgencia, type LinhaVista } from '../utils/grupos'

function DataLimite({ data, temCronograma }: { data: string | null; temCronograma: boolean }) {
  if (!data) return <span className="text-xs text-muted-foreground">{temCronograma ? 'Sem atividade' : 'Sem cronograma'}</span>
  const u = urgencia(data)
  const d = diasAte(data) ?? 0
  if (u === 'passou' || u === 'proxima') {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span>
            <Tag tom="danger" icone={<WarningIcon weight="fill" />}>
              {formatData(data)}
            </Tag>
          </span>
        </TooltipTrigger>
        <TooltipContent>{u === 'passou' ? `Já passou há ${-d === 1 ? '1 dia' : `${-d} dias`}` : d === 0 ? 'É hoje' : `Faltam ${d === 1 ? '1 dia' : `${d} dias`}`}</TooltipContent>
      </Tooltip>
    )
  }
  return <span className="text-[13px] tabular">{formatData(data)}</span>
}

function LinhaCompra({
  item,
  fornecedores,
  temCronograma,
  mostrarFornecedor,
}: {
  item: LinhaVista
  fornecedores: Fornecedor[]
  temCronograma: boolean
  mostrarFornecedor: boolean
}) {
  const { linha, artigo, fornecedor } = item
  const atualizar = useAtualizarCompraLinha()
  const [estadoStock, setEstadoStock] = useState<'parado' | 'a_guardar' | 'guardado' | 'erro'>('parado')
  const nome = artigo?.descricao ?? 'Artigo removido'
  const semCompra = linha.quantidade_comprar === 0

  async function mudarStock(v: boolean) {
    setEstadoStock('a_guardar')
    try {
      await atualizar.mutateAsync({ linha_id: linha.id, abater_stock: v })
      setEstadoStock('guardado')
      setTimeout(() => setEstadoStock('parado'), 1400)
    } catch (e) {
      setEstadoStock('erro')
      toastErro(e)
    }
  }

  async function mudarFornecedor(valor: string) {
    const novo = valor === SEM_FORNECEDOR ? null : valor
    if (novo === linha.fornecedor_id) return
    try {
      await atualizar.mutateAsync({ linha_id: linha.id, fornecedor_id: novo })
      toast.success(novo ? `Passa a comprar a ${fornecedores.find((f) => f.id === novo)?.nome}` : 'Fornecedor por definir', { description: nome })
    } catch (e) {
      toastErro(e)
    }
  }

  return (
    <tr className={cn('group border-b border-border/70 transition-colors hover:bg-sage-50/60', semCompra && 'text-muted-foreground')}>
      <td className="max-w-0 py-2 pr-2 pl-5">
        <p className={cn('truncate font-medium', semCompra ? 'text-muted-foreground' : 'text-foreground')} title={nome}>
          {nome}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          <span className="tabular">{artigo?.codigo}</span>
          {mostrarFornecedor && <span> · {fornecedor?.nome ?? 'Fornecedor por definir'}</span>}
          {semCompra && <span> · coberto pelo stock</span>}
        </p>
      </td>
      <td className="px-3 text-right text-[13px] whitespace-nowrap tabular">
        {formatQtd(linha.quantidade_necessaria)} <span className="text-muted-foreground">{unidade(linha.unidade)}</span>
      </td>
      <td className="px-3">
        <div className="flex items-center justify-end gap-2">
          <span className={cn('text-[13px] whitespace-nowrap tabular', !linha.abater_stock && 'text-muted-foreground/60 line-through')}>
            {formatQtd(linha.stock_abatido)} <span className="text-muted-foreground">{unidade(linha.unidade)}</span>
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex">
                <Switch
                  size="sm"
                  checked={linha.abater_stock}
                  disabled={estadoStock === 'a_guardar'}
                  onCheckedChange={(v) => void mudarStock(v)}
                  aria-label={`Abater stock de ${nome}`}
                />
              </span>
            </TooltipTrigger>
            <TooltipContent>{linha.abater_stock ? 'Abater stock: ligado' : 'Abater stock: desligado'}</TooltipContent>
          </Tooltip>
          <IndicadorGravacao estado={estadoStock} />
        </div>
      </td>
      <td className="px-1">
        <div className="flex items-center justify-end gap-1">
          <EdicaoEmLinha
            tipo="numero"
            casas={3}
            className="w-[92px]"
            rotulo={`Quantidade a comprar de ${nome}`}
            valor={linha.quantidade_comprar as number | null}
            aoGuardar={async (v) => {
              if (v === null || v < 0) throw new Error('Indique uma quantidade igual ou maior que zero.')
              await atualizar.mutateAsync({ linha_id: linha.id, quantidade_comprar: v })
            }}
          />
          <span className="w-[74px] truncate text-xs text-muted-foreground" title={linha.unidade_compra}>
            {unidade(linha.unidade_compra)}
          </span>
        </div>
      </td>
      <td className="px-3 text-right whitespace-nowrap">
        <Kz valor={linha.total} className="font-medium text-foreground" />
        <p className="text-[11.5px] text-muted-foreground tabular">
          {formatKz(linha.preco_unit)} / {unidade(linha.unidade_compra)}
        </p>
      </td>
      <td className="px-3 text-right">
        <DataLimite data={linha.data_limite} temCronograma={temCronograma} />
      </td>
      <td className="pr-3 pl-1 text-right">
        <Seletor
          rotulo={`Fornecedor de ${nome}`}
          valor={linha.fornecedor_id ?? SEM_FORNECEDOR}
          aoMudar={(v) => void mudarFornecedor(v)}
          placeholderPesquisa="Pesquisar fornecedor"
          largura={320}
          itens={[
            ...fornecedores.map((f) => ({
              valor: f.id,
              rotulo: f.nome,
              detalhe: f.prazo_entrega_dias !== null ? `Entrega em ${f.prazo_entrega_dias} dias` : 'Sem prazo de entrega definido',
            })),
            { valor: SEM_FORNECEDOR, rotulo: 'Por definir' },
          ]}
          gatilho={
            <button
              type="button"
              aria-label={`Mudar fornecedor de ${nome}`}
              title="Mudar fornecedor"
              className="grid size-8 place-items-center rounded-md text-muted-foreground transition-[background-color,color,transform] hover:bg-muted hover:text-foreground active:scale-95 data-[state=open]:bg-sage-100 data-[state=open]:text-sage-700"
            >
              <TruckIcon className="size-4" />
            </button>
          }
        />
      </td>
    </tr>
  )
}

/** Cabeçalho comum das tabelas de compras (PRD T10). */
function Cabecalho() {
  const th = 'h-9 px-3 text-xs font-medium whitespace-nowrap text-muted-foreground'
  return (
    <thead className="bg-muted/40">
      <tr className="border-b">
        <th className={cn(th, 'min-w-[210px] pl-5 text-left')}>Artigo</th>
        <th className={cn(th, 'w-[112px] text-right')}>Necessário</th>
        <th className={cn(th, 'w-[148px] text-right')} title="O interruptor liga ou desliga o abate do stock dos armazéns">
          Em stock
        </th>
        <th className={cn(th, 'w-[180px] text-right')}>A comprar</th>
        <th className={cn(th, 'w-[150px] text-right')} title="Total e preço unitário por unidade de compra">
          Total
        </th>
        <th className={cn(th, 'w-[112px] text-right')}>Data limite</th>
        <th className={cn(th, 'w-12')}>
          <span className="sr-only">Fornecedor</span>
        </th>
      </tr>
    </thead>
  )
}

export function TabelaCompras({
  itens,
  fornecedores,
  temCronograma,
  mostrarFornecedor,
}: {
  itens: LinhaVista[]
  fornecedores: Fornecedor[]
  temCronograma: boolean
  mostrarFornecedor: boolean
}) {
  return (
    <div className="relative w-full overflow-x-auto">
      <table className="w-full min-w-[880px] table-fixed text-sm">
        <colgroup>
          <col />
          <col className="w-[112px]" />
          <col className="w-[148px]" />
          <col className="w-[180px]" />
          <col className="w-[150px]" />
          <col className="w-[112px]" />
          <col className="w-12" />
        </colgroup>
        <Cabecalho />
        <tbody>
          {itens.map((it) => (
            <LinhaCompra key={it.linha.id} item={it} fornecedores={fornecedores} temCronograma={temCronograma} mostrarFornecedor={mostrarFornecedor} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
