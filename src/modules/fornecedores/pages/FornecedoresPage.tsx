import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRightIcon, ClockIcon, FunnelSimpleXIcon, InfoIcon, TruckIcon, XIcon } from '@phosphor-icons/react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { FornecedorResumo, Uuid } from '@/shared/api'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { cn } from '@/shared/lib/cn'
import { formatData, formatNumero } from '@/shared/lib/format'
import { EdicaoEmLinha } from '@/shared/ui/EdicaoEmLinha'
import { Erro, TabelaEsqueleto, Vazio } from '@/shared/ui/Estados'
import { Aviso, CabecalhoPagina, Cartao, Pesquisa } from '@/shared/ui/Layout'
import { LimparFiltros } from '@/shared/ui/LimparFiltros'
import { EASE_OUT, mola } from '@/shared/ui/motion'
import { Segmentado } from '@/shared/ui/Segmentado'
import { useContagemSemPrazo, useDefinirPrazo, useFornecedoresResumo } from '../api'
import { DialogoPrazoEmMassa } from '../components/DialogoPrazoEmMassa'
import { PainelFornecedor } from '../components/PainelFornecedor'
import { textoPrazo, validarPrazo } from '../utils'

type Filtro = 'todos' | 'sem_prazo'

/** T13 · Fornecedores: consultar fornecedores e definir prazos de entrega. */
export function FornecedoresPage() {
  const [params, setParams] = useSearchParams()
  const [pesquisa, setPesquisa] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [selecionados, setSelecionados] = useState<Set<Uuid>>(new Set())
  const [emMassa, setEmMassa] = useState(false)
  const termo = useDebounce(pesquisa, 200)
  const filtros = useMemo(() => ({ pesquisa: termo, semPrazo: filtro === 'sem_prazo' }), [termo, filtro])
  const consulta = useFornecedoresResumo(filtros)
  const { data: semPrazo } = useContagemSemPrazo()
  const definir = useDefinirPrazo()
  const abertoId = params.get('id')
  const temFiltros = !!pesquisa || filtro !== 'todos'

  const linhas = useMemo(() => consulta.data ?? [], [consulta.data])
  const visiveis = useMemo(() => new Set(linhas.map((l) => l.id)), [linhas])
  const selVisiveis = [...selecionados].filter((id) => visiveis.has(id))
  const todos = linhas.length > 0 && selVisiveis.length === linhas.length
  const alguns = selVisiveis.length > 0 && !todos

  function abrir(id: Uuid | null) {
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (id) n.set('id', id)
        else n.delete('id')
        return n
      },
      { replace: true },
    )
  }

  function alternar(id: Uuid, v: boolean) {
    setSelecionados((s) => {
      const n = new Set(s)
      if (v) n.add(id)
      else n.delete(id)
      return n
    })
  }

  function alternarTodos(v: boolean) {
    setSelecionados(v ? new Set(linhas.map((l) => l.id)) : new Set())
  }

  async function aplicarEmMassa(prazo: number | null) {
    const ids = selVisiveis
    const falhas: string[] = []
    for (const id of ids) {
      try {
        await definir.mutateAsync({ id, prazo })
      } catch {
        falhas.push(linhas.find((l) => l.id === id)?.nome ?? id)
      }
    }
    if (falhas.length) throw new Error(`Não foi possível atualizar: ${falhas.join(', ')}.`)
    toast.success(prazo === null ? 'Prazo removido' : `Prazo definido: ${textoPrazo(prazo)}`, {
      description: ids.length === 1 ? '1 fornecedor atualizado.' : `${ids.length} fornecedores atualizados.`,
    })
    setSelecionados(new Set())
  }

  function limpar() {
    setPesquisa('')
    setFiltro('todos')
  }

  return (
    <>
      <CabecalhoPagina titulo="Fornecedores" descricao="Prazos de entrega usados para calcular as datas limite das compras." />

      <Aviso tom="sage" icone={<InfoIcon />} className="mb-5">
        Nome, e-mail e telefone vêm do Odoo e atualizam-se na sincronização. Aqui define-se só o prazo de entrega padrão de cada fornecedor.
      </Aviso>

      <Cartao className="overflow-hidden">
        <div className="relative border-b">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3">
            <Pesquisa valor={pesquisa} aoMudar={setPesquisa} placeholder="Pesquisar por nome" className="max-w-sm" />
            <Segmentado
              rotulo="Filtro de prazo"
              valor={filtro}
              aoMudar={setFiltro}
              opcoes={[
                { valor: 'todos', rotulo: 'Todos' },
                { valor: 'sem_prazo', rotulo: 'Sem prazo definido', contagem: semPrazo, tom: 'aviso' },
              ]}
            />
            <LimparFiltros visivel={temFiltros} aoLimpar={limpar} />
            {consulta.data && (
              <span className="ml-auto text-[13px] text-muted-foreground tabular">{linhas.length === 1 ? '1 fornecedor' : `${formatNumero(linhas.length, 0)} fornecedores`}</span>
            )}
          </div>

          <AnimatePresence>
            {selVisiveis.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={mola}
                className="absolute inset-0 flex items-center gap-3 bg-graphite px-4 text-white"
              >
                <span className="text-sm font-medium tabular">{selVisiveis.length === 1 ? '1 selecionado' : `${selVisiveis.length} selecionados`}</span>
                <Button size="sm" variant="secondary" onClick={() => setEmMassa(true)} className="bg-white text-graphite hover:bg-white/90">
                  <ClockIcon />
                  Definir prazo
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelecionados(new Set())} className="ml-auto text-white/80 hover:bg-white/10 hover:text-white">
                  <XIcon />
                  Limpar seleção
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {consulta.isPending ? (
          <TabelaEsqueleto colunas={7} linhas={8} />
        ) : consulta.isError ? (
          <Erro erro={consulta.error} aoTentar={() => void consulta.refetch()} />
        ) : linhas.length === 0 ? (
          temFiltros ? (
            <Vazio
              icone={<FunnelSimpleXIcon />}
              titulo={filtro === 'sem_prazo' && !pesquisa ? 'Todos os fornecedores têm prazo definido' : 'Nenhum fornecedor corresponde aos filtros'}
              descricao={filtro === 'sem_prazo' && !pesquisa ? 'Não há datas limite de compras calculadas com o prazo por omissão.' : 'Experimente outro nome ou limpe os filtros.'}
              acoes={
                <Button variant="outline" onClick={limpar}>
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            <Vazio icone={<TruckIcon />} titulo="Ainda não há fornecedores." descricao="Os fornecedores entram com a sincronização do Odoo, em Definições." />
          )
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10 pl-4">
                  <Checkbox checked={todos ? true : alguns ? 'indeterminate' : false} onCheckedChange={(v) => alternarTodos(v === true)} aria-label="Selecionar todos" />
                </TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail e telefone</TableHead>
                <TableHead className="w-[140px] text-right">Prazo de entrega</TableHead>
                <TableHead className="w-[120px] text-right">Artigos com preço</TableHead>
                <TableHead className="w-[112px] text-right">Última compra</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map((f, i) => (
                <LinhaFornecedor
                  key={f.id}
                  f={f}
                  indice={i}
                  selecionado={selecionados.has(f.id)}
                  aoSelecionar={(v) => alternar(f.id, v)}
                  aoAbrir={() => abrir(f.id)}
                  aoGuardarPrazo={async (v) => {
                    await definir.mutateAsync({ id: f.id, prazo: validarPrazo(v) })
                  }}
                />
              ))}
            </TableBody>
          </Table>
        )}
      </Cartao>

      <DialogoPrazoEmMassa aberto={emMassa} aoMudar={setEmMassa} quantidade={selVisiveis.length} aoAplicar={aplicarEmMassa} />
      <PainelFornecedor id={abertoId} aoFechar={() => abrir(null)} />
    </>
  )
}

