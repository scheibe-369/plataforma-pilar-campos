import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core'
import {
  CaretDownIcon,
  CheckIcon,
  CopyIcon,
  DotsSixVerticalIcon,
  DotsThreeIcon,
  FilePdfIcon,
  HandIcon,
  ImageIcon,
  ListChecksIcon,
  MicrosoftExcelLogoIcon,
  PlusIcon,
  TrashIcon,
  WarningIcon,
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { EtiquetaEstadoLinha, unidade } from '@/modules/referencias'
import type { MapaLinha, OrigemLinha, Uuid } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { formatQtd } from '@/shared/lib/format'
import { EdicaoEmLinha } from '@/shared/ui/EdicaoEmLinha'
import { EASE_OUT } from '@/shared/ui/motion'
import { Tag } from '@/shared/ui/Tag'
import type { GrupoMapa } from '../utils'

const ICONE_ORIGEM: Record<OrigemLinha, typeof FilePdfIcon> = {
  planta: FilePdfIcon,
  promob: ListChecksIcon,
  imagem: ImageIcon,
  excel: MicrosoftExcelLogoIcon,
  manual: HandIcon,
}

export interface AlteracaoOrdem {
  id: Uuid
  capitulo_id: Uuid
  ordem: number
}

interface Acoes {
  aoGuardar: (l: MapaLinha, alt: Partial<MapaLinha>) => Promise<unknown>
  aoConfirmar: (l: MapaLinha) => void
  aoDuplicar: (l: MapaLinha) => void
  aoEliminar: (l: MapaLinha) => void
  aoAbrirOrigem: (l: MapaLinha) => void
  rotuloOrigem: (l: MapaLinha) => string
  aConfirmar: Set<Uuid>
}

/* ───────── Linha ───────── */

function LinhaMapa({
  l,
  indice,
  arrastavel,
  selecionada,
  aoSelecionar,
  indicador,
  acoes,
}: {
  l: MapaLinha
  indice: number
  arrastavel: boolean
  selecionada: boolean
  aoSelecionar: (v: boolean) => void
  indicador: 'cima' | 'baixo' | null
  acoes: Acoes
}) {
  const { attributes, listeners, setNodeRef: setArrasto, setActivatorNodeRef, isDragging } = useDraggable({ id: l.id, disabled: !arrastavel })
  const { setNodeRef: setAlvo } = useDroppable({ id: l.id, disabled: !arrastavel })
  const IconeOrigem = ICONE_ORIGEM[l.origem_tipo]
  const podeConfirmar = l.estado !== 'confirmada' && l.quantidade !== null
  const aConfirmar = acoes.aConfirmar.has(l.id)
  const acento = l.estado === 'por_confirmar' ? 'bg-[#e3c55a]' : l.estado === 'estimativa' ? 'bg-[#e8935a]' : null

  return (
    <motion.tr
      ref={(n: HTMLTableRowElement | null) => {
        setArrasto(n)
        setAlvo(n)
      }}
      initial={indice < 30 ? { opacity: 0, y: 4 } : false}
      animate={{ opacity: isDragging ? 0.35 : 1, y: 0 }}
      transition={{ delay: isDragging ? 0 : Math.min(indice, 30) * 0.012, duration: 0.25, ease: EASE_OUT }}
      data-selecionada={selecionada || undefined}
      className={cn(
        'group/linha border-b border-border/70 transition-colors hover:bg-sage-50/60 data-[selecionada]:bg-sage-50',
        indicador === 'cima' && '[&>td]:shadow-[inset_0_2px_0_var(--bronze-500)]',
        indicador === 'baixo' && '[&>td]:shadow-[inset_0_-2px_0_var(--bronze-500)]',
      )}
    >
      <td className="relative w-10 py-2 pl-4 align-top">
        {acento && <span aria-hidden className={cn('absolute inset-y-1.5 left-0 w-[3px] rounded-r-full', acento)} />}
        <Checkbox className="mt-2" checked={selecionada} onCheckedChange={(v) => aoSelecionar(v === true)} aria-label={`Selecionar ${l.descricao}`} />
      </td>
      <td className="w-7 py-2 align-top">
        {arrastavel ? (
          <button
            ref={setActivatorNodeRef}
            type="button"
            aria-label="Arrastar para reordenar ou mudar de capítulo"
            className="mt-1.5 grid size-6 cursor-grab place-items-center rounded text-muted-foreground/60 opacity-0 transition-opacity group-hover/linha:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100 active:cursor-grabbing"
            {...listeners}
            {...attributes}
          >
            <DotsSixVerticalIcon className="size-4" weight="bold" />
          </button>
        ) : null}
      </td>
      <td className="w-[112px] py-1.5 pr-1 align-top">
        <EdicaoEmLinha rotulo="Código" valor={l.codigo ?? ''} placeholder="Sem código" classeTexto="text-[13px] text-muted-foreground" aoGuardar={(v) => acoes.aoGuardar(l, { codigo: (v as string) || null })} />
      </td>
      <td className="min-w-[200px] py-1.5 pr-2 align-top">
        <EdicaoEmLinha rotulo="Descrição" valor={l.descricao} aoGuardar={(v) => acoes.aoGuardar(l, { descricao: v as string })} classeTexto="font-medium text-foreground" />
        {l.quantidade === null && l.motivo && (
          <p className="flex items-center gap-1 px-2 pt-0.5 text-xs text-warn">
            <WarningIcon weight="fill" className="size-3.5 shrink-0" /> {l.motivo}
          </p>
        )}
      </td>
      <td className="w-[78px] py-1.5 pr-1 align-top">
        <EdicaoEmLinha rotulo="Unidade" valor={l.unidade} formatar={(v) => unidade(v as string)} aoGuardar={(v) => acoes.aoGuardar(l, { unidade: v as string })} />
      </td>
      <td className="w-[132px] py-1.5 pr-2 align-top">
        <EdicaoEmLinha
          rotulo="Quantidade"
          tipo="numero"
          valor={l.quantidade}
          realcarVazio
          placeholder="Em falta"
          aoGuardar={(v) => acoes.aoGuardar(l, { quantidade: v as number | null })}
        />
      </td>
      <td className="w-[136px] py-2 align-top">
        <button
          type="button"
          onClick={() => acoes.aoAbrirOrigem(l)}
          className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[13px] text-muted-foreground transition-colors hover:bg-sage-100 hover:text-sage-700 focus-visible:ring-2 focus-visible:ring-sage-500/40 focus-visible:outline-none"
        >
          <IconeOrigem className="size-3.5 shrink-0" />
          <span className="truncate underline decoration-dotted underline-offset-4">{acoes.rotuloOrigem(l)}</span>
        </button>
      </td>
      <td className="w-[156px] py-2 align-top">
        <div className="mt-1 flex flex-wrap gap-1">
          <EtiquetaEstadoLinha estado={l.estado} eEstimativa={l.e_estimativa} />
        </div>
      </td>
      <td className="w-[84px] py-2 pr-3 align-top">
        <div className="flex items-center justify-end gap-0.5">
          {l.estado !== 'confirmada' && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Confirmar linha"
                    disabled={!podeConfirmar}
                    loading={aConfirmar}
                    onClick={() => acoes.aoConfirmar(l)}
                    className="text-sage-700 hover:bg-sage-100"
                  >
                    {!aConfirmar && <CheckIcon weight="bold" />}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>{podeConfirmar ? 'Confirmar linha' : 'Indique a quantidade para confirmar'}</TooltipContent>
            </Tooltip>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Mais ações">
                <DotsThreeIcon weight="bold" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onSelect={() => acoes.aoAbrirOrigem(l)}>
                <IconeOrigem /> Ver origem
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => acoes.aoDuplicar(l)}>
                <CopyIcon /> Duplicar
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => acoes.aoEliminar(l)}>
                <TrashIcon /> Eliminar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </td>
    </motion.tr>
  )
}

