import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  FolderPlusIcon,
  InfoIcon,
  MicrosoftExcelLogoIcon,
  PlusIcon,
  RulerIcon,
  SparkleIcon,
  TableIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useFicheiros, useFolhasDoProjeto, VisualizadorFicheiro } from '@/modules/ficheiros'
import { useProjetoAtual } from '@/modules/projetos'
import { capitulosDeObra, ORIGEM_LINHA, useCapitulos } from '@/modules/referencias'
import { useTarefasRecentes } from '@/modules/tarefas'
import type { Ficheiro, FicheiroFolha, MapaLinha, Uuid } from '@/shared/api'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { codigoDeErro, mensagemDeErro, toastErro } from '@/shared/lib/erros'
import { Confirmacao } from '@/shared/ui/Confirmacao'
import { Erro, TabelaEsqueleto, Vazio } from '@/shared/ui/Estados'
import { Aviso, Cartao, Pesquisa } from '@/shared/ui/Layout'
import { Segmentado } from '@/shared/ui/Segmentado'
import { Seletor } from '@/shared/ui/Seletor'
import { Tag } from '@/shared/ui/Tag'
import {
  gravarOrdem,
  TAREFAS_QUANTIFICACAO,
  useAtualizarLinha,
  useConfirmarLinhas,
  useConfirmarMapa,
  useEliminarLinhas,
  useInserirLinha,
  useMapa,
} from '../api'
import { BarraSelecao } from '../components/BarraSelecao'
import { DialogoImportarExcel } from '../components/DialogoImportarExcel'
import { DialogoNovaLinha } from '../components/DialogoNovaLinha'
import { DialogoQuantificarIa } from '../components/DialogoQuantificarIa'
import { PainelOrigem } from '../components/PainelOrigem'
import { TabelaMapa, type AlteracaoOrdem } from '../components/TabelaMapa'
import { TarefaQuantificacao } from '../components/TarefaQuantificacao'
import { agrupar, contagens, correspondeTexto, eFiltro, passaFiltro, type FiltroMapa } from '../utils'

