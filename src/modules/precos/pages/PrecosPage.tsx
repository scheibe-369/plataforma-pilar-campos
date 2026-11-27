import { useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRightIcon,
  CaretDownIcon,
  CaretUpIcon,
  CheckIcon,
  FunnelSimpleXIcon,
  PlusIcon,
  TagIcon,
  UploadSimpleIcon,
} from '@phosphor-icons/react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FONTE_PRECO, TIPO_ARTIGO, unidade, useCapitulos } from '@/modules/referencias'
import type { ArtigoPrecoAtual, FontePreco, GrupoCapitulo, TipoArtigo } from '@/shared/api'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { cn } from '@/shared/lib/cn'
import { formatData, formatNumero } from '@/shared/lib/format'
import { Erro, TabelaEsqueleto, Vazio } from '@/shared/ui/Estados'
import { CabecalhoPagina, Cartao, Pesquisa } from '@/shared/ui/Layout'
import { LimparFiltros } from '@/shared/ui/LimparFiltros'
import { EASE_OUT } from '@/shared/ui/motion'
import { Kz } from '@/shared/ui/Numero'
import { Paginacao } from '@/shared/ui/Paginacao'
import { Tag } from '@/shared/ui/Tag'
import { TAMANHO_PAGINA, useArtigos, useContagemArtigos, type FiltrosArtigos } from '../api'
import { EtiquetaEstadoPreco } from '../components/EstadoPreco'
import { NovoArtigoDialogo } from '../components/NovoArtigoDialogo'

type Alternancia = 'soAntigos' | 'soSemPreco' | 'soPorConfirmar' | 'semOdoo' | 'mostrarInativos'

const GRUPOS: { grupo: GrupoCapitulo; rotulo: string }[] = [
  { grupo: 'material', rotulo: 'Materiais' },
  { grupo: 'mao_de_obra', rotulo: 'Mão de obra' },
  { grupo: 'servico', rotulo: 'Serviços' },
  { grupo: 'unidade_obra', rotulo: 'Unidades de obra' },
]

function filtrosIniciais(params: URLSearchParams): FiltrosArtigos {
  const f = params.get('filtro')
  return {
    pesquisa: params.get('q') ?? '',
    tipo: 'todos',
    capitulo: 'todos',
    fonte: 'todas',
    soAntigos: f === 'antigos',
    soSemPreco: f === 'sem_preco',
    soPorConfirmar: f === 'por_confirmar',
    semOdoo: f === 'sem_odoo',
    mostrarInativos: false,
    ordem: { coluna: 'codigo', asc: true },
  }
}

/** Alternância de filtro em forma de pastilha (estado premido visível). */
function Alterna({ ativo, aoMudar, children }: { ativo: boolean; aoMudar: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={aoMudar}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-[background-color,border-color,color,transform] duration-200 outline-none active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-sage-500/40',
        ativo ? 'border-sage-500 bg-sage-100 text-sage-700' : 'border-border bg-card text-muted-foreground hover:border-sage-500/50 hover:text-foreground',
      )}
    >
      <AnimatePresence initial={false}>
        {ativo && (
          <motion.span initial={{ width: 0, opacity: 0 }} animate={{ width: 14, opacity: 1 }} exit={{ width: 0, opacity: 0 }} className="inline-flex overflow-hidden">
            <CheckIcon weight="bold" className="size-3.5 shrink-0" />
          </motion.span>
        )}
      </AnimatePresence>
      {children}
    </button>
  )
}