/* ───────── Cabeçalho de capítulo ───────── */

function CabecalhoGrupo({
  g,
  arrastavel,
  recolhido,
  aoRecolher,
  selecionadas,
  aoSelecionar,
  aoAdicionar,
  realce,
}: {
  g: GrupoMapa
  arrastavel: boolean
  recolhido: boolean
  aoRecolher: () => void
  selecionadas: Set<Uuid>
  aoSelecionar: (ids: Uuid[], v: boolean) => void
  aoAdicionar: () => void
  realce: boolean
}) {
  const { setNodeRef } = useDroppable({ id: `cap:${g.capitulo.id}`, disabled: !arrastavel })
  const ids = g.linhas.map((l) => l.id)
  const marcadas = ids.filter((i) => selecionadas.has(i)).length
  const estado = ids.length > 0 && marcadas === ids.length ? true : marcadas > 0 ? 'indeterminate' : false
  return (
    <tr ref={setNodeRef} className={cn('border-b bg-muted/45 transition-colors', realce && 'bg-sage-100 [&>td]:shadow-[inset_0_-2px_0_var(--bronze-500)]')}>
      <td className="w-10 py-2 pl-4">
        {ids.length > 0 && <Checkbox checked={estado} onCheckedChange={(v) => aoSelecionar(ids, v === true)} aria-label={`Selecionar as linhas de ${g.capitulo.nome}`} />}
      </td>
      <td colSpan={8} className="py-2 pr-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={aoRecolher}
            aria-expanded={!recolhido}
            aria-label={recolhido ? `Mostrar ${g.capitulo.nome}` : `Recolher ${g.capitulo.nome}`}
            className="grid size-6 place-items-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <CaretDownIcon className={cn('size-3.5 transition-transform duration-200', recolhido && '-rotate-90')} weight="bold" />
          </button>
          <span className="rounded-md border bg-card px-1.5 py-px text-[11.5px] font-semibold text-muted-foreground tabular">{g.capitulo.codigo}</span>
          <span className="font-display text-[14px] font-semibold text-foreground">{g.capitulo.nome}</span>
          <span className="text-xs text-muted-foreground">{g.total === 1 ? '1 linha' : `${g.total} linhas`}</span>
          {g.porConfirmar > 0 && <Tag tom="warn">{g.porConfirmar} por confirmar</Tag>}
          <Button variant="ghost" size="xs" className="ml-auto" onClick={aoAdicionar}>
            <PlusIcon /> Adicionar linha
          </Button>
        </div>
      </td>
    </tr>
  )
}

