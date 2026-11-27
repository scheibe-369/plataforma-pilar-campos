import { useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRightIcon, FunnelSimpleXIcon, HourglassMediumIcon, PlusIcon, SparkleIcon, StackIcon } from '@phosphor-icons/react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ORIGEM_COMPOSICAO, unidade, useCapitulos } from '@/modules/referencias'
import type { ComposicaoResumo, EstadoComposicao, OrigemComposicao } from '@/shared/api'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { cn } from '@/shared/lib/cn'
import { formatNumero } from '@/shared/lib/format'
import { Erro, TabelaEsqueleto, Vazio } from '@/shared/ui/Estados'
import { Aviso, CabecalhoPagina, Cartao, Pesquisa } from '@/shared/ui/Layout'
import { LimparFiltros } from '@/shared/ui/LimparFiltros'
import { EASE_OUT } from '@/shared/ui/motion'
import { Kz } from '@/shared/ui/Numero'
import { Paginacao } from '@/shared/ui/Paginacao'
import { Segmentado } from '@/shared/ui/Segmentado'
import { TAMANHO_PAGINA, useComposicoes, useContagemComposicoes, type FiltrosComposicoes } from '../api'
import { EtiquetaEstadoComposicao, EtiquetaOrigem } from '../components/Etiquetas'

