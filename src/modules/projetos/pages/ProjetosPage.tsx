import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRightIcon, CaretDownIcon, CaretUpIcon, FolderOpenIcon, FunnelSimpleXIcon, PlusIcon } from '@phosphor-icons/react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ESTADO_PROJETO, EtiquetaEstadoProjeto, TIPO_PROJETO } from '@/modules/referencias'
import type { EstadoProjeto, ProjetoResumo, TipoProjeto } from '@/shared/api'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { cn } from '@/shared/lib/cn'
import { formatData, formatDataHora, formatKzCompacto, formatNumero } from '@/shared/lib/format'
import { Erro, TabelaEsqueleto, Vazio } from '@/shared/ui/Estados'
import { CabecalhoPagina, Cartao, Pesquisa } from '@/shared/ui/Layout'
import { LimparFiltros } from '@/shared/ui/LimparFiltros'
import { EASE_OUT } from '@/shared/ui/motion'
import { Kz } from '@/shared/ui/Numero'
import { Segmentado } from '@/shared/ui/Segmentado'
import { useProjetos, useResumoCarteira, type FiltrosProjetos } from '../api'

type ColunaOrdem = 'codigo' | 'nome' | 'total_com_iva' | 'atualizado_em'

/** Números da carteira, numa faixa única (sem cartões repetidos). */
function FaixaCarteira() {
  const { data } = useResumoCarteira()
  const n = (e: EstadoProjeto[]) => data?.filter((p) => e.includes(p.estado)).length ?? 0
  const valorEmitido = data?.filter((p) => p.estado === 'proposta_emitida').reduce((s, p) => s + (p.total_com_iva ?? 0), 0) ?? 0
  const itens = [
    { rotulo: 'Em quantificação', valor: formatNumero(n(['rascunho', 'quantificacao']), 0) },
    { rotulo: 'Em orçamentação', valor: formatNumero(n(['orcamento']), 0) },
    { rotulo: 'Propostas emitidas', valor: formatNumero(n(['proposta_emitida']), 0) },
    { rotulo: 'Valor em propostas emitidas', valor: formatKzCompacto(valorEmitido) },
  ]
  return (
    <div className="mb-6 grid grid-cols-4 divide-x rounded-xl border bg-card shadow-soft">
      {itens.map((i, k) => (
        <motion.div
          key={i.rotulo}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 * k, duration: 0.35, ease: EASE_OUT }}
          className="px-5 py-3.5"
        >
          <p className="text-xs text-muted-foreground">{i.rotulo}</p>
          {data ? (
            <p className="mt-0.5 font-display text-xl font-semibold tracking-tight tabular">{i.valor}</p>
          ) : (
            <Skeleton className="mt-2 h-5 w-16" />
          )}
        </motion.div>
      ))}
    </div>
  )
}

function CabecalhoOrdenavel({
  coluna,
  ordem,
  aoOrdenar,
  children,
  className,
}: {
  coluna: ColunaOrdem
  ordem: FiltrosProjetos['ordem']
  aoOrdenar: (c: ColunaOrdem) => void
  children: string
  className?: string
}) {
  const ativa = ordem.coluna === coluna
  return (
    <TableHead className={className} aria-sort={ativa ? (ordem.asc ? 'ascending' : 'descending') : undefined}>
      <button
        type="button"
        onClick={() => aoOrdenar(coluna)}
        className={cn('inline-flex items-center gap-1 rounded transition-colors hover:text-foreground', ativa && 'text-foreground')}
      >
        {children}
        {ativa ? ordem.asc ? <CaretUpIcon className="size-3" /> : <CaretDownIcon className="size-3" /> : <CaretDownIcon className="size-3 opacity-0" />}
      </button>
    </TableHead>
  )
}

