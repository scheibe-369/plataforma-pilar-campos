import { useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowSquareOutIcon, PencilSimpleIcon, SparkleIcon, StackIcon, SwapIcon, WarningIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ALERTA, EtiquetaAlerta, FONTE_PRECO, ORIGEM_COMPOSICAO, unidade, useCapitulos, useFornecedores } from '@/modules/referencias'
import { ProgressoTarefa, eTerminal, useCriarTarefa, useTarefa } from '@/modules/tarefas'
import type { Orcamento, OrcamentoLinha } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { toastErro } from '@/shared/lib/erros'
import { formatData, formatKz, formatNumero, formatPct, formatQtd } from '@/shared/lib/format'
import { Erro } from '@/shared/ui/Estados'
import { Aviso } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { PainelLateral } from '@/shared/ui/PainelLateral'
import { Seletor } from '@/shared/ui/Seletor'
import { Tag } from '@/shared/ui/Tag'
import { useComponentesLinha, useComposicaoResumo, usePesquisaComposicoes, useTrocarComposicao } from '../api'

function Secao({ titulo, children, acoes }: { titulo: string; children: ReactNode; acoes?: ReactNode }) {
  return (
    <section className="mb-7 last:mb-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-display text-[14px] font-semibold text-foreground">{titulo}</h3>
        {acoes}
      </div>
      {children}
    </section>
  )
}

/** Escolher uma composição existente (pesquisa no servidor). */
function EscolherComposicao({
  linha,
  gatilho,
}: {
  linha: OrcamentoLinha
  gatilho: ReactNode
}) {
  const [termo, setTermo] = useState('')
  const q = usePesquisaComposicoes(termo, true)
  const trocar = useTrocarComposicao()
  return (
    <Seletor
      rotulo="Escolher composição"
      gatilho={gatilho}
      largura={460}
      valor={linha.composicao_id}
      aoPesquisar={setTermo}
      aCarregar={q.isFetching && !q.data}
      placeholderPesquisa="Pesquisar por código ou descrição"
      vazio="Nenhuma composição encontrada."
      itens={(q.data ?? []).map((c) => ({
        valor: c.id,
        rotulo: `${c.codigo} · ${c.descricao}`,
        detalhe: `${unidade(c.unidade)}${c.unidade !== linha.unidade ? ' (unidade diferente da linha)' : ''} · ${formatKz(c.custo_unit)} · ${ORIGEM_COMPOSICAO[c.origem]}${
          c.estado === 'por_confirmar' ? ', por confirmar' : ''
        }`,
      }))}
      aoMudar={async (id, item) => {
        try {
          await trocar.mutateAsync({ orcamento_linha_id: linha.id, composicao_id: id })
          toast.success('Composição trocada', { description: item.rotulo })
        } catch (e) {
          toastErro(e)
        }
      }}
    />
  )
}