/** T12 · Composições: rever as composições, sobretudo as propostas pela IA. */
export function ComposicoesPage() {
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const { data: caps } = useCapitulos()
  const [filtros, setFiltros] = useState<FiltrosComposicoes>({
    pesquisa: '',
    estado: params.get('estado') === 'por_confirmar' ? 'por_confirmar' : params.get('estado') === 'confirmada' ? 'confirmada' : 'todas',
    origem: 'todas',
    capitulo: 'todos',
  })
  const [pagina, setPagina] = useState(0)
  const termo = useDebounce(filtros.pesquisa, 220)
  const efetivos = useMemo(() => ({ ...filtros, pesquisa: termo }), [filtros, termo])
  const semEstado = useMemo(() => ({ pesquisa: termo, origem: filtros.origem, capitulo: filtros.capitulo }), [termo, filtros.origem, filtros.capitulo])
  const consulta = useComposicoes(efetivos, pagina)
  const nTodas = useContagemComposicoes(semEstado, 'todas')
  const nPor = useContagemComposicoes(semEstado, 'por_confirmar')
  const nConf = useContagemComposicoes(semEstado, 'confirmada')
  const totalPorConfirmar = useContagemComposicoes({ pesquisa: '', origem: 'todas', capitulo: 'todos' }, 'por_confirmar')
  const nPorConfirmar = totalPorConfirmar.data ?? 0
  const aRever = filtros.estado === 'por_confirmar'

  // A lista troca (com fade) só quando chegam os dados do filtro novo; até lá fica a anterior, esbatida.
  const assinatura = JSON.stringify([efetivos, pagina])
  const [listaMostrada, setListaMostrada] = useState(assinatura)
  if (consulta.data && !consulta.isPlaceholderData && listaMostrada !== assinatura) setListaMostrada(assinatura)

  const mudar = <K extends keyof FiltrosComposicoes>(k: K, v: FiltrosComposicoes[K]) => {
    setFiltros((f) => ({ ...f, [k]: v }))
    setPagina(0)
  }
  const temFiltros = !!filtros.pesquisa || filtros.estado !== 'todas' || filtros.origem !== 'todas' || filtros.capitulo !== 'todos'
  const limpar = () => {
    setFiltros({ pesquisa: '', estado: 'todas', origem: 'todas', capitulo: 'todos' })
    setPagina(0)
  }
  const capsObra = (caps ?? []).filter((c) => c.grupo === 'unidade_obra')

  const nova = (
    <Button asChild>
      <Link to="/composicoes/nova">
        <PlusIcon weight="bold" />
        Nova composição
      </Link>
    </Button>
  )

  return (
    <>
      <CabecalhoPagina
        titulo="Composições"
        descricao="O custo de cada unidade de obra: artigos, rendimentos e meios auxiliares."
        acoes={nova}
      />

      {/* O aviso fica no lugar ao filtrar (só muda o texto): assim a barra de filtros não salta. */}
      <AnimatePresence initial={false}>
        {nPorConfirmar > 0 && (
          <motion.div
            key="aviso"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="pb-5">
              <Aviso
                tom="warn"
                icone={<HourglassMediumIcon weight="fill" />}
                titulo={nPorConfirmar === 1 ? '1 composição por confirmar' : `${nPorConfirmar} composições por confirmar`}
                acoes={
                  <Sobrepostos
                    aDireita
                    mostrarSegundo={aRever}
                    primeiro={
                      <Button size="sm" variant="outline" onClick={() => mudar('estado', 'por_confirmar')} tabIndex={aRever ? -1 : undefined}>
                        Rever agora
                      </Button>
                    }
                    segundo={
                      <Button size="sm" variant="outline" onClick={() => mudar('estado', 'todas')} tabIndex={aRever ? undefined : -1}>
                        Ver todas
                      </Button>
                    }
                  />
                }
              >
                <Sobrepostos
                  mostrarSegundo={aRever}
                  primeiro="Propostas pela IA à espera de validação. Enquanto não forem confirmadas, impedem a emissão dos orçamentos que as usam."
                  segundo="Abra cada uma, reveja os componentes e confirme. Os orçamentos que as usam ficam livres para emitir."
                />
              </Aviso>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Cartao>
        <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
          <Segmentado
            rotulo="Estado"
            valor={filtros.estado}
            aoMudar={(v) => mudar('estado', v as EstadoComposicao | 'todas')}
            opcoes={[
              { valor: 'todas', rotulo: 'Todas', contagem: nTodas.data },
              { valor: 'por_confirmar', rotulo: 'Por confirmar', contagem: nPor.data, tom: 'aviso' },
              { valor: 'confirmada', rotulo: 'Confirmadas', contagem: nConf.data },
            ]}
          />
          <Pesquisa valor={filtros.pesquisa} aoMudar={(v) => mudar('pesquisa', v)} placeholder="Pesquisar por código ou descrição" className="max-w-[280px] min-w-[200px] flex-1" />
          <Select value={filtros.capitulo} onValueChange={(v) => mudar('capitulo', v)}>
            <SelectTrigger className="w-[220px]" aria-label="Capítulo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value="todos">Todos os capítulos</SelectItem>
              {(['obra', 'mobiliario', 'ambos'] as const).map((amb) => {
                const lista = capsObra.filter((c) => c.ambito === amb)
                if (!lista.length) return null
                return (
                  <SelectGroup key={amb}>
                    <SelectLabel>{amb === 'obra' ? 'Obra' : amb === 'mobiliario' ? 'Mobiliário' : 'Comum'}</SelectLabel>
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
          <Select value={filtros.origem} onValueChange={(v) => mudar('origem', v as OrigemComposicao | 'todas')}>
            <SelectTrigger className="w-[170px]" aria-label="Origem">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as origens</SelectItem>
              {(Object.keys(ORIGEM_COMPOSICAO) as OrigemComposicao[]).map((o) => (
                <SelectItem key={o} value={o}>
                  {ORIGEM_COMPOSICAO[o]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <LimparFiltros visivel={temFiltros} aoLimpar={limpar} />
        </div>

        {consulta.isPending ? (
          <TabelaEsqueleto colunas={7} linhas={10} />
        ) : consulta.isError ? (
          <Erro erro={consulta.error} aoTentar={() => void consulta.refetch()} />
        ) : consulta.data.linhas.length === 0 ? (
          filtros.estado === 'por_confirmar' && !filtros.pesquisa && filtros.origem === 'todas' && filtros.capitulo === 'todos' ? (
            <Vazio
              icone={<SparkleIcon />}
              titulo="Nada por confirmar"
              descricao="Todas as composições estão confirmadas. As propostas novas da IA aparecem aqui depois de orçamentar."
              acoes={
                <Button variant="outline" onClick={() => mudar('estado', 'todas')}>
                  Ver todas
                </Button>
              }
            />
          ) : temFiltros ? (
            <Vazio
              icone={<FunnelSimpleXIcon />}
              titulo="Nenhuma composição corresponde aos filtros"
              descricao="Experimente outro termo de pesquisa ou limpe os filtros."
              acoes={
                <Button variant="outline" onClick={limpar}>
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            <Vazio icone={<StackIcon />} titulo="Ainda não há composições" descricao="Importe o banco de preços (BC3) em Definições ou crie a primeira composição." acoes={nova} />
          )
        ) : (
          <>
            <motion.div key={listaMostrada} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: EASE_OUT }}>
              <div className={cn('transition-opacity duration-200', consulta.isPlaceholderData && 'opacity-60')}>
                <TabelaComposicoes linhas={consulta.data.linhas} aoAbrir={(id) => navegar(`/composicoes/${id}`)} />
              </div>
            </motion.div>
            <Paginacao pagina={pagina} tamanho={TAMANHO_PAGINA} total={consulta.data.total} aoMudar={setPagina} rotuloItens="composições" />
          </>
        )}
      </Cartao>
    </>
  )
}

/**
 * Dois conteúdos no mesmo lugar, só um visível: a caixa fica sempre com a altura do maior,
 * por isso trocar de um para o outro não mexe no que está abaixo.
 */
function Sobrepostos({
  primeiro,
  segundo,
  mostrarSegundo,
  aDireita = false,
}: {
  primeiro: ReactNode
  segundo: ReactNode
  mostrarSegundo: boolean
  aDireita?: boolean
}) {
  const estilo = (visivel: boolean) => cn('[grid-area:1/1] transition-[opacity,visibility] duration-200', !visivel && 'invisible opacity-0')
  return (
    <span className={cn('grid', aDireita && 'justify-items-end')}>
      <span className={estilo(!mostrarSegundo)} aria-hidden={mostrarSegundo || undefined}>
        {primeiro}
      </span>
      <span className={estilo(mostrarSegundo)} aria-hidden={!mostrarSegundo || undefined}>
        {segundo}
      </span>
    </span>
  )
}

function TabelaComposicoes({ linhas, aoAbrir }: { linhas: ComposicaoResumo[]; aoAbrir: (id: string) => void }) {
  return (
    <Table className="text-[13px]">
      <TableHeader>
        <TableRow>
          <TableHead className="w-[96px] pl-5">Código</TableHead>
          <TableHead>Descrição</TableHead>
          <TableHead className="w-[52px]">Un.</TableHead>
          <TableHead className="w-[180px] max-xl:hidden">Capítulo</TableHead>
          <TableHead className="w-[92px]">Origem</TableHead>
          <TableHead className="w-[130px]">Estado</TableHead>
          <TableHead className="w-[70px] text-right">Comp.</TableHead>
          <TableHead className="w-[132px] text-right">Custo por un.</TableHead>
          <TableHead className="w-8" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {linhas.map((c) => (
          <tr
            key={c.id}
            onClick={() => aoAbrir(c.id)}
            className={cn('group cursor-pointer border-b border-border/70 transition-colors hover:bg-sage-50/70', c.estado === 'por_confirmar' && 'bg-warn-bg/25')}
          >
            <TableCell className="pl-5 whitespace-nowrap text-muted-foreground tabular">{c.codigo}</TableCell>
            <TableCell className="max-w-0 min-w-[220px]">
              <Link to={`/composicoes/${c.id}`} onClick={(e) => e.stopPropagation()} className="block truncate font-medium text-foreground outline-none focus-visible:underline" title={c.descricao}>
                {c.descricao}
              </Link>
              {c.capitulo_nome && <p className="truncate text-xs text-muted-foreground xl:hidden">{c.capitulo_nome}</p>}
            </TableCell>
            <TableCell className="whitespace-nowrap text-muted-foreground">{unidade(c.unidade)}</TableCell>
            <TableCell className="max-w-[180px] truncate text-muted-foreground max-xl:hidden" title={c.capitulo_nome ?? ''}>
              {c.capitulo_nome}
            </TableCell>
            <TableCell>
              <EtiquetaOrigem origem={c.origem} />
            </TableCell>
            <TableCell>
              <EtiquetaEstadoComposicao estado={c.estado} />
            </TableCell>
            <TableCell className="text-right text-muted-foreground tabular">{formatNumero(c.n_componentes, 0)}</TableCell>
            <TableCell className="text-right font-medium whitespace-nowrap">
              <Kz valor={c.custo_unit} />
            </TableCell>
            <TableCell className="pr-3">
              <ArrowRightIcon className="size-4 -translate-x-1 text-sage-700 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
            </TableCell>
          </tr>
        ))}
      </TableBody>
    </Table>
  )
}
