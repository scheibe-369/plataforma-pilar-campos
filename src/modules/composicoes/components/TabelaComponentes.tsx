import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CubeIcon, InfoIcon, StackIcon, TrashIcon, TreeStructureIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { TIPO_ARTIGO, unidade } from '@/modules/referencias'
import type { ArtigoPrecoAtual, ComposicaoResumo } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { formatKz, formatNumero, parseNumero } from '@/shared/lib/format'
import { EASE_OUT } from '@/shared/ui/motion'
import { Kz } from '@/shared/ui/Numero'
import { Seletor } from '@/shared/ui/Seletor'
import { Tag } from '@/shared/ui/Tag'
import { usePesquisaArtigos, usePesquisaComposicoes } from '../api'

export interface LinhaForm {
  chave: string
  artigo_id: string | null
  subcomposicao_id: string | null
  /** Texto do rendimento como o utilizador o escreve (vírgula decimal). */
  rendimento: string
}

export interface Detalhes {
  artigos: Map<string, ArtigoPrecoAtual>
  composicoes: Map<string, ComposicaoResumo>
}

/** Rendimento válido (> 0) ou null. */
export function rendimentoValido(texto: string): number | null {
  const n = parseNumero(texto)
  return n !== null && n > 0 ? n : null
}

function AdicionarArtigo({ aoEscolher, detalhes }: { aoEscolher: (a: ArtigoPrecoAtual) => void; detalhes: Detalhes }) {
  const [termo, setTermo] = useState('')
  const [aberto, setAberto] = useState(false)
  const q = usePesquisaArtigos(termo, aberto)
  return (
    <div onFocusCapture={() => setAberto(true)} onPointerDownCapture={() => setAberto(true)}>
      <Seletor
        rotulo="Adicionar artigo"
        itens={(q.data ?? []).map((a) => ({
          valor: a.id,
          rotulo: a.descricao,
          detalhe: `${a.codigo}, ${TIPO_ARTIGO[a.tipo].toLowerCase()}, ${unidade(a.unidade)}, ${a.sem_preco ? 'sem preço' : formatKz(a.valor)}`,
          pesquisa: a.codigo,
        }))}
        valor={null}
        aoPesquisar={setTermo}
        aCarregar={q.isFetching && !q.data}
        placeholderPesquisa="Pesquisar artigo por código ou descrição"
        vazio="Nenhum artigo encontrado."
        largura={520}
        aoMudar={(v) => {
          const a = q.data?.find((x) => x.id === v) ?? detalhes.artigos.get(v)
          if (a) aoEscolher(a)
        }}
        gatilho={
          <Button variant="outline" size="sm">
            <CubeIcon />
            Adicionar artigo
          </Button>
        }
      />
    </div>
  )
}

function AdicionarSubcomposicao({ aoEscolher, excluir }: { aoEscolher: (c: ComposicaoResumo) => void; excluir?: string }) {
  const [termo, setTermo] = useState('')
  const [aberto, setAberto] = useState(false)
  const q = usePesquisaComposicoes(termo, aberto)
  const itens = (q.data ?? []).filter((c) => c.id !== excluir)
  return (
    <div onFocusCapture={() => setAberto(true)} onPointerDownCapture={() => setAberto(true)}>
      <Seletor
        rotulo="Adicionar composição"
        itens={itens.map((c) => ({
          valor: c.id,
          rotulo: c.descricao,
          detalhe: `${c.codigo}, ${formatKz(c.custo_unit)} por ${unidade(c.unidade)}`,
          pesquisa: c.codigo,
        }))}
        valor={null}
        aoPesquisar={setTermo}
        aCarregar={q.isFetching && !q.data}
        placeholderPesquisa="Pesquisar composição"
        vazio="Nenhuma composição encontrada."
        largura={520}
        aoMudar={(v) => {
          const c = itens.find((x) => x.id === v)
          if (c) aoEscolher(c)
        }}
        gatilho={
          <Button variant="outline" size="sm">
            <TreeStructureIcon />
            Adicionar composição
          </Button>
        }
      />
    </div>
  )
}

/**
 * Componentes de uma composição. O subtotal por linha é só uma pré-visualização aos preços
 * atuais; o custo oficial vem do backend depois de guardar.
 */
