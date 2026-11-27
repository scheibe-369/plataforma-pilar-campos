import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  CalendarBlankIcon,
  InfoIcon,
  LockSimpleIcon,
  MicrosoftExcelLogoIcon,
  ShoppingCartIcon,
  StorefrontIcon,
  WarningCircleIcon,
  WarningIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useOrcamentosDoProjeto, useProjetoAtual } from '@/modules/projetos'
import { useFornecedores } from '@/modules/referencias'
import { ProgressoTarefa } from '@/modules/tarefas'
import type { Orcamento } from '@/shared/api'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { cn } from '@/shared/lib/cn'
import { toastErro } from '@/shared/lib/erros'
import { formatData, plural } from '@/shared/lib/format'
import { Confirmacao } from '@/shared/ui/Confirmacao'
import { Erro, TabelaEsqueleto, Vazio } from '@/shared/ui/Estados'
import { Aviso, Cartao, Pesquisa } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Kz } from '@/shared/ui/Numero'
import { Segmentado } from '@/shared/ui/Segmentado'
import { Tag } from '@/shared/ui/Tag'
import { useArtigosDaLista, useLinhasCompras, useTemCronograma } from '../api'
import { ResumoCompras } from '../components/ResumoCompras'
import { TabelaCompras } from '../components/TabelaCompras'
import { useGeracao } from '../hooks/useGeracao'
import { exportarCompras } from '../utils/exportar'
import { agruparPorFornecedor, idsDosArtigos, porDataLimite, urgencia, URGENCIAS, type LinhaVista } from '../utils/grupos'

type Vista = 'fornecedor' | 'data'

const AVISO_PROVISORIO = 'Lista de compras provisória: não corresponde ao último orçamento emitido. Gere de novo.'

function descreverOrigem(o: Orcamento) {
  return o.estado === 'emitido' ? `orçamento v${o.versao}, emitido em ${formatData(o.emitido_em)}` : `rascunho do orçamento v${o.versao}`
}