/* ───────── Tabela ───────── */

export function TabelaMapa({
  grupos,
  todas,
  arrastavel,
  ocultarVazios,
  selecionadas,
  aoSelecionar,
  aoReordenar,
  aoAdicionarLinha,
  acoes,
}: {
  grupos: GrupoMapa[]
  todas: MapaLinha[]
  arrastavel: boolean
  ocultarVazios: boolean
  selecionadas: Set<Uuid>
  aoSelecionar: (ids: Uuid[], v: boolean) => void
  aoReordenar: (alt: AlteracaoOrdem[]) => void
  aoAdicionarLinha: (capituloId: Uuid) => void
  acoes: Acoes
}) {
  const sensores = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor))
  const [ativo, setAtivo] = useState<string | null>(null)
  const [sobre, setSobre] = useState<string | null>(null)
  const [recolhidos, setRecolhidos] = useState<Set<string>>(new Set())

  const plana = useMemo(() => grupos.flatMap((g) => g.linhas.map((l) => ({ id: l.id, cap: g.capitulo.id }))), [grupos])
  const porId = useMemo(() => new Map(todas.map((l) => [l.id, l])), [todas])
  const indice = (id: string) => plana.findIndex((x) => x.id === id)

  const visiveis = grupos.filter((g) => !ocultarVazios || g.linhas.length > 0)
  const todasVisiveis = visiveis.flatMap((g) => g.linhas.map((l) => l.id))
  const marcadasVisiveis = todasVisiveis.filter((i) => selecionadas.has(i)).length
  let contador = 0

  function aoPassar(e: DragOverEvent) {
    setSobre(e.over ? String(e.over.id) : null)
  }

  function aoTerminar(e: DragEndEvent) {
    const a = String(e.active.id)
    const o = e.over ? String(e.over.id) : null
    setAtivo(null)
    setSobre(null)
    if (!o || o === a) return
    const lista = plana.filter((x) => x.id !== a)
    let cap: string
    let pos: number
    if (o.startsWith('cap:')) {
      cap = o.slice(4)
      const primeiro = lista.findIndex((x) => x.cap === cap)
      pos = primeiro >= 0 ? primeiro : lista.length
    } else {
      const iO = lista.findIndex((x) => x.id === o)
      if (iO < 0) return
      cap = lista[iO].cap
      pos = indice(a) < indice(o) ? iO + 1 : iO
    }
    lista.splice(pos, 0, { id: a, cap })
    const n = new Map<string, number>()
    const alteracoes: AlteracaoOrdem[] = []
    for (const x of lista) {
      const ordem = (n.get(x.cap) ?? 0) + 1
      n.set(x.cap, ordem)
      const orig = porId.get(x.id)
      if (orig && (orig.capitulo_id !== x.cap || orig.ordem !== ordem)) alteracoes.push({ id: x.id, capitulo_id: x.cap, ordem })
    }
    if (alteracoes.length) aoReordenar(alteracoes)
  }

  const linhaAtiva = ativo ? porId.get(ativo) : null

  return (
    <DndContext
      sensors={sensores}
      collisionDetection={closestCenter}
      onDragStart={(e) => setAtivo(String(e.active.id))}
      onDragOver={aoPassar}
      onDragEnd={aoTerminar}
      onDragCancel={() => {
        setAtivo(null)
        setSobre(null)
      }}
    >
      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b bg-muted/30 text-left text-xs text-muted-foreground">
              <th className="w-10 py-2.5 pl-4 font-medium">
                {todasVisiveis.length > 0 && (
                  <Checkbox
                    checked={marcadasVisiveis === todasVisiveis.length ? true : marcadasVisiveis > 0 ? 'indeterminate' : false}
                    onCheckedChange={(v) => aoSelecionar(todasVisiveis, v === true)}
                    aria-label="Selecionar todas as linhas visíveis"
                  />
                )}
              </th>
              <th className="w-7" />
              <th className="px-2 py-2.5 font-medium">Código</th>
              <th className="px-2 py-2.5 font-medium">Descrição</th>
              <th className="px-2 py-2.5 font-medium">Un.</th>
              <th className="px-2 py-2.5 text-right font-medium">Quantidade</th>
              <th className="px-2 py-2.5 font-medium">Origem</th>
              <th className="py-2.5 font-medium">Estado</th>
              <th className="py-2.5 pr-3 text-right font-medium">Ações</th>
            </tr>
          </thead>
          {visiveis.map((g) => {
            const recolhido = recolhidos.has(g.capitulo.id)
            return (
              <tbody key={g.capitulo.id}>
                <CabecalhoGrupo
                  g={g}
                  arrastavel={arrastavel}
                  recolhido={recolhido}
                  aoRecolher={() =>
                    setRecolhidos((s) => {
                      const n = new Set(s)
                      if (n.has(g.capitulo.id)) n.delete(g.capitulo.id)
                      else n.add(g.capitulo.id)
                      return n
                    })
                  }
                  selecionadas={selecionadas}
                  aoSelecionar={aoSelecionar}
                  aoAdicionar={() => aoAdicionarLinha(g.capitulo.id)}
                  realce={!!ativo && sobre === `cap:${g.capitulo.id}`}
                />
                {!recolhido &&
                  g.linhas.map((l) => (
                    <LinhaMapa
                      key={l.id}
                      l={l}
                      indice={contador++}
                      arrastavel={arrastavel}
                      selecionada={selecionadas.has(l.id)}
                      aoSelecionar={(v) => aoSelecionar([l.id], v)}
                      indicador={ativo && sobre === l.id && ativo !== l.id ? (indice(ativo) < indice(l.id) ? 'baixo' : 'cima') : null}
                      acoes={acoes}
                    />
                  ))}
                {!recolhido && g.linhas.length === 0 && (
                  <tr className="border-b">
                    <td colSpan={9} className="px-4 py-5">
                      <div className="flex items-center justify-center gap-3 rounded-lg border border-dashed py-4 text-[13px] text-muted-foreground">
                        Capítulo vazio. Adicione a primeira linha{arrastavel ? ' ou arraste linhas para aqui' : ''}.
                        <Button variant="outline" size="xs" onClick={() => aoAdicionarLinha(g.capitulo.id)}>
                          <PlusIcon /> Adicionar linha
                        </Button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            )
          })}
        </table>
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>
        {linhaAtiva && (
          <div className="flex w-[520px] items-center gap-3 rounded-lg border border-sage-500/50 bg-card px-3 py-2.5 shadow-pop">
            <DotsSixVerticalIcon className="size-4 text-sage-700" weight="bold" />
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{linhaAtiva.descricao}</span>
            <span className="text-[13px] text-muted-foreground tabular">
              {linhaAtiva.quantidade === null ? 'Em falta' : `${formatQtd(linhaAtiva.quantidade)} ${unidade(linhaAtiva.unidade)}`}
            </span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