/** T2 · Projetos: ver todos os projetos e abrir um. */
export function ProjetosPage() {
  const navegar = useNavigate()
  const [pesquisa, setPesquisa] = useState('')
  const [tipo, setTipo] = useState<TipoProjeto | 'todos'>('todos')
  const [estado, setEstado] = useState<EstadoProjeto | 'todos'>('todos')
  const [ordem, setOrdem] = useState<FiltrosProjetos['ordem']>({ coluna: 'atualizado_em', asc: false })
  const termo = useDebounce(pesquisa, 200)
  const filtros = useMemo(() => ({ pesquisa: termo, tipo, estado, ordem }), [termo, tipo, estado, ordem])
  const consulta = useProjetos(filtros)
  const temFiltros = !!pesquisa || tipo !== 'todos' || estado !== 'todos'

  const ordenar = (c: ColunaOrdem) => setOrdem((o) => (o.coluna === c ? { coluna: c, asc: !o.asc } : { coluna: c, asc: c !== 'atualizado_em' && c !== 'total_com_iva' }))

  const limpar = () => {
    setPesquisa('')
    setTipo('todos')
    setEstado('todos')
  }

  const novo = (
    <Button asChild>
      <Link to="/projetos/novo">
        <PlusIcon weight="bold" />
        Novo projeto
      </Link>
    </Button>
  )

  return (
    <>
      <CabecalhoPagina titulo="Projetos" descricao="Obras e mobiliário, do mais recente para o mais antigo." acoes={novo} />
      <FaixaCarteira />

      <Cartao>
        <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
          <Pesquisa valor={pesquisa} aoMudar={setPesquisa} placeholder="Pesquisar por nome, cliente ou código" className="max-w-sm" />
          <Segmentado
            rotulo="Tipo de projeto"
            valor={tipo}
            aoMudar={setTipo}
            opcoes={[
              { valor: 'todos', rotulo: 'Todos' },
              { valor: 'obra', rotulo: 'Obra' },
              { valor: 'mobiliario', rotulo: 'Mobiliário' },
            ]}
          />
          <Select value={estado} onValueChange={(v) => setEstado(v as EstadoProjeto | 'todos')}>
            <SelectTrigger className="w-[200px]" aria-label="Estado do projeto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os estados</SelectItem>
              {(Object.keys(ESTADO_PROJETO) as EstadoProjeto[]).map((e) => (
                <SelectItem key={e} value={e}>
                  {ESTADO_PROJETO[e].texto}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <LimparFiltros visivel={temFiltros} aoLimpar={limpar} />
          {consulta.data && <span className="ml-auto text-[13px] text-muted-foreground tabular">{consulta.data.length === 1 ? '1 projeto' : `${consulta.data.length} projetos`}</span>}
        </div>

        {consulta.isPending ? (
          <TabelaEsqueleto colunas={7} linhas={7} />
        ) : consulta.isError ? (
          <Erro erro={consulta.error} aoTentar={() => void consulta.refetch()} />
        ) : consulta.data.length === 0 ? (
          temFiltros ? (
            <Vazio
              icone={<FunnelSimpleXIcon />}
              titulo="Nenhum projeto corresponde aos filtros"
              descricao="Experimente outro termo de pesquisa ou limpe os filtros."
              acoes={
                <Button variant="outline" onClick={limpar}>
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            <Vazio icone={<FolderOpenIcon />} titulo="Ainda não há projetos." descricao="Crie o primeiro projeto para começar a quantificar e orçamentar." acoes={novo} />
          )
        ) : (
          <TabelaProjetos linhas={consulta.data} ordem={ordem} aoOrdenar={ordenar} aoAbrir={(id) => navegar(`/projetos/${id}`)} />
        )}
      </Cartao>
    </>
  )
}

function TabelaProjetos({
  linhas,
  ordem,
  aoOrdenar,
  aoAbrir,
}: {
  linhas: ProjetoResumo[]
  ordem: FiltrosProjetos['ordem']
  aoOrdenar: (c: ColunaOrdem) => void
  aoAbrir: (id: string) => void
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <CabecalhoOrdenavel coluna="codigo" ordem={ordem} aoOrdenar={aoOrdenar} className="w-[128px] pl-5">
            Código
          </CabecalhoOrdenavel>
          <CabecalhoOrdenavel coluna="nome" ordem={ordem} aoOrdenar={aoOrdenar}>
            Projeto e cliente
          </CabecalhoOrdenavel>
          <TableHead className="w-[104px]">Tipo</TableHead>
          <TableHead className="w-[156px]">Estado</TableHead>
          <CabecalhoOrdenavel coluna="total_com_iva" ordem={ordem} aoOrdenar={aoOrdenar} className="w-[170px] text-right">
            Total com IVA
          </CabecalhoOrdenavel>
          <CabecalhoOrdenavel coluna="atualizado_em" ordem={ordem} aoOrdenar={aoOrdenar} className="w-[120px] text-right">
            Atualizado
          </CabecalhoOrdenavel>
          <TableHead className="w-10" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {linhas.map((p, i) => (
          <motion.tr
            key={p.id}
            initial={i < 24 ? { opacity: 0, y: 6 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 24) * 0.022, duration: 0.3, ease: EASE_OUT }}
            onClick={() => aoAbrir(p.id)}
            className="group cursor-pointer border-b border-border/70 transition-colors hover:bg-sage-50/70"
          >
            <TableCell className="pl-5 text-[13px] whitespace-nowrap text-muted-foreground tabular">{p.codigo}</TableCell>
            <TableCell className="max-w-0 w-full">
              <Link to={`/projetos/${p.id}`} onClick={(e) => e.stopPropagation()} className="block truncate font-medium text-foreground outline-none focus-visible:underline">
                {p.nome}
              </Link>
              <span className="block truncate text-[13px] text-muted-foreground">{p.cliente_nome}</span>
            </TableCell>
            <TableCell className="whitespace-nowrap text-muted-foreground">{TIPO_PROJETO[p.tipo]}</TableCell>
            <TableCell>
              <EtiquetaEstadoProjeto estado={p.estado} />
            </TableCell>
            <TableCell className="text-right font-medium whitespace-nowrap">
              <Kz valor={p.total_com_iva} vazio="" />
            </TableCell>
            <TableCell className="text-right text-[13px] whitespace-nowrap text-muted-foreground tabular" title={formatDataHora(p.atualizado_em)}>
              {formatData(p.atualizado_em)}
            </TableCell>
            <TableCell className="pr-4">
              <ArrowRightIcon className="size-4 -translate-x-1 text-sage-700 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
            </TableCell>
          </motion.tr>
        ))}
      </TableBody>
    </Table>
  )
}