/** Faixa com os números da base, cada um leva ao filtro correspondente. */
function FaixaBase({ filtros, aoAlternar }: { filtros: FiltrosArtigos; aoAlternar: (a: Alternancia) => void }) {
  const total = useContagemArtigos('todos')
  const semPreco = useContagemArtigos('sem_preco')
  const porConfirmar = useContagemArtigos('por_confirmar')
  const antigos = useContagemArtigos('antigos')
  const itens: { rotulo: string; valor: number | undefined; alterna?: Alternancia; tom?: string }[] = [
    { rotulo: 'Artigos ativos', valor: total.data },
    { rotulo: 'Sem preço', valor: semPreco.data, alterna: 'soSemPreco', tom: 'text-danger' },
    { rotulo: 'Preço por confirmar', valor: porConfirmar.data, alterna: 'soPorConfirmar', tom: 'text-warn' },
    { rotulo: 'Preços antigos', valor: antigos.data, alterna: 'soAntigos', tom: 'text-neutral' },
  ]
  return (
    <div className="mb-6 grid grid-cols-4 divide-x overflow-hidden rounded-xl border bg-card shadow-soft">
      {itens.map((i, k) => {
        const ativo = i.alterna ? filtros[i.alterna] : false
        const conteudo = (
          <>
            <p className="text-xs text-muted-foreground">{i.rotulo}</p>
            <p className={cn('mt-0.5 font-display text-xl font-semibold tracking-tight tabular', i.valor ? i.tom : 'text-foreground')}>
              {i.valor === undefined ? <span className="text-muted-foreground/40">0</span> : formatNumero(i.valor, 0)}
            </p>
          </>
        )
        return (
          <motion.div key={i.rotulo} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * k, duration: 0.35, ease: EASE_OUT }}>
            {i.alterna ? (
              <button
                type="button"
                aria-pressed={ativo}
                onClick={() => aoAlternar(i.alterna!)}
                className={cn(
                  'relative block h-full w-full px-5 py-3.5 text-left transition-colors duration-200 outline-none hover:bg-sage-50/70 focus-visible:bg-sage-50',
                  ativo && 'bg-sage-50',
                )}
              >
                {conteudo}
                {ativo && <motion.span layoutId="faixa-precos-ativa" className="absolute inset-x-0 bottom-0 h-0.5 bg-sage-500" />}
              </button>
            ) : (
              <div className="px-5 py-3.5">{conteudo}</div>
            )}
          </motion.div>
        )
      })}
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
  coluna: string
  ordem: FiltrosArtigos['ordem']
  aoOrdenar: (c: string) => void
  children: string
  className?: string
}) {
  const ativa = ordem.coluna === coluna
  return (
    <TableHead className={className} aria-sort={ativa ? (ordem.asc ? 'ascending' : 'descending') : undefined}>
      <button type="button" onClick={() => aoOrdenar(coluna)} className={cn('inline-flex items-center gap-1 transition-colors hover:text-foreground', ativa && 'text-foreground')}>
        {children}
        {ativa ? ordem.asc ? <CaretUpIcon className="size-3" /> : <CaretDownIcon className="size-3" /> : <CaretDownIcon className="size-3 opacity-0" />}
      </button>
    </TableHead>
  )
}

