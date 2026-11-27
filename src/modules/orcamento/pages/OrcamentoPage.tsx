import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  CalculatorIcon,
  CopySimpleIcon,
  FileTextIcon,
  FunnelSimpleXIcon,
  ListBulletsIcon,
  SealCheckIcon,
  WarningIcon,
} from '@phosphor-icons/react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useOrcamentosDoProjeto, useProjetoAtual } from '@/modules/projetos'
import { useNomeUtilizador } from '@/modules/referencias'
import { ProgressoTarefa, eTerminal, useCriarTarefa, useTarefa, useTarefaAtiva } from '@/modules/tarefas'
import type { Orcamento } from '@/shared/api'
import { toastErro } from '@/shared/lib/erros'
import { formatData, formatDataHora, formatPct } from '@/shared/lib/format'
import { Confirmacao } from '@/shared/ui/Confirmacao'
import { Erro, TabelaEsqueleto, Vazio } from '@/shared/ui/Estados'
import { Aviso, Campo, Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Tag } from '@/shared/ui/Tag'
import { useAtualizarOrcamento, useCapitulosOrcamento, useEmitirOrcamento, useEstadoMapa, useLinhasOrcamento, useNovaVersao } from '../api'
import { CaixaAlertas } from '../components/CaixaAlertas'
import { CampoPercentagem, CampoTextoGuardar } from '../components/CamposGuardar'
import { PainelLinha } from '../components/PainelLinha'
import { TabelaOrcamento } from '../components/TabelaOrcamento'
import { TotaisOrcamento } from '../components/TotaisOrcamento'
import { contarAlertas, eFiltroValido, faltasParaEmitir, textoContagem, type FiltroAlerta } from '../utils/alertas'

function rotuloVersao(o: Orcamento) {
  return `Versão ${o.versao}`
}

/** Acompanha a tarefa "orcamentar": a que este ecrã iniciou ou a que já estava a correr. */
function useTarefaOrcamentar(projetoId: string) {
  const ativa = useTarefaAtiva(projetoId)
  const [propria, setPropria] = useState<string | null>(null)
  const seguida = propria ?? (ativa.data?.tipo === 'orcamentar' ? ativa.data.id : null)
  const { data: tarefa } = useTarefa(seguida)
  const criar = useCriarTarefa()

  useEffect(() => {
    if (!propria || !tarefa || !eTerminal(tarefa.estado)) return
    const t = setTimeout(() => setPropria(null), 9000)
    return () => clearTimeout(t)
  }, [propria, tarefa])

  async function iniciar() {
    try {
      const id = await criar.mutateAsync({ tipo: 'orcamentar', projeto_id: projetoId })
      setPropria(id)
    } catch (e) {
      toastErro(e)
    }
  }
  const aCorrer = criar.isPending || (!!tarefa && !eTerminal(tarefa.estado))
  return { tarefa: seguida ? tarefa : undefined, iniciar, aCorrer }
}