/** T10 · Compras: o que comprar, a quem e até quando. Uso interno. */
export function ComprasPage() {
  const projeto = useProjetoAtual()
  const orcs = useOrcamentosDoProjeto(projeto.id)
  const linhasQ = useLinhasCompras(projeto.id)
  const ids = useMemo(() => idsDosArtigos(linhasQ.data ?? []), [linhasQ.data])
  const artigosQ = useArtigosDaLista(ids)
  const fornQ = useFornecedores()
  const cronQ = useTemCronograma(projeto.id)
  const geracao = useGeracao(projeto.id, 'gerar_compras')
  const [vista, setVista] = useState<Vista>('fornecedor')
  const [pesquisa, setPesquisa] = useState('')
  const termo = useDebounce(pesquisa, 200)
  const [confirmar, setConfirmar] = useState(false)
  const [aExportar, setAExportar] = useState(false)

  const itens: LinhaVista[] = useMemo(() => {
    const artigos = artigosQ.data
    const forn = new Map((fornQ.data ?? []).map((f) => [f.id, f]))
    return (linhasQ.data ?? []).map((linha) => ({
      linha,
      artigo: artigos?.get(linha.artigo_id),
      fornecedor: linha.fornecedor_id ? forn.get(linha.fornecedor_id) : undefined,
    }))
  }, [linhasQ.data, artigosQ.data, fornQ.data])

  const filtrados = useMemo(() => {
    const t = termo.trim().toLowerCase()
    if (!t) return itens
    return itens.filter((i) => `${i.artigo?.codigo ?? ''} ${i.artigo?.descricao ?? ''} ${i.fornecedor?.nome ?? ''}`.toLowerCase().includes(t))
  }, [itens, termo])

  const aCarregar = orcs.isPending || linhasQ.isPending || fornQ.isPending || cronQ.isPending || (ids.length > 0 && artigosQ.isPending)
  if (aCarregar) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[92px] rounded-xl" />
          ))}
        </div>
        <Cartao>
          <TabelaEsqueleto colunas={7} linhas={8} />
        </Cartao>
      </div>
    )
  }
  const erroQ = orcs.error ?? linhasQ.error ?? fornQ.error ?? cronQ.error ?? artigosQ.error
  if (erroQ) {
    return (
      <Cartao>
        <Erro
          erro={erroQ}
          aoTentar={() => {
            void orcs.refetch()
            void linhasQ.refetch()
            void fornQ.refetch()
            void cronQ.refetch()
            void artigosQ.refetch()
          }}
        />
      </Cartao>
    )
  }

  const lista = orcs.data!
  const referencia = lista.find((o) => o.estado === 'emitido') ?? lista.find((o) => o.estado === 'rascunho') ?? null
  const temLinhas = itens.length > 0
  const origem = temLinhas ? (lista.find((o) => o.id === itens[0].linha.orcamento_id) ?? referencia) : referencia
  const provisorio = itens.some((i) => i.linha.provisorio)
  const temCronograma = cronQ.data === true
  const fornecedores = fornQ.data ?? []

  async function gerar() {
    try {
      await geracao.gerar()
    } catch (e) {
      toastErro(e)
    }
  }

  const progresso = (
    <AnimatePresence>
      {geracao.emCurso && geracao.tarefa && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
          <ProgressoTarefa tarefa={geracao.tarefa} />
        </motion.div>
      )}
    </AnimatePresence>
  )

  const avisoErro = geracao.erro && (
    <Aviso
      tom="danger"
      icone={<WarningCircleIcon weight="fill" />}
      titulo="Não foi possível gerar a lista de compras"
      acoes={
        <Button variant="ghost" size="sm" onClick={geracao.dispensarErro}>
          Fechar
        </Button>
      }
    >
      {geracao.erro.erro ?? geracao.erro.mensagem}
    </Aviso>
  )

  const notaInterna = (
    <Aviso tom="neutral" icone={<LockSimpleIcon weight="fill" />}>
      <span className="font-medium">Uso interno. Não enviar ao cliente.</span>
    </Aviso>
  )

  /* ───────── Sem orçamento ───────── */
  if (!referencia && !temLinhas) {
    return (
      <Cartao>
        <Vazio
          icone={<ShoppingCartIcon />}
          titulo="Ainda não há orçamento para comprar."
          descricao="A lista de compras soma os materiais do orçamento emitido mais recente ou, sem nenhum, do rascunho. Orçamente primeiro."
          acoes={
            <Button asChild>
              <Link to={`/projetos/${projeto.id}/orcamento`}>
                Ir para o orçamento
                <ArrowRightIcon />
              </Link>
            </Button>
          }
        />
      </Cartao>
    )
  }

  /* ───────── Orçamento sem lista ───────── */
  if (!temLinhas) {
    return (
      <div className="flex flex-col gap-4">
        {notaInterna}
        {avisoErro}
        <Cartao>
          <Vazio
            icone={<ShoppingCartIcon />}
            titulo="Ainda não há lista de compras."
            descricao={
              <>
                A lista é gerada a partir do {descreverOrigem(referencia!)}: soma os materiais de todas as linhas, abate o stock dos armazéns e propõe o fornecedor do preço atual.
                {temCronograma ? ' As datas limite saem do cronograma.' : ' Sem cronograma, a lista sai sem datas limite.'}
              </>
            }
            acoes={
              <Button onClick={gerar} loading={geracao.aCriar || geracao.emCurso} disabled={geracao.emCurso}>
                <ShoppingCartIcon />
                Gerar lista de compras
              </Button>
            }
          />
          {geracao.emCurso && <div className="mx-auto max-w-md px-6 pb-8">{progresso}</div>}
        </Cartao>
      </div>
    )
  }

  /* ───────── Com lista ───────── */
  const grupos = agruparPorFornecedor(filtrados)
  const porUrgencia = URGENCIAS.map((u) => ({ ...u, itens: filtrados.filter((i) => urgencia(i.linha.data_limite) === u.chave).sort(porDataLimite) })).filter(
    (u) => u.itens.length > 0,
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <AnimatePresence>
          {provisorio && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ ease: EASE_OUT }}>
              <Aviso
                tom="warn"
                icone={<WarningIcon weight="fill" />}
                acoes={
                  <Button size="sm" variant="outline" onClick={() => setConfirmar(true)} disabled={geracao.emCurso}>
                    <ArrowClockwiseIcon />
                    Gerar de novo
                  </Button>
                }
              >
                {AVISO_PROVISORIO}
              </Aviso>
            </motion.div>
          )}
        </AnimatePresence>
        {!temCronograma && (
          <Aviso
            tom="sage"
            icone={<CalendarBlankIcon />}
            acoes={
              <Button asChild size="sm" variant="outline">
                <Link to={`/projetos/${projeto.id}/cronograma`}>Ir para o cronograma</Link>
              </Button>
            }
          >
            A data limite só aparece quando houver cronograma. Ao gerar ou recalcular o cronograma, as datas limite desta lista atualizam-se sozinhas.
          </Aviso>
        )}
        {notaInterna}
        {avisoErro}
        {progresso}
      </div>

      <ResumoCompras itens={itens} temCronograma={temCronograma} />

      <div className="flex flex-wrap items-center gap-3">
        <Segmentado
          rotulo="Agrupar a lista"
          valor={vista}
          aoMudar={setVista}
          opcoes={[
            { valor: 'fornecedor', rotulo: 'Por fornecedor' },
            { valor: 'data', rotulo: 'Por data limite' },
          ]}
        />
        <Pesquisa valor={pesquisa} aoMudar={setPesquisa} placeholder="Pesquisar artigo ou fornecedor" className="max-w-xs" />
        <span className="text-[13px] text-muted-foreground">{origem && `A partir do ${descreverOrigem(origem)}`}</span>
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            loading={aExportar}
            onClick={async () => {
              setAExportar(true)
              try {
                await exportarCompras(projeto, agruparPorFornecedor(itens), provisorio)
              } catch (e) {
                toastErro(e, 'Não foi possível gerar o Excel.')
              } finally {
                setAExportar(false)
              }
            }}
          >
            <MicrosoftExcelLogoIcon />
            Exportar Excel
          </Button>
          <Button size="sm" onClick={() => setConfirmar(true)} loading={geracao.aCriar} disabled={geracao.emCurso}>
            <ArrowClockwiseIcon />
            Gerar de novo
          </Button>
        </div>
      </div>

      {filtrados.length === 0 ? (
        <Cartao>
          <Vazio
            compacto
            icone={<InfoIcon />}
            titulo="Nenhum artigo corresponde à pesquisa"
            acoes={
              <Button variant="outline" size="sm" onClick={() => setPesquisa('')}>
                Limpar pesquisa
              </Button>
            }
          />
        </Cartao>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={vista}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="flex flex-col gap-5"
          >
            {vista === 'fornecedor'
              ? grupos.map((g, i) => (
                  <motion.div key={g.chave} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04, ease: EASE_OUT }}>
                    <Cartao className="overflow-hidden">
                      <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5', !g.fornecedor && 'bg-warn-bg/50')}>
                        <div className="flex min-w-0 items-center gap-3">
                          <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', g.fornecedor ? 'bg-sage-100 text-sage-700' : 'bg-warn-bg text-warn')}>
                            <StorefrontIcon className="size-[18px]" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="truncate font-display text-[15px] font-semibold">{g.fornecedor?.nome ?? 'Por definir'}</h2>
                              {g.fornecedor ? (
                                g.fornecedor.prazo_entrega_dias !== null ? (
                                  <Tag tom="outline">Entrega em {plural(g.fornecedor.prazo_entrega_dias, 'dia', 'dias')}</Tag>
                                ) : (
                                  <Link to={`/fornecedores?id=${g.fornecedor.id}`}>
                                    <Tag tom="warn">Sem prazo definido</Tag>
                                  </Link>
                                )
                              ) : (
                                <Tag tom="warn">Escolha um fornecedor em cada artigo</Tag>
                              )}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              {g.fornecedor ? [g.fornecedor.email, g.fornecedor.telefone].filter(Boolean).join(' · ') : 'Artigos sem fornecedor no preço atual'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">{plural(g.linhas.length, 'artigo', 'artigos')} · subtotal</p>
                          <Kz valor={g.subtotal} className="font-display text-base font-semibold" />
                        </div>
                      </div>
                      <TabelaCompras itens={g.linhas} fornecedores={fornecedores} temCronograma={temCronograma} mostrarFornecedor={false} />
                    </Cartao>
                  </motion.div>
                ))
              : porUrgencia.map((u, i) => (
                  <motion.div key={u.chave} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, ease: EASE_OUT }}>
                    <Cartao className="overflow-hidden">
                      <div
                        className={cn(
                          'flex items-center justify-between gap-3 border-b px-5 py-3',
                          (u.chave === 'passou' || u.chave === 'proxima') && 'bg-danger-bg/60',
                        )}
                      >
                        <h2 className={cn('font-display text-[15px] font-semibold', (u.chave === 'passou' || u.chave === 'proxima') && 'text-danger')}>{u.titulo}</h2>
                        <p className="text-xs text-muted-foreground">
                          {plural(u.itens.length, 'artigo', 'artigos')} · <Kz valor={u.itens.reduce((s, x) => s + x.linha.total, 0)} className="font-medium text-foreground" />
                        </p>
                      </div>
                      <TabelaCompras itens={u.itens} fornecedores={fornecedores} temCronograma={temCronograma} mostrarFornecedor />
                    </Cartao>
                  </motion.div>
                ))}
          </motion.div>
        </AnimatePresence>
      )}

      <Confirmacao
        aberto={confirmar}
        aoMudar={setConfirmar}
        titulo="Gerar a lista de compras de novo?"
        descricao={
          <>
            Voltar a gerar <strong className="text-foreground">substitui todas as linhas</strong>, incluindo fornecedores escolhidos à mão, quantidades alteradas e os interruptores de
            stock. Usa o {referencia ? descreverOrigem(referencia) : 'orçamento mais recente'}.
          </>
        }
        rotuloConfirmar="Gerar de novo"
        aoConfirmar={() => geracao.gerar()}
      />
    </div>
  )
}
