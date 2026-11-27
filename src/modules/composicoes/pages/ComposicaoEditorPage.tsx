import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeftIcon, CheckCircleIcon, CopyIcon, FloppyDiskIcon, SparkleIcon, StackIcon, TrashIcon, WarningIcon } from '@phosphor-icons/react'
import { Link, useBlocker, useLocation, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { UNIDADES, unidade, useCapitulos, useNomeUtilizador } from '@/modules/referencias'
import type { ArtigoPrecoAtual, ComposicaoResumo } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro, toastErro } from '@/shared/lib/erros'
import { formatDataHora, formatNumero, formatPct, parseNumero } from '@/shared/lib/format'
import { Confirmacao } from '@/shared/ui/Confirmacao'
import { Erro, Vazio } from '@/shared/ui/Estados'
import { Aviso, Campo, Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { NumeroAnimado } from '@/shared/ui/Numero'
import { Tag } from '@/shared/ui/Tag'
import {
  useArtigosPorIds,
  useComposicao,
  useComposicoesPorIds,
  useConfirmarComposicao,
  useEliminarComposicao,
  useGuardarComposicao,
  useLinhasComposicao,
} from '../api'
import { EtiquetaEstadoComposicao, EtiquetaOrigem } from '../components/Etiquetas'
import { rendimentoValido, TabelaComponentes, type Detalhes, type LinhaForm } from '../components/TabelaComponentes'

interface FormComp {
  codigo: string
  descricao: string
  descricao_longa: string
  unidade: string
  capitulo_id: string | null
  aux: string
  linhas: LinhaForm[]
}

/** Estado passado por "Duplicar": a cópia por guardar e os detalhes já conhecidos dos componentes. */
interface EstadoNavegacao {
  copia?: FormComp
  copiaDe?: string
  detalhes?: { artigos: ArtigoPrecoAtual[]; composicoes: ComposicaoResumo[] }
}

const VAZIO: FormComp = { codigo: '', descricao: '', descricao_longa: '', unidade: 'un', capitulo_id: null, aux: '2', linhas: [] }
const SEM_CAPITULO = 'nenhum'

let seq = 0
const novaChave = () => `linha-${++seq}`

function serializar(f: FormComp) {
  return JSON.stringify({ ...f, linhas: f.linhas.map((l) => [l.artigo_id, l.subcomposicao_id, l.rendimento]) })
}

function Voltar() {
  return (
    <Link to="/composicoes" className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground">
      <ArrowLeftIcon className="size-3.5" /> Composições
    </Link>
  )
}

/** T12 · Editor de composição (`/composicoes/:id` e `/composicoes/nova`). */
export function ComposicaoEditorPage() {
  const { id } = useParams()
  const local = useLocation()
  const navegar = useNavigate()
  const estadoNav = (local.state ?? null) as EstadoNavegacao | null
  const comp = useComposicao(id)
  const linhasQ = useLinhasComposicao(id)
  const { data: caps } = useCapitulos()
  const nome = useNomeUtilizador()
  const guardar = useGuardarComposicao()
  const confirmar = useConfirmarComposicao()
  const eliminar = useEliminarComposicao()

  const [form, setForm] = useState<FormComp | null>(() => (id ? null : (estadoNav?.copia ?? VAZIO)))
  const [base, setBase] = useState<string>(() => serializar(VAZIO))
  const [cache, setCache] = useState<Detalhes>(() => ({
    artigos: new Map((estadoNav?.detalhes?.artigos ?? []).map((a) => [a.id, a])),
    composicoes: new Map((estadoNav?.detalhes?.composicoes ?? []).map((c) => [c.id, c])),
  }))
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [confirmarEliminar, setConfirmarEliminar] = useState(false)
  const sairLivre = useRef(false)

  // Preenche o formulário uma vez, quando a composição e as linhas chegam.
  useEffect(() => {
    if (!id || form || !comp.data || !linhasQ.data) return
    const c = comp.data
    const f: FormComp = {
      codigo: c.codigo,
      descricao: c.descricao,
      descricao_longa: c.descricao_longa ?? '',
      unidade: c.unidade,
      capitulo_id: c.capitulo_id,
      aux: formatNumero(c.meios_auxiliares_pct, 2, 0),
      linhas: linhasQ.data.map((l) => ({
        chave: novaChave(),
        artigo_id: l.artigo_id,
        subcomposicao_id: l.subcomposicao_id,
        rendimento: formatNumero(l.rendimento, 4, 0),
      })),
    }
    setForm(f)
    setBase(serializar(f))
  }, [id, form, comp.data, linhasQ.data])

  const artigoIds = useMemo(() => (form?.linhas ?? []).flatMap((l) => (l.artigo_id ? [l.artigo_id] : [])), [form?.linhas])
  const subIds = useMemo(() => (form?.linhas ?? []).flatMap((l) => (l.subcomposicao_id ? [l.subcomposicao_id] : [])), [form?.linhas])
  const artQ = useArtigosPorIds(artigoIds)
  const subQ = useComposicoesPorIds(subIds)
  const detalhes: Detalhes = useMemo(
    () => ({
      artigos: new Map([...cache.artigos, ...(artQ.data ?? []).map((a) => [a.id, a] as const)]),
      composicoes: new Map([...cache.composicoes, ...(subQ.data ?? []).map((c) => [c.id, c] as const)]),
    }),
    [cache, artQ.data, subQ.data],
  )

  const sujo = !!form && serializar(form) !== base

  // Aviso ao sair com alterações por guardar (navegação interna e fecho do separador).
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) => !sairLivre.current && sujo && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (!sujo) return
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', aviso)
    return () => window.removeEventListener('beforeunload', aviso)
  }, [sujo])

  const auxNum = form ? parseNumero(form.aux) : null
  const erros = form
    ? {
        codigo: !form.codigo.trim() ? 'Indique o código.' : null,
        descricao: !form.descricao.trim() ? 'Indique a descrição.' : null,
        unidade: !form.unidade.trim() ? 'Indique a unidade.' : null,
        aux: auxNum === null || auxNum < 0 || auxNum > 100 ? 'Entre 0 e 100.' : null,
        linhas: !form.linhas.length
          ? 'Adicione pelo menos um componente.'
          : form.linhas.some((l) => rendimentoValido(l.rendimento) === null)
            ? 'Todos os rendimentos têm de ser números maiores que zero.'
            : null,
      }
    : null
  const ver = (e: string | null | undefined) => (tentou ? e : null)

  async function aoGuardar() {
    if (!form || !erros) return
    setTentou(true)
    setErro(null)
    if (Object.values(erros).some(Boolean)) {
      toast.error('Há campos por corrigir', { description: Object.values(erros).find(Boolean) ?? undefined })
      return
    }
    try {
      const c = await guardar.mutateAsync({
        id,
        codigo: form.codigo.trim(),
        descricao: form.descricao.trim(),
        descricao_longa: form.descricao_longa.trim() || null,
        unidade: form.unidade.trim(),
        capitulo_id: form.capitulo_id,
        meios_auxiliares_pct: auxNum!,
        linhas: form.linhas.map((l) => ({ artigo_id: l.artigo_id, subcomposicao_id: l.subcomposicao_id, rendimento: rendimentoValido(l.rendimento)! })),
      })
      setBase(serializar(form))
      setTentou(false)
      const n = comp.data?.n_orcamentos_rascunho ?? 0
      toast.success(id ? 'Composição guardada' : `Composição ${c.codigo} criada`, {
        description: n ? 'Os orçamentos em rascunho que a usam ficam desatualizados até recalcular.' : undefined,
      })
      if (!id) {
        sairLivre.current = true
        navegar(`/composicoes/${c.id}`, { replace: true })
      }
    } catch (e) {
      setErro(mensagemDeErro(e))
    }
  }

  // Ctrl+S / Cmd+S grava.
  const guardarRef = useRef(aoGuardar)
  guardarRef.current = aoGuardar
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void guardarRef.current()
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  function duplicar() {
    if (!form) return
    sairLivre.current = true
    navegar('/composicoes/nova', {
      state: {
        copia: {
          ...form,
          codigo: `${form.codigo}.C`,
          descricao: `${form.descricao} (cópia)`,
          linhas: form.linhas.map((l) => ({ ...l, chave: novaChave() })),
        },
        copiaDe: form.codigo,
        detalhes: { artigos: [...detalhes.artigos.values()], composicoes: [...detalhes.composicoes.values()] },
      } satisfies EstadoNavegacao,
    })
  }

  async function aoConfirmar() {
    if (!id) return
    try {
      await confirmar.mutateAsync(id)
      const n = comp.data?.n_orcamentos_rascunho ?? 0
      toast.success('Composição confirmada', {
        description: n ? (n === 1 ? 'Recalcule o orçamento em rascunho que a usa.' : `Recalcule os ${n} orçamentos em rascunho que a usam.`) : undefined,
      })
    } catch (e) {
      toastErro(e)
    }
  }

  /* ───────── Estados de carregamento ───────── */

  if (id && (comp.isError || linhasQ.isError)) {
    return (
      <Erro
        erro={comp.error ?? linhasQ.error}
        aoTentar={() => {
          void comp.refetch()
          void linhasQ.refetch()
        }}
      />
    )
  }
  if (id && (comp.isPending || linhasQ.isPending || (!form && comp.data))) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-8 w-[480px]" />
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_320px] gap-6">
          <div className="flex flex-col gap-6">
            <Skeleton className="h-[210px]" />
            <Skeleton className="h-[320px]" />
          </div>
          <Skeleton className="h-[300px]" />
        </div>
      </div>
    )
  }
  if (id && !comp.data) {
    return (
      <Vazio
        icone={<StackIcon />}
        titulo="Composição não encontrada"
        descricao="Pode ter sido eliminada."
        acoes={
          <Button asChild>
            <Link to="/composicoes">Ver composições</Link>
          </Button>
        }
      />
    )
  }
  if (!form) return null

  const c = comp.data ?? null
  const capsObra = (caps ?? []).filter((k) => k.grupo === 'unidade_obra')
  const mudar = <K extends keyof FormComp>(k: K, v: FormComp[K]) => setForm((f) => (f ? { ...f, [k]: v } : f))

  return (
    <>
      <header className="mb-6">
        <Voltar />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              {c && <span className="rounded-md border bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground tabular">{c.codigo}</span>}
              {c ? <EtiquetaOrigem origem={c.origem} /> : <Tag tom="sage">Nova</Tag>}
              {c && <EtiquetaEstadoComposicao estado={c.estado} />}
              <AnimatePresence>
                {sujo && (
                  <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                    <Tag tom="warn">Alterações por guardar</Tag>
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <h1 className="truncate font-display text-[26px] leading-tight font-semibold">{form.descricao.trim() || 'Nova composição'}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {estadoNav?.copiaDe && !id ? `Cópia de ${estadoNav.copiaDe}, por guardar.` : c?.capitulo_nome ?? 'Preencha o cabeçalho e os componentes.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {c && (
              <>
                <Button variant="ghost-danger" onClick={() => setConfirmarEliminar(true)}>
                  <TrashIcon />
                  Eliminar
                </Button>
                <Button variant="outline" onClick={duplicar}>
                  <CopyIcon />
                  Duplicar
                </Button>
              </>
            )}
            {c?.estado === 'por_confirmar' && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={sujo ? 0 : undefined}>
                    <Button variant="outline" disabled={sujo} loading={confirmar.isPending} onClick={aoConfirmar} className="border-ok-border text-ok hover:bg-ok-bg">
                      <CheckCircleIcon weight="fill" />
                      Confirmar composição
                    </Button>
                  </span>
                </TooltipTrigger>
                {sujo && <TooltipContent>Guarde as alterações antes de confirmar.</TooltipContent>}
              </Tooltip>
            )}
            <Button onClick={aoGuardar} loading={guardar.isPending} disabled={!!id && !sujo}>
              <FloppyDiskIcon />
              Guardar
            </Button>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-6 max-xl:grid-cols-1">
        <div className="flex min-w-0 flex-col gap-6">
          <AnimatePresence>
            {erro && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Aviso tom="danger" icone={<WarningIcon weight="fill" />} titulo="Não foi possível guardar">
                  {erro}
                </Aviso>
              </motion.div>
            )}
          </AnimatePresence>

          {c?.origem === 'ia' && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ease: EASE_OUT }}
              className="relative overflow-hidden rounded-xl border border-bronze-100 bg-bronze-50 px-5 py-4"
            >
              <div aria-hidden className="pointer-events-none absolute -top-12 -right-10 size-36 rounded-full bg-bronze-300/25 blur-2xl" />
              <p className="relative flex items-center gap-2 font-display text-[15px] font-semibold text-bronze-700">
                <SparkleIcon weight="fill" className="size-4" />
                Proposta pela IA
              </p>
              <p className="relative mt-1.5 text-sm leading-relaxed text-foreground/85">{c.justificacao ?? 'Sem justificação registada.'}</p>
              {c.estado === 'por_confirmar' && (
                <p className="relative mt-2 text-[13px] text-bronze-700">Reveja os componentes e os rendimentos e confirme. Até lá, impede a emissão dos orçamentos que a usam.</p>
              )}
            </motion.div>
          )}

          {!!c?.n_orcamentos_rascunho && (
            <Aviso tom="warn" icone={<WarningIcon weight="fill" />}>
              {c.n_orcamentos_rascunho === 1
                ? 'Usada em 1 orçamento em rascunho, que terá de ser recalculado.'
                : `Usada em ${c.n_orcamentos_rascunho} orçamentos em rascunho, que terão de ser recalculados.`}{' '}
              Orçamentos emitidos não mudam.
            </Aviso>
          )}

          <Cartao>
            <CartaoCabecalho titulo="Cabeçalho" />
            <div className="grid grid-cols-6 gap-x-4 gap-y-4 p-5">
              <Campo rotulo="Código" htmlFor="ce-codigo" obrigatorio erro={ver(erros?.codigo)} className="col-span-2">
                <Input id="ce-codigo" value={form.codigo} onChange={(e) => mudar('codigo', e.target.value)} className="tabular" aria-invalid={!!ver(erros?.codigo) || undefined} />
              </Campo>
              <Campo rotulo="Descrição" htmlFor="ce-desc" obrigatorio erro={ver(erros?.descricao)} className="col-span-4">
                <Input id="ce-desc" value={form.descricao} onChange={(e) => mudar('descricao', e.target.value)} aria-invalid={!!ver(erros?.descricao) || undefined} />
              </Campo>
              <Campo rotulo="Unidade" htmlFor="ce-un" obrigatorio erro={ver(erros?.unidade)} className="col-span-1 max-lg:col-span-2">
                <Input id="ce-un" list="ce-unidades" value={form.unidade} onChange={(e) => mudar('unidade', e.target.value)} />
                <datalist id="ce-unidades">
                  {UNIDADES.map((u) => (
                    <option key={u} value={u}>
                      {unidade(u)}
                    </option>
                  ))}
                </datalist>
              </Campo>
              <Campo rotulo="Capítulo" htmlFor="ce-cap" className="col-span-3 max-lg:col-span-4">
                <Select value={form.capitulo_id ?? SEM_CAPITULO} onValueChange={(v) => mudar('capitulo_id', v === SEM_CAPITULO ? null : v)}>
                  <SelectTrigger id="ce-cap" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-80">
                    <SelectItem value={SEM_CAPITULO}>Sem capítulo</SelectItem>
                    {(['obra', 'mobiliario', 'ambos'] as const).map((amb) => {
                      const lista = capsObra.filter((k) => k.ambito === amb)
                      if (!lista.length) return null
                      return (
                        <SelectGroup key={amb}>
                          <SelectLabel>{amb === 'obra' ? 'Obra' : amb === 'mobiliario' ? 'Mobiliário' : 'Comum'}</SelectLabel>
                          {lista.map((k) => (
                            <SelectItem key={k.id} value={k.id}>
                              {k.nome}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      )
                    })}
                  </SelectContent>
                </Select>
              </Campo>
              <Campo rotulo="Meios auxiliares (%)" htmlFor="ce-aux" erro={ver(erros?.aux)} className="col-span-2 max-lg:col-span-6">
                <Input id="ce-aux" inputMode="decimal" value={form.aux} onChange={(e) => mudar('aux', e.target.value)} className="text-right tabular" />
              </Campo>
              <Campo rotulo="Descrição longa" htmlFor="ce-longa" ajuda="Opcional. Aparece na consulta da composição." className="col-span-6">
                <Textarea id="ce-longa" rows={2} value={form.descricao_longa} onChange={(e) => mudar('descricao_longa', e.target.value)} />
              </Campo>
            </div>
          </Cartao>

          <Cartao>
            <CartaoCabecalho
              titulo="Componentes"
              descricao="Artigos ou outras composições, com o rendimento por unidade desta composição."
              acoes={<span className="text-[13px] text-muted-foreground tabular">{form.linhas.length === 1 ? '1 componente' : `${form.linhas.length} componentes`}</span>}
            />
            <TabelaComponentes
              linhas={form.linhas}
              detalhes={detalhes}
              composicaoId={id}
              mostrarErros={tentou}
              aoMudar={(linhas) => mudar('linhas', linhas)}
              aoAdicionarArtigo={(a) => {
                if (form.linhas.some((l) => l.artigo_id === a.id)) {
                  toast.info('Este artigo já faz parte da composição', { description: 'Ajuste o rendimento da linha existente.' })
                  return
                }
                setCache((k) => ({ ...k, artigos: new Map(k.artigos).set(a.id, a) }))
                mudar('linhas', [...form.linhas, { chave: novaChave(), artigo_id: a.id, subcomposicao_id: null, rendimento: '1' }])
              }}
              aoAdicionarComposicao={(s) => {
                if (form.linhas.some((l) => l.subcomposicao_id === s.id)) {
                  toast.info('Esta composição já faz parte dos componentes')
                  return
                }
                setCache((k) => ({ ...k, composicoes: new Map(k.composicoes).set(s.id, s) }))
                mudar('linhas', [...form.linhas, { chave: novaChave(), artigo_id: null, subcomposicao_id: s.id, rendimento: '1' }])
              }}
            />
            {tentou && erros?.linhas && <p className="border-t px-5 py-2.5 text-xs font-medium text-danger">{erros.linhas}</p>}
          </Cartao>
        </div>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-7 xl:self-start">
          <Cartao className="overflow-hidden">
            <CartaoCabecalho titulo="Custo por unidade" descricao={c ? `Por ${unidade(c.unidade)}, aos preços atuais` : undefined} />
            {!c ? (
              <p className="px-5 py-5 text-sm text-muted-foreground">Os custos aparecem depois de guardar.</p>
            ) : (
              <>
                <dl className="flex flex-col gap-2.5 px-5 py-4 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Material</dt>
                    <dd className="font-medium">
                      <NumeroAnimado valor={c.custo_material} />
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Mão de obra</dt>
                    <dd className="font-medium">
                      <NumeroAnimado valor={c.custo_mo} />
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Meios auxiliares ({formatPct(c.meios_auxiliares_pct)})</dt>
                    <dd className="font-medium">
                      <NumeroAnimado valor={c.custo_aux} />
                    </dd>
                  </div>
                </dl>
                <div className={cn('flex items-baseline justify-between gap-3 bg-graphite px-5 py-4 text-white transition-opacity', sujo && 'opacity-70')}>
                  <span className="text-sm text-white/75">Custo por unidade</span>
                  <span className="font-display text-xl font-semibold tracking-tight">
                    <NumeroAnimado valor={c.custo_unit} />
                  </span>
                </div>
                <AnimatePresence>
                  {sujo && (
                    <motion.p
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden bg-warn-bg px-5 text-xs font-medium text-warn"
                    >
                      <span className="block py-2.5">Alterações por guardar. Guarde para atualizar os custos.</span>
                    </motion.p>
                  )}
                </AnimatePresence>
              </>
            )}
          </Cartao>

          {c && (
            <Cartao>
              <CartaoCabecalho titulo="Registo" />
              <dl className="flex flex-col gap-2.5 px-5 py-4 text-[13px]">
                <div>
                  <dt className="text-muted-foreground">Última alteração</dt>
                  <dd className="text-foreground">
                    {formatDataHora(c.atualizado_em)}
                    {nome(c.atualizado_por) && <span className="text-muted-foreground">, por {nome(c.atualizado_por)}</span>}
                  </dd>
                </div>
                {c.estado === 'confirmada' && c.confirmado_em && (
                  <div>
                    <dt className="text-muted-foreground">Confirmada</dt>
                    <dd className="text-foreground">
                      {formatDataHora(c.confirmado_em)}
                      {nome(c.confirmado_por) && <span className="text-muted-foreground">, por {nome(c.confirmado_por)}</span>}
                    </dd>
                  </div>
                )}
                <p className="mt-1 text-xs text-muted-foreground">Editar uma composição confirmada não a devolve a por confirmar.</p>
              </dl>
            </Cartao>
          )}
          <p className="px-1 text-xs text-muted-foreground">
            Atalho: <kbd className="rounded border bg-card px-1.5 py-0.5 font-sans text-[11px]">Ctrl</kbd> + <kbd className="rounded border bg-card px-1.5 py-0.5 font-sans text-[11px]">S</kbd> para guardar.
          </p>
        </aside>
      </div>

      {c && (
        <Confirmacao
          aberto={confirmarEliminar}
          aoMudar={setConfirmarEliminar}
          titulo={`Eliminar ${c.codigo}?`}
          descricao={
            <>
              A composição <strong className="text-foreground">{c.descricao}</strong> e os seus componentes são eliminados. Não é possível desfazer. Se estiver em algum orçamento, não é eliminada.
            </>
          }
          rotuloConfirmar="Eliminar composição"
          perigo
          aoConfirmar={async () => {
            await eliminar.mutateAsync(c.id)
            sairLivre.current = true
            toast.success('Composição eliminada', { description: c.descricao })
            navegar('/composicoes', { replace: true })
          }}
        />
      )}

      <Confirmacao
        aberto={bloqueio.state === 'blocked'}
        aoMudar={(v) => {
          if (!v && bloqueio.state === 'blocked') bloqueio.reset()
        }}
        titulo="Sair sem guardar?"
        descricao="As alterações a esta composição ainda não foram guardadas e perdem-se."
        rotuloConfirmar="Sair sem guardar"
        perigo
        aoConfirmar={() => {
          if (bloqueio.state === 'blocked') bloqueio.proceed()
        }}
      />
    </>
  )
}