/** T7 · Orçamento: ver e ajustar custo, margem e preço de venda, e emitir. */
export function OrcamentoPage() {
  const projeto = useProjetoAtual()
  const [params, setParams] = useSearchParams()
  const navegar = useNavigate()
  const orcs = useOrcamentosDoProjeto(projeto.id)
  const mapa = useEstadoMapa(projeto.id)
  const nome = useNomeUtilizador()
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null)
  const [linhaId, setLinhaId] = useState<string | null>(null)
  const [painelAberto, setPainelAberto] = useState(false)
  const [confirmarEmitir, setConfirmarEmitir] = useState(false)
  const { tarefa, iniciar, aCorrer } = useTarefaOrcamentar(projeto.id)

  const atualizar = useAtualizarOrcamento()
  const emitir = useEmitirOrcamento()
  const novaVersao = useNovaVersao()

  const lista = useMemo(() => orcs.data ?? [], [orcs.data])
  const rascunho = lista.find((o) => o.estado === 'rascunho')
  const orc = lista.find((o) => o.id === selecionadoId) ?? rascunho ?? lista[0]
  const editavel = orc?.estado === 'rascunho'

  const linhas = useLinhasOrcamento(orc?.id)
  const capsOrc = useCapitulosOrcamento(orc?.id)

  // Quando a tarefa termina, volta à versão automática (o rascunho novo ou atualizado).
  const estadoTarefa = tarefa?.estado
  useEffect(() => {
    if (estadoTarefa && eTerminal(estadoTarefa)) setSelecionadoId(null)
  }, [estadoTarefa])

  const param = params.get('alerta')
  const filtro: FiltroAlerta | null = eFiltroValido(param) ? param : null
  const definirFiltro = (f: FiltroAlerta | null) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (f) n.set('alerta', f)
        else n.delete('alerta')
        return n
      },
      { replace: true },
    )

  const contagem = useMemo(() => contarAlertas(linhas.data ?? []), [linhas.data])
  const faltas = orc ? faltasParaEmitir(contagem, orc.desatualizado) : []
  const linhaAberta = linhas.data?.find((l) => l.id === linhaId) ?? null

  /* ───────── Carregar / erro / vazio ───────── */

  if (orcs.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-10 w-full" />
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-[76px]" />
          ))}
        </div>
        <Cartao>
          <TabelaEsqueleto colunas={8} linhas={8} />
        </Cartao>
      </div>
    )
  }
  if (orcs.isError) return <Erro erro={orcs.error} aoTentar={() => void orcs.refetch()} />

  if (!orc) {
    const confirmadas = mapa.data?.confirmadas ?? 0
    return (
      <div className="flex flex-col gap-4">
        {tarefa && <ProgressoTarefa tarefa={tarefa} />}
        <Cartao>
          {mapa.isPending ? (
            <TabelaEsqueleto colunas={4} linhas={3} />
          ) : confirmadas === 0 ? (
            <Vazio
              icone={<ListBulletsIcon />}
              titulo="Confirme o mapa de quantidades para orçamentar."
              descricao="O orçamento usa só as linhas confirmadas do mapa."
              acoes={
                <Button asChild>
                  <Link to={`/projetos/${projeto.id}/quantificacao`}>
                    Ir para a quantificação
                    <ArrowRightIcon />
                  </Link>
                </Button>
              }
            />
          ) : (
            <Vazio
              icone={<CalculatorIcon />}
              titulo="Ainda não há orçamento"
              descricao={
                <>
                  O cálculo usa as {confirmadas} linhas confirmadas do mapa e os preços atuais.
                  {mapa.data!.porConfirmar > 0 && ` ${mapa.data!.porConfirmar} linhas por confirmar ficam de fora.`} Linhas sem composição recebem uma proposta da IA.
                </>
              }
              acoes={
                <Button onClick={iniciar} loading={aCorrer}>
                  <CalculatorIcon />
                  Orçamentar
                </Button>
              }
            />
          )}
        </Cartao>
      </div>
    )
  }

  /* ───────── Ações ───────── */

  async function fazerNovaVersao() {
    try {
      const n = await novaVersao.mutateAsync(orc!.id)
      setSelecionadoId(n.id)
      toast.success(`Versão ${n.versao} criada em rascunho`, { description: 'Com os mesmos preços até recalcular.' })
    } catch (e) {
      toastErro(e)
    }
  }

  const botaoEmitir = (
    <Button onClick={() => setConfirmarEmitir(true)} disabled={faltas.length > 0 || aCorrer || linhas.isPending}>
      <SealCheckIcon />
      Emitir orçamento
    </Button>
  )

  return (
    <div className="flex flex-col gap-5">
      {/* Barra de versão e ações */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Select value={orc.id} onValueChange={setSelecionadoId}>
            <SelectTrigger className="w-[260px]" aria-label="Versão do orçamento">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {lista.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {rotuloVersao(o)}
                  <span className="text-muted-foreground">{o.estado === 'emitido' ? ` · emitida ${formatData(o.emitido_em)}` : ' · rascunho'}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <AnimatePresence mode="wait">
            <motion.span key={`${orc.id}-${orc.estado}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <Tag tom={orc.estado === 'emitido' ? 'ok' : 'outline'} tamanho="md">
                {orc.estado === 'emitido' ? 'Emitido' : 'Rascunho'}
              </Tag>
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editavel ? (
            <>
              <Button variant={orc.desatualizado ? 'default' : 'outline'} onClick={iniciar} loading={aCorrer}>
                {!aCorrer && <ArrowsClockwiseIcon />}
                Recalcular
              </Button>
              {faltas.length > 0 ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0}>{botaoEmitir}</span>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">Para emitir, falta: {faltas.join(', ')}.</TooltipContent>
                </Tooltip>
              ) : (
                botaoEmitir
              )}
            </>
          ) : (
            <>
              <Button variant="outline" asChild>
                <Link to={`/projetos/${projeto.id}/proposta`}>
                  <FileTextIcon />
                  Ver proposta
                </Link>
              </Button>
              {rascunho ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0}>
                      <Button disabled>
                        <CopySimpleIcon />
                        Nova versão
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">Já existe um rascunho (versão {rascunho.versao}). Só pode haver um rascunho por projeto.</TooltipContent>
                </Tooltip>
              ) : (
                <Button onClick={fazerNovaVersao} loading={novaVersao.isPending}>
                  <CopySimpleIcon />
                  Nova versão
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {editavel && faltas.length > 0 && !orc.desatualizado && (
        <p className="-mt-2 text-right text-[13px] text-muted-foreground">
          Para emitir, falta resolver: <span className="text-danger">{faltas.join(', ')}</span>.
        </p>
      )}

      <AnimatePresence>
        {tarefa && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ ease: EASE_OUT }}>
            <ProgressoTarefa tarefa={tarefa} />
          </motion.div>
        )}
      </AnimatePresence>

      {editavel && orc.desatualizado && (
        <Aviso
          tom="warn"
          icone={<WarningIcon weight="fill" />}
          acoes={
            <Button size="sm" onClick={iniciar} loading={aCorrer}>
              {!aCorrer && <ArrowsClockwiseIcon />}
              Recalcular
            </Button>
          }
        >
          O mapa, uma composição ou um preço mudou desde o último cálculo. Recalcule antes de emitir.
        </Aviso>
      )}

      {orc.estado === 'emitido' && (
        <Aviso tom="sage" icone={<SealCheckIcon weight="fill" />}>
          Emitido em {formatDataHora(orc.emitido_em)}
          {nome(orc.emitido_por) && ` por ${nome(orc.emitido_por)}`}. Só de leitura, com os preços congelados. Para mudar, crie uma nova versão.
        </Aviso>
      )}

      {/* Parâmetros */}
      <Cartao>
        <CartaoCabecalho
          titulo="Margem, IVA e condições"
          descricao={editavel ? 'Gravam ao sair do campo e recalculam os totais com os preços deste rascunho.' : 'Valores desta versão emitida.'}
        />
        <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-6 px-5 py-4 max-lg:grid-cols-2">
          <Campo rotulo="Margem geral" htmlFor="margem-geral">
            {editavel ? (
              <CampoPercentagem
                id="margem-geral"
                rotulo="Margem geral"
                valor={orc.margem_pct}
                aoGuardar={(v) => atualizar.mutateAsync({ orcamento_id: orc.id, margem_pct: v ?? 0 })}
              />
            ) : (
              <p className="text-sm font-medium tabular">{formatPct(orc.margem_pct)}</p>
            )}
          </Campo>
          <Campo rotulo="IVA" htmlFor="iva">
            {editavel ? (
              <CampoPercentagem id="iva" rotulo="IVA" valor={orc.iva_pct} aoGuardar={(v) => atualizar.mutateAsync({ orcamento_id: orc.id, iva_pct: v ?? 0 })} />
            ) : (
              <p className="text-sm font-medium tabular">{formatPct(orc.iva_pct)}</p>
            )}
          </Campo>
          <Campo rotulo="Condições da proposta" htmlFor="condicoes" className="max-lg:col-span-2" ajuda={editavel ? 'Aparecem no fim da proposta ao cliente.' : undefined}>
            {editavel ? (
              <CampoTextoGuardar
                id="condicoes"
                rotulo="Condições da proposta"
                valor={orc.condicoes ?? ''}
                linhas={4}
                aoGuardar={(v) => atualizar.mutateAsync({ orcamento_id: orc.id, condicoes: v })}
              />
            ) : (
              <p className="text-sm whitespace-pre-line text-muted-foreground">{orc.condicoes || 'Sem condições.'}</p>
            )}
          </Campo>
        </div>
      </Cartao>

      <TotaisOrcamento orcamento={orc} />

      {linhas.data && <CaixaAlertas contagem={contagem} filtro={filtro} aoFiltrar={definirFiltro} />}

      <Cartao className="overflow-hidden">
        <CartaoCabecalho
          titulo="Linhas do orçamento"
          descricao="Agrupadas por capítulo. Clique numa linha para ver a composição e os componentes."
          acoes={
            filtro && (
              <motion.div initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2">
                <Tag tom={filtro === 'preco_antigo' || filtro === 'estimativa' ? 'warn' : 'danger'} tamanho="md">
                  {textoContagem(filtro, contagem[filtro])}
                </Tag>
                <Button variant="ghost" size="sm" onClick={() => definirFiltro(null)}>
                  <FunnelSimpleXIcon />
                  Mostrar todas
                </Button>
              </motion.div>
            )
          }
        />
        {linhas.isPending || capsOrc.isPending ? (
          <TabelaEsqueleto colunas={8} linhas={10} />
        ) : linhas.isError ? (
          <Erro erro={linhas.error} aoTentar={() => void linhas.refetch()} />
        ) : capsOrc.isError ? (
          <Erro erro={capsOrc.error} aoTentar={() => void capsOrc.refetch()} />
        ) : linhas.data.length === 0 ? (
          <Vazio
            compacto
            icone={<ListBulletsIcon />}
            titulo="Este orçamento não tem linhas"
            descricao="Confirme linhas do mapa de quantidades e recalcule."
            acoes={
              <Button variant="outline" asChild>
                <Link to={`/projetos/${projeto.id}/quantificacao`}>Ir para a quantificação</Link>
              </Button>
            }
          />
        ) : (
          <TabelaOrcamento
            orcamento={orc}
            linhas={linhas.data}
            capitulosOrc={capsOrc.data}
            filtro={filtro}
            editavel={editavel}
            aoAbrir={(l) => {
              setLinhaId(l.id)
              setPainelAberto(true)
            }}
          />
        )}
      </Cartao>

      <PainelLinha linha={linhaAberta} aberto={painelAberto && !!linhaAberta} orcamento={orc} editavel={editavel} aoFechar={() => setPainelAberto(false)} />

      <Confirmacao
        aberto={confirmarEmitir}
        aoMudar={setConfirmarEmitir}
        titulo={`Emitir a versão ${orc.versao}?`}
        descricao="Depois de emitido, este orçamento deixa de poder ser alterado. Para mudar, cria-se uma nova versão."
        rotuloConfirmar="Emitir orçamento"
        aoConfirmar={async () => {
          await emitir.mutateAsync(orc.id)
          setSelecionadoId(orc.id)
          toast.success(`Versão ${orc.versao} emitida`, {
            description: 'A proposta está pronta a exportar.',
            action: { label: 'Ver proposta', onClick: () => navegar(`/projetos/${projeto.id}/proposta`) },
          })
        }}
      />
    </div>
  )
}