/** T6 · Quantificação: obter e rever o mapa de quantidades. */
export function QuantificacaoPage() {
  const projeto = useProjetoAtual()
  const navegar = useNavigate()
  const qc = useQueryClient()
  const [params, setParams] = useSearchParams()

  const mapa = useMapa(projeto.id)
  const { data: caps } = useCapitulos()
  const ficheiros = useFicheiros(projeto.id)
  const plantaIds = useMemo(() => (ficheiros.data ?? []).filter((f) => f.tipo === 'planta').map((f) => f.id), [ficheiros.data])
  const folhas = useFolhasDoProjeto(projeto.id, plantaIds)
  const ultimas = useTarefasRecentes(projeto.id, TAREFAS_QUANTIFICACAO, 1)

  const atualizar = useAtualizarLinha(projeto.id)
  const inserir = useInserirLinha(projeto.id)
  const eliminar = useEliminarLinhas(projeto.id)
  const confirmarLinhas = useConfirmarLinhas()
  const confirmarMapa = useConfirmarMapa()

  /* ───────── Estado da página ───────── */
  const filtroUrl = params.get('filtro')
  const filtro: FiltroMapa = eFiltro(filtroUrl) ? filtroUrl : 'todas'
  const [pesquisa, setPesquisa] = useState('')
  const termo = useDebounce(pesquisa, 180)
  const [capsVazios, setCapsVazios] = useState<string[]>([])
  const [ordemLocal, setOrdemLocal] = useState<Map<Uuid, AlteracaoOrdem> | null>(null)
  const [selecionadas, setSelecionadas] = useState<Set<Uuid>>(new Set())
  const [aConfirmar, setAConfirmar] = useState<Set<Uuid>>(new Set())
  const [dialogoIa, setDialogoIa] = useState(false)
  const [dialogoExcel, setDialogoExcel] = useState(false)
  const [novaLinha, setNovaLinha] = useState<{ aberto: boolean; cap: string | null }>({ aberto: false, cap: null })
  const [aEliminar, setAEliminar] = useState<Uuid[] | null>(null)
  const [origem, setOrigem] = useState<MapaLinha | null>(null)
  const [aVer, setAVer] = useState<{ ficheiro: Ficheiro; folha?: FicheiroFolha } | null>(null)
  const [tarefaLocal, setTarefaLocal] = useState<Uuid | null>(null)
  const [dispensada, setDispensada] = useState<Uuid | null>(null)
  const [erroConfirmar, setErroConfirmar] = useState<string | null>(null)

  const mudarFiltro = useCallback(
    (f: FiltroMapa) => {
      const p = new URLSearchParams(params)
      if (f === 'todas') p.delete('filtro')
      else p.set('filtro', f)
      setParams(p, { replace: true })
    },
    [params, setParams],
  )

  // `?importar=1` (Novo projeto) e `?quantificar=1` (Ficheiros) abrem o diálogo respetivo.
  useEffect(() => {
    const importar = params.get('importar')
    const quantificar = params.get('quantificar')
    if (!importar && !quantificar) return
    if (importar) setDialogoExcel(true)
    if (quantificar) setDialogoIa(true)
    const p = new URLSearchParams(params)
    p.delete('importar')
    p.delete('quantificar')
    setParams(p, { replace: true })
  }, [params, setParams])

  /* ───────── Dados derivados ───────── */
  const linhas = useMemo(
    () => (mapa.data ?? []).map((l) => (ordemLocal?.has(l.id) ? { ...l, ...ordemLocal.get(l.id)! } : l)),
    [mapa.data, ordemLocal],
  )
  const capsUnidadeObra = useMemo(() => (caps ?? []).filter((c) => c.grupo === 'unidade_obra'), [caps])
  const capsDoTipo = useMemo(() => capitulosDeObra(caps, projeto.tipo), [caps, projeto.tipo])
  const usados = useMemo(() => new Set(linhas.map((l) => l.capitulo_id)), [linhas])
  const vaziosAtivos = capsVazios.filter((c) => !usados.has(c))
  const filtradas = useMemo(() => linhas.filter((l) => passaFiltro(l, filtro) && correspondeTexto(l, termo)), [linhas, filtro, termo])
  const grupos = useMemo(() => agrupar(filtradas, linhas, capsUnidadeObra, vaziosAtivos), [filtradas, linhas, capsUnidadeObra, vaziosAtivos])
  const n = useMemo(() => contagens(linhas), [linhas])
  const filtrosAtivos = filtro !== 'todas' || !!termo.trim()
  const temEstimativas = n.estimativas > 0
  const todasConfirmadas = linhas.length > 0 && linhas.every((l) => l.estado === 'confirmada')
  const nConfirmadas = linhas.filter((l) => l.estado === 'confirmada').length

  const folhasPorId = useMemo(() => new Map((folhas.data ?? []).map((f) => [f.id, f])), [folhas.data])
  const ficheirosPorId = useMemo(() => new Map((ficheiros.data ?? []).map((f) => [f.id, f])), [ficheiros.data])

  const ultima = ultimas.data?.[0]
  const tarefaHistorica = ultima && ['pendente', 'em_curso', 'concluida_com_erros'].includes(ultima.estado) ? ultima.id : null
  const tarefaMostrada = (tarefaLocal ?? tarefaHistorica) !== dispensada ? (tarefaLocal ?? tarefaHistorica) : null

  // Seleção: tira ids que já não existem.
  useEffect(() => {
    if (!mapa.data) return
    const ids = new Set(mapa.data.map((l) => l.id))
    setSelecionadas((s) => {
      const n2 = new Set([...s].filter((i) => ids.has(i)))
      return n2.size === s.size ? s : n2
    })
  }, [mapa.data])

  /* ───────── Ações ───────── */
  const rotuloOrigem = useCallback(
    (l: MapaLinha) => {
      if (l.origem_tipo === 'planta') {
        const f = l.folha_id ? folhasPorId.get(l.folha_id) : undefined
        return f ? `Planta, folha ${f.numero}` : 'Planta'
      }
      return ORIGEM_LINHA[l.origem_tipo]
    },
    [folhasPorId],
  )

  async function guardar(l: MapaLinha, alt: Partial<MapaLinha>) {
    if ('descricao' in alt && !alt.descricao) throw new Error('A descrição não pode ficar vazia.')
    if ('unidade' in alt && !alt.unidade) throw new Error('Indique a unidade.')
    if ('quantidade' in alt && alt.quantidade !== null && alt.quantidade !== undefined && alt.quantidade < 0)
      throw new Error('A quantidade não pode ser negativa.')
    const r = await atualizar.mutateAsync({ id: l.id, alt })
    if (l.estado === 'confirmada' && r.estado !== 'confirmada') {
      toast('Linha devolvida a Por confirmar', { description: 'Alterou uma linha confirmada. Confirme-a de novo quando estiver revista.' })
    }
    return r
  }

  async function confirmar(ids: Uuid[], emMassa: boolean) {
    setAConfirmar((s) => new Set([...s, ...ids]))
    try {
      const r = await confirmarLinhas.mutateAsync(ids)
      if (emMassa) {
        toast.success(r.confirmadas === 1 ? '1 linha confirmada' : `${r.confirmadas} linhas confirmadas`, {
          description: r.ignoradas ? `${r.ignoradas === 1 ? '1 linha sem quantidade ficou' : `${r.ignoradas} linhas sem quantidade ficaram`} por confirmar.` : undefined,
        })
        setSelecionadas(new Set())
      }
    } catch (e) {
      toastErro(e)
    } finally {
      setAConfirmar((s) => new Set([...s].filter((i) => !ids.includes(i))))
    }
  }

  async function duplicar(l: MapaLinha) {
    try {
      await inserir.mutateAsync({
        projeto_id: projeto.id,
        capitulo_id: l.capitulo_id,
        codigo: l.codigo,
        descricao: l.descricao,
        unidade: l.unidade,
        quantidade: l.quantidade,
      })
      toast.success('Linha duplicada', { description: 'A cópia entra no fim do capítulo, por confirmar.' })
    } catch (e) {
      toastErro(e)
    }
  }

  async function reordenar(alt: AlteracaoOrdem[]) {
    setOrdemLocal(new Map(alt.map((a) => [a.id, a])))
    try {
      await gravarOrdem(alt)
      await qc.invalidateQueries({ queryKey: ['mapa_linhas', projeto.id] })
      if (alt.some((a) => linhas.find((l) => l.id === a.id)?.capitulo_id !== a.capitulo_id)) toast.success('Linha movida de capítulo')
    } catch (e) {
      toastErro(e)
    } finally {
      setOrdemLocal(null)
    }
  }

  async function confirmarOMapa() {
    setErroConfirmar(null)
    try {
      const r = await confirmarMapa.mutateAsync(projeto.id)
      toast.success('Mapa confirmado', {
        description: r.confirmadas ? `${r.confirmadas === 1 ? '1 linha confirmada' : `${r.confirmadas} linhas confirmadas`} agora.` : undefined,
        action: { label: 'Ir para o orçamento', onClick: () => navegar(`/projetos/${projeto.id}/orcamento`) },
      })
      mudarFiltro('todas')
    } catch (e) {
      if (codigoDeErro(e) === 'linhas_sem_quantidade') {
        setErroConfirmar(mensagemDeErro(e))
        setPesquisa('')
        mudarFiltro('sem_quantidade')
      } else toastErro(e)
    }
  }

  const abrirFolha = (folha: FicheiroFolha) => {
    const f = ficheirosPorId.get(folha.ficheiro_id)
    if (f) setAVer({ ficheiro: f, folha })
  }

  /* ───────── Render ───────── */
  const botoesInicio = (
    <>
      <Button onClick={() => setDialogoIa(true)}>
        <SparkleIcon /> Quantificar com IA
      </Button>
      <Button variant="outline" onClick={() => setDialogoExcel(true)}>
        <MicrosoftExcelLogoIcon /> Importar Excel
      </Button>
      <Button variant="outline" onClick={() => setNovaLinha({ aberto: true, cap: null })}>
        <PlusIcon /> Adicionar linha
      </Button>
    </>
  )

  const capsDisponiveis = capsDoTipo.filter((c) => !usados.has(c.id) && !capsVazios.includes(c.id))
  const vazioTotal = mapa.isSuccess && linhas.length === 0 && vaziosAtivos.length === 0

  return (
    <div className="flex flex-col gap-4 pb-20">
      {temEstimativas && (
        <Aviso tom="est" icone={<RulerIcon />} titulo="Este mapa contém estimativas.">
          Use a listagem do Promob para o orçamento final.
        </Aviso>
      )}

      {erroConfirmar && (
        <Aviso
          tom="danger"
          icone={<WarningCircleIcon weight="fill" />}
          titulo="O mapa não foi confirmado"
          acoes={
            <Button variant="outline" size="sm" onClick={() => setErroConfirmar(null)}>
              Fechar
            </Button>
          }
        >
          {erroConfirmar} A tabela mostra agora só as linhas sem quantidade.
        </Aviso>
      )}

      <TarefaQuantificacao
        tarefaId={tarefaMostrada}
        mostrarConcluida={!!tarefaLocal && tarefaMostrada === tarefaLocal}
        aoFechar={() => setDispensada(tarefaMostrada)}
        folhas={folhasPorId}
        aoVerFolha={abrirFolha}
      />

      <Cartao>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[15px] font-semibold">Mapa de quantidades</h2>
              {todasConfirmadas && (
                <Tag tom="ok" icone={<CheckCircleIcon weight="fill" />}>
                  Mapa confirmado
                </Tag>
              )}
            </div>
            <p className="mt-0.5 text-[13px] text-muted-foreground tabular">
              {mapa.isSuccess
                ? linhas.length
                  ? `${linhas.length === 1 ? '1 linha' : `${linhas.length} linhas`} em ${usados.size === 1 ? '1 capítulo' : `${usados.size} capítulos`} · ${nConfirmadas} confirmadas`
                  : 'Sem linhas'
                : 'A carregar'}
            </p>
          </div>
          {!vazioTotal && mapa.isSuccess && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setDialogoIa(true)}>
                <SparkleIcon /> Quantificar com IA
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDialogoExcel(true)}>
                <MicrosoftExcelLogoIcon /> Importar Excel
              </Button>
              <Button variant="outline" size="sm" onClick={() => setNovaLinha({ aberto: true, cap: null })}>
                <PlusIcon /> Adicionar linha
              </Button>
              <Seletor
                rotulo="Adicionar capítulo"
                itens={capsDisponiveis.map((c) => ({ valor: c.id, rotulo: `${c.codigo} · ${c.nome}`, pesquisa: c.codigo }))}
                valor={null}
                aoMudar={(v) => {
                  setCapsVazios((l) => [...l, v])
                  toast('Capítulo adicionado', { description: 'Fica no ecrã até entrar a primeira linha.' })
                }}
                placeholderPesquisa="Pesquisar capítulo"
                vazio="Todos os capítulos já estão no mapa."
                largura={340}
                gatilho={
                  <Button variant="ghost" size="sm">
                    <FolderPlusIcon /> Adicionar capítulo
                  </Button>
                }
              />
              {todasConfirmadas ? (
                <Button size="sm" asChild>
                  <Link to={`/projetos/${projeto.id}/orcamento`}>
                    Ir para o orçamento <ArrowRightIcon />
                  </Link>
                </Button>
              ) : (
                <Button size="sm" onClick={confirmarOMapa} loading={confirmarMapa.isPending}>
                  {!confirmarMapa.isPending && <CheckIcon weight="bold" />}
                  Confirmar mapa
                </Button>
              )}
            </div>
          )}
        </div>

        {mapa.isPending || !caps ? (
          <TabelaEsqueleto colunas={7} linhas={8} />
        ) : mapa.isError ? (
          <Erro erro={mapa.error} aoTentar={() => void mapa.refetch()} />
        ) : vazioTotal ? (
          <Vazio
            icone={<TableIcon />}
            titulo="Ainda não há mapa de quantidades."
            descricao={
              projeto.tipo === 'obra'
                ? 'Peça à IA para ler as plantas, importe um mapa em Excel ou introduza as linhas à mão.'
                : 'Peça à IA para ler a listagem do Promob ou a imagem com medidas, importe um Excel ou introduza as linhas à mão.'
            }
            acoes={botoesInicio}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
              <Segmentado
                rotulo="Filtrar linhas"
                valor={filtro}
                aoMudar={mudarFiltro}
                opcoes={[
                  { valor: 'todas', rotulo: 'Todas', contagem: n.todas },
                  { valor: 'por_confirmar', rotulo: 'Por confirmar', contagem: n.por_confirmar, tom: 'aviso' },
                  { valor: 'estimativas', rotulo: 'Estimativas', contagem: n.estimativas },
                  { valor: 'sem_quantidade', rotulo: 'Sem quantidade', contagem: n.sem_quantidade, tom: 'perigo' },
                ]}
              />
              <Pesquisa valor={pesquisa} aoMudar={setPesquisa} placeholder="Pesquisar por código ou descrição" className="max-w-xs" />
              {filtrosAtivos && <span className="text-xs text-muted-foreground">Limpe o filtro e a pesquisa para arrastar linhas.</span>}
            </div>
            {nConfirmadas > 0 && (
              <p className="flex items-center gap-2 border-b bg-muted/20 px-5 py-2 text-xs text-muted-foreground">
                <InfoIcon className="size-3.5 shrink-0" />
                Alterar a descrição, a unidade ou a quantidade de uma linha confirmada devolve-a a Por confirmar. Arraste pela pega para reordenar ou mudar de
                capítulo.
              </p>
            )}
            {filtrosAtivos && filtradas.length === 0 ? (
              <Vazio
                compacto
                titulo="Nenhuma linha corresponde ao filtro"
                descricao={filtro === 'sem_quantidade' ? 'Todas as linhas têm quantidade.' : 'Experimente outro filtro ou outro termo.'}
                acoes={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPesquisa('')
                      mudarFiltro('todas')
                    }}
                  >
                    Ver todas as linhas
                  </Button>
                }
              />
            ) : (
              <TabelaMapa
                grupos={grupos}
                todas={linhas}
                arrastavel={!filtrosAtivos && !ordemLocal}
                ocultarVazios={filtrosAtivos}
                selecionadas={selecionadas}
                aoSelecionar={(ids, v) =>
                  setSelecionadas((s) => {
                    const nova = new Set(s)
                    ids.forEach((i) => (v ? nova.add(i) : nova.delete(i)))
                    return nova
                  })
                }
                aoReordenar={(alt) => void reordenar(alt)}
                aoAdicionarLinha={(cap) => setNovaLinha({ aberto: true, cap })}
                acoes={{
                  aoGuardar: guardar,
                  aoConfirmar: (l) => void confirmar([l.id], false),
                  aoDuplicar: (l) => void duplicar(l),
                  aoEliminar: (l) => setAEliminar([l.id]),
                  aoAbrirOrigem: setOrigem,
                  rotuloOrigem,
                  aConfirmar,
                }}
              />
            )}
          </>
        )}
      </Cartao>

      <BarraSelecao
        n={selecionadas.size}
        aConfirmar={confirmarLinhas.isPending && selecionadas.size > 0 && [...selecionadas].some((i) => aConfirmar.has(i))}
        aoConfirmar={() => void confirmar([...selecionadas], true)}
        aoEliminar={() => setAEliminar([...selecionadas])}
        aoLimpar={() => setSelecionadas(new Set())}
      />

      <DialogoQuantificarIa
        aberto={dialogoIa}
        aoMudar={setDialogoIa}
        projeto={projeto}
        ficheiros={ficheiros.data ?? []}
        linhas={linhas}
        aoIniciar={(id) => {
          setTarefaLocal(id)
          setDispensada(null)
        }}
      />
      <DialogoImportarExcel aberto={dialogoExcel} aoMudar={setDialogoExcel} projeto={projeto} />
      <DialogoNovaLinha
        aberto={novaLinha.aberto}
        aoMudar={(v) => setNovaLinha((s) => ({ ...s, aberto: v }))}
        projeto={projeto}
        capitulos={capsDoTipo}
        capituloInicial={novaLinha.cap}
      />

      <PainelOrigem
        linha={origem ? (linhas.find((l) => l.id === origem.id) ?? origem) : null}
        ficheiro={origem?.ficheiro_id ? ficheirosPorId.get(origem.ficheiro_id) : undefined}
        folha={origem?.folha_id ? folhasPorId.get(origem.folha_id) : undefined}
        aoFechar={() => setOrigem(null)}
        aoAbrirFicheiro={(ficheiro, folha) => {
          setOrigem(null)
          setAVer({ ficheiro, folha })
        }}
      />
      <VisualizadorFicheiro ficheiro={aVer?.ficheiro ?? null} folhaInicial={aVer?.folha ?? null} aoFechar={() => setAVer(null)} />

      <Confirmacao
        aberto={!!aEliminar}
        aoMudar={(v) => !v && setAEliminar(null)}
        titulo={aEliminar && aEliminar.length > 1 ? `Eliminar ${aEliminar.length} linhas?` : 'Eliminar linha?'}
        descricao={
          aEliminar && aEliminar.length === 1 ? (
            <>
              A linha <strong className="text-foreground">{linhas.find((l) => l.id === aEliminar[0])?.descricao}</strong> sai do mapa. Não é possível desfazer.
            </>
          ) : (
            'As linhas selecionadas saem do mapa. Não é possível desfazer.'
          )
        }
        rotuloConfirmar={aEliminar && aEliminar.length > 1 ? `Eliminar ${aEliminar.length} linhas` : 'Eliminar linha'}
        perigo
        aoConfirmar={async () => {
          if (!aEliminar) return
          await eliminar.mutateAsync(aEliminar)
          toast.success(aEliminar.length === 1 ? 'Linha eliminada' : `${aEliminar.length} linhas eliminadas`)
          setSelecionadas((s) => new Set([...s].filter((i) => !aEliminar.includes(i))))
        }}
      />
    </div>
  )
}