/** Painel lateral de uma linha do orçamento (PRD T7, "Abrir uma linha"). */
export function PainelLinha({
  linha,
  aberto,
  orcamento,
  editavel,
  aoFechar,
}: {
  linha: OrcamentoLinha | null
  aberto: boolean
  orcamento: Orcamento
  editavel: boolean
  aoFechar: () => void
}) {
  const comp = useComposicaoResumo(linha?.composicao_id)
  const componentes = useComponentesLinha(linha?.id)
  const { data: fornecedores } = useFornecedores()
  const { data: caps } = useCapitulos()
  const criarTarefa = useCriarTarefa()
  const [tarefaId, setTarefaId] = useState<string | null>(null)
  const { data: tarefa } = useTarefa(tarefaId)
  const aPropor = !!tarefa && !eTerminal(tarefa.estado)

  if (!linha) return null

  const cap = caps?.find((c) => c.id === linha.capitulo_id)
  const c = comp.data
  const semComposicao = !linha.composicao_id
  const podeProporDeNovo = editavel && (semComposicao || c?.origem === 'ia')

  async function proporDeNovo() {
    try {
      const id = await criarTarefa.mutateAsync({ tipo: 'propor_composicao', projeto_id: orcamento.projeto_id, parametros: { orcamento_linha_id: linha!.id } })
      setTarefaId(id)
    } catch (e) {
      toastErro(e)
    }
  }

  const botaoEscolher = (
    <Button variant="outline" size="sm">
      <StackIcon />
      Escolher composição existente
    </Button>
  )

  const nomeFornecedor = (id: string | null) => (id ? (fornecedores?.find((f) => f.id === id)?.nome ?? '') : '')

  return (
    <PainelLateral
      aberto={aberto}
      aoMudar={(v) => !v && aoFechar()}
      largura="xl"
      titulo={linha.descricao}
      descricao={
        <span className="flex flex-wrap items-center gap-2">
          <span>{cap ? `${cap.codigo} · ${cap.nome}` : 'Capítulo'}</span>
          <span className="text-muted-foreground/60">·</span>
          <span className="tabular">
            {formatQtd(linha.quantidade)} {unidade(linha.unidade)}
          </span>
          {linha.alertas.map((a) => (
            <EtiquetaAlerta key={a} alerta={a} curta />
          ))}
        </span>
      }
    >
      {tarefa && (
        <div className="mb-5">
          <ProgressoTarefa tarefa={tarefa} />
        </div>
      )}

      <Secao titulo="Composição">
        {semComposicao ? (
          <Aviso
            tom="danger"
            icone={<WarningIcon weight="fill" />}
            titulo="Esta linha não tem composição"
          >
            <p>Sem composição não há custo. Peça uma proposta à IA ou escolha uma composição do banco.</p>
            {editavel && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={proporDeNovo} loading={criarTarefa.isPending || aPropor}>
                  <SparkleIcon />
                  Propor de novo com IA
                </Button>
                <EscolherComposicao linha={linha} gatilho={botaoEscolher} />
              </div>
            )}
          </Aviso>
        ) : comp.isPending ? (
          <Skeleton className="h-24" />
        ) : comp.isError ? (
          <Erro erro={comp.error} aoTentar={() => void comp.refetch()} />
        ) : c ? (
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ ease: EASE_OUT }} className="rounded-xl border bg-card">
            <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5">
              <div className="min-w-0">
                <div className="mb-1 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md border bg-muted/50 px-1.5 py-0.5 text-xs font-medium text-muted-foreground tabular">{c.codigo}</span>
                  <Tag tom={c.origem === 'ia' ? 'bronze' : 'outline'} icone={c.origem === 'ia' ? <SparkleIcon /> : undefined}>
                    {ORIGEM_COMPOSICAO[c.origem]}
                  </Tag>
                  <Tag tom={c.estado === 'confirmada' ? 'ok' : 'warn'}>{c.estado === 'confirmada' ? 'Confirmada' : 'Por confirmar'}</Tag>
                </div>
                <p className="text-sm font-medium text-foreground">{c.descricao}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Custo atual da composição: <span className="tabular">{formatKz(c.custo_unit)}</span> por {unidade(c.unidade)}
                  {c.unidade !== linha.unidade && <span className="text-warn"> · unidade diferente da linha</span>}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {editavel && (
                  <EscolherComposicao
                    linha={linha}
                    gatilho={
                      <Button variant="outline" size="sm">
                        <SwapIcon />
                        Trocar composição
                      </Button>
                    }
                  />
                )}
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/composicoes/${c.id}`}>
                    <PencilSimpleIcon />
                    Editar composição
                  </Link>
                </Button>
              </div>
            </div>
            {c.origem === 'ia' && c.justificacao && (
              <div className="border-t bg-bronze-50/60 px-4 py-3 text-[13px] leading-relaxed text-bronze-700">
                <p className="mb-0.5 flex items-center gap-1.5 font-semibold">
                  <SparkleIcon className="size-3.5" /> Proposta pela IA
                </p>
                {c.justificacao}
              </div>
            )}
            {podeProporDeNovo && (
              <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-[13px] text-muted-foreground">
                A proposta não serve?
                <Button variant="ghost" size="sm" onClick={proporDeNovo} loading={criarTarefa.isPending || aPropor}>
                  <SparkleIcon />
                  Propor de novo com IA
                </Button>
              </div>
            )}
          </motion.div>
        ) : null}
      </Secao>

      {!semComposicao && (
        <Secao titulo="Componentes">
          {componentes.isPending ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-9" />
              ))}
            </div>
          ) : componentes.isError ? (
            <Erro erro={componentes.error} aoTentar={() => void componentes.refetch()} />
          ) : (
            <div className="overflow-hidden rounded-xl border">
              <table className="w-full text-[13px]">
                <thead className="bg-muted/40 text-xs text-muted-foreground">
                  <tr className="h-9">
                    <th className="px-3 text-left font-medium">Artigo</th>
                    <th className="px-2 text-left font-medium">Un.</th>
                    <th className="px-2 text-right font-medium">Rendimento</th>
                    <th className="px-2 text-right font-medium">Preço unit.</th>
                    <th className="px-2 text-left font-medium">Fonte e data</th>
                    <th className="px-2 text-left font-medium">Fornecedor</th>
                    <th className="px-3 text-right font-medium">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {componentes.data.map((k) => {
                    const sinal = k.alertas.length > 0
                    return (
                      <tr key={k.id} className={cn('border-t border-border/60 align-top', sinal && 'bg-danger-bg/25')}>
                        <td className="px-3 py-2">
                          <p className="text-foreground">{k.descricao}</p>
                          {sinal && (
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              {k.alertas.map((a) => (
                                <Tag key={a} tom={ALERTA[a].tom}>
                                  {ALERTA[a].curto}
                                </Tag>
                              ))}
                              {k.artigo_id && (
                                <Link to={`/precos/${k.artigo_id}`} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                                  Ver artigo <ArrowSquareOutIcon className="size-3" />
                                </Link>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-2 py-2 text-muted-foreground">{unidade(k.unidade)}</td>
                        <td className="px-2 py-2 text-right tabular">{formatNumero(k.rendimento, 4, 0)}</td>
                        <td className="px-2 py-2 text-right whitespace-nowrap tabular">{k.alertas.includes('sem_preco') ? 'Sem preço' : formatKz(k.preco_unit)}</td>
                        <td className="px-2 py-2 text-muted-foreground">
                          {k.fonte ? FONTE_PRECO[k.fonte] : ''}
                          {k.data_preco && <span className={cn('block text-xs tabular', k.alertas.includes('preco_antigo') && 'font-medium text-neutral')}>{formatData(k.data_preco)}</span>}
                        </td>
                        <td className="max-w-[150px] px-2 py-2 text-muted-foreground">
                          <span className="line-clamp-2">{nomeFornecedor(k.fornecedor_id)}</span>
                        </td>
                        <td className="px-3 py-2 text-right font-medium whitespace-nowrap tabular">{formatKz(k.subtotal)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Secao>
      )}

      <Secao titulo="Resumo">
        <div className="grid grid-cols-2 gap-4">
          <dl className="flex flex-col gap-2 rounded-xl border px-4 py-3 text-[13px]">
            <p className="mb-0.5 text-xs font-medium text-muted-foreground">Por {unidade(linha.unidade)}</p>
            {[
              ['Material', linha.custo_material_unit],
              ['Mão de obra', linha.custo_mo_unit],
              ['Meios auxiliares', linha.custo_aux_unit],
              ['Custo', linha.custo_unit],
            ].map(([r, v]) => (
              <div key={r as string} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{r}</dt>
                <dd className="tabular">{formatKz(v as number)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Margem</dt>
              <dd className="tabular">{formatPct(linha.margem_pct)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t pt-2 font-medium">
              <dt>Preço de venda</dt>
              <dd className="tabular">{formatKz(linha.preco_venda_unit)}</dd>
            </div>
          </dl>
          <dl className="flex flex-col gap-2 rounded-xl border px-4 py-3 text-[13px]">
            <p className="mb-0.5 text-xs font-medium text-muted-foreground">
              Para {formatQtd(linha.quantidade)} {unidade(linha.unidade)}
            </p>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Custo</dt>
              <dd className="tabular">{formatKz(linha.total_custo)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Margem</dt>
              <dd className="tabular">{formatKz(linha.total_venda - linha.total_custo)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Horas de mão de obra</dt>
              <dd className="tabular">{formatNumero(linha.horas_mo, 1, 0)} h</dd>
            </div>
            <div className="mt-auto flex justify-between gap-3 border-t pt-2 font-medium">
              <dt>Venda</dt>
              <dd className="tabular">{formatKz(linha.total_venda)}</dd>
            </div>
          </dl>
        </div>
        {orcamento.estado === 'rascunho' && orcamento.desatualizado && (
          <p className="mt-3 text-xs text-muted-foreground">Os valores desta linha só mudam depois de recalcular o orçamento.</p>
        )}
      </Secao>
    </PainelLateral>
  )
}