function LinhaFornecedor({
  f,
  indice,
  selecionado,
  aoSelecionar,
  aoAbrir,
  aoGuardarPrazo,
}: {
  f: FornecedorResumo
  indice: number
  selecionado: boolean
  aoSelecionar: (v: boolean) => void
  aoAbrir: () => void
  aoGuardarPrazo: (v: number | null) => Promise<void>
}) {
  const parar = (e: React.SyntheticEvent) => e.stopPropagation()
  return (
    <motion.tr
      initial={indice < 24 ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(indice, 24) * 0.022, duration: 0.3, ease: EASE_OUT }}
      onClick={aoAbrir}
      data-state={selecionado ? 'selected' : undefined}
      className="group cursor-pointer border-b border-border/70 transition-colors hover:bg-sage-50/70 data-[state=selected]:bg-sage-50"
    >
      <TableCell className="pl-4" onClick={parar}>
        <Checkbox checked={selecionado} onCheckedChange={(v) => aoSelecionar(v === true)} aria-label={`Selecionar ${f.nome}`} />
      </TableCell>
      <TableCell className="max-w-[300px]">
        <button type="button" onClick={aoAbrir} className="block max-w-full truncate text-left font-medium text-foreground outline-none focus-visible:underline">
          {f.nome}
        </button>
      </TableCell>
      <TableCell className="max-w-[280px] text-[13px] leading-snug text-muted-foreground">
        <span className="block truncate">{f.email ?? 'Sem e-mail'}</span>
        <span className="block truncate tabular">{f.telefone ?? 'Sem telefone'}</span>
      </TableCell>
      <TableCell className="py-1.5" onClick={parar}>
        <EdicaoEmLinha
          rotulo={`Prazo de entrega de ${f.nome}, em dias`}
          tipo="numero"
          casas={0}
          valor={f.prazo_entrega_dias}
          formatar={(v) => textoPrazo(v)}
          placeholder="Definir"
          realcarVazio
          className="ml-auto max-w-[124px]"
          aoGuardar={aoGuardarPrazo}
        />
      </TableCell>
      <TableCell className="text-right tabular">{formatNumero(f.n_artigos_com_preco, 0)}</TableCell>
      <TableCell className={cn('text-right text-[13px] whitespace-nowrap tabular', f.ultima_compra ? 'text-muted-foreground' : 'text-muted-foreground/60')}>
        {f.ultima_compra ? formatData(f.ultima_compra) : 'Sem compras'}
      </TableCell>
      <TableCell className="pr-4">
        <ArrowRightIcon className="size-4 -translate-x-1 text-sage-700 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
      </TableCell>
    </motion.tr>
  )
}