export function TabelaComponentes({
  linhas,
  detalhes,
  composicaoId,
  aoMudar,
  aoAdicionarArtigo,
  aoAdicionarComposicao,
  mostrarErros,
}: {
  linhas: LinhaForm[]
  detalhes: Detalhes
  composicaoId?: string
  aoMudar: (linhas: LinhaForm[]) => void
  aoAdicionarArtigo: (a: ArtigoPrecoAtual) => void
  aoAdicionarComposicao: (c: ComposicaoResumo) => void
  mostrarErros: boolean
}) {
  const atualizar = (chave: string, rendimento: string) => aoMudar(linhas.map((l) => (l.chave === chave ? { ...l, rendimento } : l)))
  const remover = (chave: string) => aoMudar(linhas.filter((l) => l.chave !== chave))

  return (
    <>
      {linhas.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
          <div className="grid size-11 place-items-center rounded-xl border border-sage-200 bg-sage-50 text-sage-700">
            <StackIcon className="size-5" />
          </div>
          <p className="font-display text-[15px] font-semibold">Sem componentes</p>
          <p className={cn('max-w-sm text-[13px]', mostrarErros ? 'font-medium text-danger' : 'text-muted-foreground')}>
            Adicione artigos (materiais, mão de obra, equipamentos) ou outras composições, com o rendimento por unidade.
          </p>
        </div>
      ) : (
        <Table className="text-[13px]">
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Componente</TableHead>
              <TableHead className="w-[118px] max-lg:hidden">Tipo</TableHead>
              <TableHead className="w-[52px]">Un.</TableHead>
              <TableHead className="w-[120px] text-right">Rendimento</TableHead>
              <TableHead className="w-[124px] text-right">Preço atual</TableHead>
              <TableHead className="w-[124px] text-right">
                <span className="inline-flex items-center gap-1">
                  Subtotal
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <InfoIcon className="size-3.5 cursor-help" aria-label="Sobre o subtotal" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-[240px]">Pré-visualização: rendimento × preço atual. O custo oficial atualiza depois de guardar.</TooltipContent>
                  </Tooltip>
                </span>
              </TableHead>
              <TableHead className="w-10 pr-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <AnimatePresence initial={false}>
              {linhas.map((l) => {
                const art = l.artigo_id ? detalhes.artigos.get(l.artigo_id) : undefined
                const sub = l.subcomposicao_id ? detalhes.composicoes.get(l.subcomposicao_id) : undefined
                const rend = rendimentoValido(l.rendimento)
                const preco = art ? art.valor : sub ? sub.custo_unit : null
                const invalido = mostrarErros && rend === null
                return (
                  <motion.tr
                    key={l.chave}
                    layout
                    initial={{ opacity: 0, backgroundColor: 'rgba(110,143,115,0.14)' }}
                    animate={{ opacity: 1, backgroundColor: 'rgba(110,143,115,0)' }}
                    exit={{ opacity: 0, x: -12, transition: { duration: 0.18 } }}
                    transition={{ duration: 0.6, ease: EASE_OUT }}
                    className="border-b border-border/70"
                  >
                    <TableCell className="max-w-0 min-w-[220px] pl-5">
                      {art ? (
                        <>
                          <Link to={`/precos/${art.id}`} className="block truncate font-medium text-foreground hover:text-primary hover:underline" title={art.descricao}>
                            {art.descricao}
                          </Link>
                          <span className="text-xs text-muted-foreground tabular">{art.codigo}</span>
                        </>
                      ) : sub ? (
                        <>
                          <Link to={`/composicoes/${sub.id}`} className="flex min-w-0 items-center gap-1.5 font-medium text-foreground hover:text-primary hover:underline" title={sub.descricao}>
                            <TreeStructureIcon className="size-3.5 shrink-0 text-bronze-700" />
                            <span className="truncate">{sub.descricao}</span>
                          </Link>
                          <span className="text-xs text-muted-foreground tabular">{sub.codigo}</span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">A carregar</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground max-lg:hidden">
                      {art ? TIPO_ARTIGO[art.tipo] : sub ? <Tag tom="bronze">Composição</Tag> : ''}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{unidade(art?.unidade ?? sub?.unidade)}</TableCell>
                    <TableCell className="text-right">
                      <Input
                        aria-label={`Rendimento de ${art?.descricao ?? sub?.descricao ?? 'componente'}`}
                        inputMode="decimal"
                        value={l.rendimento}
                        onChange={(e) => atualizar(l.chave, e.target.value)}
                        aria-invalid={invalido || undefined}
                        className="ml-auto h-8 w-[104px] text-right tabular"
                      />
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {art?.sem_preco ? <Tag tom="danger">Sem preço</Tag> : <Kz valor={preco} />}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap text-muted-foreground tabular">
                      {rend !== null && preco !== null && preco !== undefined ? formatNumero(rend * preco, 2) : ''}
                    </TableCell>
                    <TableCell className="pr-3">
                      <Button variant="ghost-danger" size="icon-xs" aria-label="Remover componente" onClick={() => remover(l.chave)}>
                        <TrashIcon />
                      </Button>
                    </TableCell>
                  </motion.tr>
                )
              })}
            </AnimatePresence>
          </TableBody>
        </Table>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t px-5 py-3">
        <AdicionarArtigo aoEscolher={aoAdicionarArtigo} detalhes={detalhes} />
        <AdicionarSubcomposicao aoEscolher={aoAdicionarComposicao} excluir={composicaoId} />
        {linhas.length > 0 && <span className="ml-auto text-xs text-muted-foreground">Rendimentos por unidade da composição.</span>}
      </div>
    </>
  )
}