/** T11 · Base de preços: consultar e corrigir artigos e preços. */
export function PrecosPage() {
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const [filtros, setFiltros] = useState<FiltrosArtigos>(() => filtrosIniciais(params))
  const [pagina, setPagina] = useState(0)
  const [novo, setNovo] = useState(false)
  const termo = useDebounce(filtros.pesquisa, 220)
  const efetivos = useMemo(() => ({ ...filtros, pesquisa: termo }), [filtros, termo])
  const consulta = useArtigos(efetivos, pagina)
  const { data: caps } = useCapitulos()

  const mudar = <K extends keyof FiltrosArtigos>(k: K, v: FiltrosArtigos[K]) => {
    setFiltros((f) => ({ ...f, [k]: v }))
    setPagina(0)
  }
  const alternar = (a: Alternancia) => mudar(a, !filtros[a])
  const ordenar = (c: string) => {
    setFiltros((f) => ({ ...f, ordem: f.ordem.coluna === c ? { coluna: c, asc: !f.ordem.asc } : { coluna: c, asc: c !== 'data_preco' && c !== 'valor' } }))
    setPagina(0)
  }
  const temFiltros =
    !!filtros.pesquisa ||
    filtros.tipo !== 'todos' ||
    filtros.capitulo !== 'todos' ||
    filtros.fonte !== 'todas' ||
    filtros.soAntigos ||
    filtros.soSemPreco ||
    filtros.soPorConfirmar ||
    filtros.semOdoo ||
    filtros.mostrarInativos
  const limpar = () => {
    setFiltros((f) => ({ ...filtrosIniciais(new URLSearchParams()), ordem: f.ordem }))
    setPagina(0)
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Base de preços"
        descricao="Artigos, preço atual e de onde vem. Corrija aqui o que o orçamento sinaliza."
        acoes={
          <>
            <Button variant="outline" asChild>
              <Link to="/definicoes/bc3">
                <UploadSimpleIcon />
                Importar BC3
              </Link>
            </Button>
            <Button onClick={() => setNovo(true)}>
              <PlusIcon weight="bold" />
              Novo artigo
            </Button>
          </>
        }
      />

      <FaixaBase filtros={filtros} aoAlternar={alternar} />

      <Cartao>
        <div className="flex flex-col gap-3 border-b px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <Pesquisa valor={filtros.pesquisa} aoMudar={(v) => mudar('pesquisa', v)} placeholder="Pesquisar por código ou descrição" className="max-w-sm" />
            <Select value={filtros.tipo} onValueChange={(v) => mudar('tipo', v as TipoArtigo | 'todos')}>
              <SelectTrigger className="w-[160px]" aria-label="Tipo de artigo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                {(Object.keys(TIPO_ARTIGO) as TipoArtigo[]).map((t) => (
                  <SelectItem key={t} value={t}>
                    {TIPO_ARTIGO[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filtros.capitulo} onValueChange={(v) => mudar('capitulo', v)}>
              <SelectTrigger className="w-[230px]" aria-label="Capítulo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-80">
                <SelectItem value="todos">Todos os capítulos</SelectItem>
                {GRUPOS.map((g) => {
                  const lista = (caps ?? []).filter((c) => c.grupo === g.grupo)
                  if (!lista.length) return null
                  return (
                    <SelectGroup key={g.grupo}>
                      <SelectLabel>{g.rotulo}</SelectLabel>
                      {lista.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )
                })}
              </SelectContent>
            </Select>
            <Select value={filtros.fonte} onValueChange={(v) => mudar('fonte', v as FontePreco | 'todas')}>
              <SelectTrigger className="w-[190px]" aria-label="Fonte do preço">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as fontes</SelectItem>
                {(Object.keys(FONTE_PRECO) as FontePreco[]).map((f) => (
                  <SelectItem key={f} value={f}>
                    {FONTE_PRECO[f]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Alterna ativo={filtros.soAntigos} aoMudar={() => alternar('soAntigos')}>
              Só preços antigos
            </Alterna>
            <Alterna ativo={filtros.soSemPreco} aoMudar={() => alternar('soSemPreco')}>
              Só sem preço
            </Alterna>
            <Alterna ativo={filtros.soPorConfirmar} aoMudar={() => alternar('soPorConfirmar')}>
              Só por confirmar
            </Alterna>
            <Alterna ativo={filtros.semOdoo} aoMudar={() => alternar('semOdoo')}>
              Sem ligação ao Odoo
            </Alterna>
            <Alterna ativo={filtros.mostrarInativos} aoMudar={() => alternar('mostrarInativos')}>
              Mostrar inativos
            </Alterna>
            <LimparFiltros visivel={temFiltros} aoLimpar={limpar} />
            {consulta.data && (
              <span className="ml-auto text-[13px] text-muted-foreground tabular">
                {consulta.data.total === 1 ? '1 artigo' : `${formatNumero(consulta.data.total, 0)} artigos`}
              </span>
            )}
          </div>
        </div>

        {consulta.isPending ? (
          <TabelaEsqueleto colunas={9} linhas={10} />
        ) : consulta.isError ? (
          <Erro erro={consulta.error} aoTentar={() => void consulta.refetch()} />
        ) : consulta.data.linhas.length === 0 ? (
          temFiltros ? (
            <Vazio
              icone={<FunnelSimpleXIcon />}
              titulo="Nenhum artigo corresponde aos filtros"
              descricao="Experimente outro termo de pesquisa ou limpe os filtros."
              acoes={
                <Button variant="outline" onClick={limpar}>
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            <Vazio
              icone={<TagIcon />}
              titulo="A base de preços está vazia"
              descricao="Importe o banco de preços (BC3) em Definições ou crie o primeiro artigo."
              acoes={
                <>
                  <Button variant="outline" asChild>
                    <Link to="/definicoes/bc3">Importar BC3</Link>
                  </Button>
                  <Button onClick={() => setNovo(true)}>Novo artigo</Button>
                </>
              }
            />
          )
        ) : (
          <>
            <div className={cn('transition-opacity duration-200', consulta.isPlaceholderData && 'opacity-60')}>
              <TabelaArtigos linhas={consulta.data.linhas} ordem={filtros.ordem} aoOrdenar={ordenar} aoAbrir={(id) => navegar(`/precos/${id}`)} />
            </div>
            <Paginacao pagina={pagina} tamanho={TAMANHO_PAGINA} total={consulta.data.total} aoMudar={setPagina} rotuloItens="artigos" />
          </>
        )}
      </Cartao>

      <NovoArtigoDialogo aberto={novo} aoMudar={setNovo} />
    </>
  )
}

function TabelaArtigos({
  linhas,
  ordem,
  aoOrdenar,
  aoAbrir,
}: {
  linhas: ArtigoPrecoAtual[]
  ordem: FiltrosArtigos['ordem']
  aoOrdenar: (c: string) => void
  aoAbrir: (id: string) => void
}) {
  return (
    <Table className="text-[13px]">
      <TableHeader>
        <TableRow>
          <CabecalhoOrdenavel coluna="descricao" ordem={ordem} aoOrdenar={aoOrdenar} className="pl-5">
            Artigo
          </CabecalhoOrdenavel>
          <TableHead className="w-[52px]">Un.</TableHead>
          <TableHead className="w-[140px] max-xl:hidden">Capítulo</TableHead>
          <CabecalhoOrdenavel coluna="valor" ordem={ordem} aoOrdenar={aoOrdenar} className="w-[128px] text-right">
            Preço atual
          </CabecalhoOrdenavel>
          <CabecalhoOrdenavel coluna="data_preco" ordem={ordem} aoOrdenar={aoOrdenar} className="w-[132px]">
            Fonte e data
          </CabecalhoOrdenavel>
          <TableHead className="w-[150px]">Fornecedor</TableHead>
          <TableHead className="w-[124px]">Estado</TableHead>
          <TableHead className="w-8" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {linhas.map((a, i) => (
          <motion.tr
            key={a.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 20) * 0.016, duration: 0.26, ease: EASE_OUT }}
            onClick={() => aoAbrir(a.id)}
            className={cn('group cursor-pointer border-b border-border/70 transition-colors hover:bg-sage-50/70', !a.ativo && 'text-muted-foreground')}
          >
            <TableCell className="max-w-0 min-w-[220px] pl-5">
              <div className="flex items-center gap-2">
                <Link
                  to={`/precos/${a.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className={cn('truncate font-medium outline-none focus-visible:underline', a.ativo ? 'text-foreground' : 'text-muted-foreground')}
                  title={a.descricao}
                >
                  {a.descricao}
                </Link>
                {!a.ativo && <Tag tom="outline">{a.fundido_em ? 'Fundido' : 'Inativo'}</Tag>}
              </div>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                <span className="tabular">{a.codigo}</span>
                <span className="text-muted-foreground/60"> · </span>
                {TIPO_ARTIGO[a.tipo]}
                {a.capitulo_nome && <span className="xl:hidden">, {a.capitulo_nome}</span>}
              </p>
            </TableCell>
            <TableCell className="whitespace-nowrap text-muted-foreground">{unidade(a.unidade)}</TableCell>
            <TableCell className="max-w-[140px] truncate text-muted-foreground max-xl:hidden" title={a.capitulo_nome ?? ''}>
              {a.capitulo_nome}
            </TableCell>
            <TableCell className="text-right font-medium whitespace-nowrap">
              <Kz valor={a.valor} />
            </TableCell>
            <TableCell className="whitespace-nowrap">
              <span className="block text-foreground/80">{a.fonte ? FONTE_PRECO[a.fonte] : ''}</span>
              <span className="block text-xs text-muted-foreground tabular">{formatData(a.data_preco)}</span>
            </TableCell>
            <TableCell className="max-w-[150px] truncate text-muted-foreground" title={a.fornecedor_nome ?? ''}>
              {a.fornecedor_nome}
            </TableCell>
            <TableCell>
              <EtiquetaEstadoPreco artigo={a} />
            </TableCell>
            <TableCell className="pr-3">
              <ArrowRightIcon className="size-4 -translate-x-1 text-sage-700 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
            </TableCell>
          </motion.tr>
        ))}
      </TableBody>
    </Table>
  )
}
