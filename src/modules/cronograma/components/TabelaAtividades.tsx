import { useState, type CSSProperties } from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowCounterClockwiseIcon, DotsSixVerticalIcon, PushPinIcon, TrashIcon } from '@phosphor-icons/react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { CronogramaAtividade, Uuid } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { toastErro } from '@/shared/lib/erros'
import { formatData, formatNumero } from '@/shared/lib/format'
import { Confirmacao } from '@/shared/ui/Confirmacao'
import { EdicaoEmLinha } from '@/shared/ui/EdicaoEmLinha'
import { useAtualizarAtividade, useEliminarAtividade, useReordenarAtividades } from '../api'
import { SeletorPrecedencias } from './SeletorPrecedencias'

const CABECALHOS: { rotulo: string; className?: string; titulo?: string }[] = [
  { rotulo: 'Ordem', className: 'w-[68px] pl-4', titulo: 'Arraste para mudar a ordem' },
  { rotulo: 'Atividade', className: 'min-w-[200px]' },
  { rotulo: 'Horas de MO', className: 'w-[92px] text-right', titulo: 'Horas de mão de obra, vindas do orçamento' },
  { rotulo: 'Pessoas', className: 'w-[78px] text-right', titulo: 'Pessoas na equipa' },
  { rotulo: 'Duração (dias úteis)', className: 'w-[150px] text-right' },
  { rotulo: 'Depois de', className: 'w-[190px]' },
  { rotulo: 'Início e fim', className: 'w-[108px] text-right' },
  { rotulo: '', className: 'w-10' },
]

function LinhaAtividade({
  atividade,
  todas,
  indice,
  projetoId,
  aoEliminar,
}: {
  atividade: CronogramaAtividade
  todas: CronogramaAtividade[]
  indice: number
  projetoId: Uuid
  aoEliminar: (a: CronogramaAtividade) => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: atividade.id })
  const atualizar = useAtualizarAtividade(projetoId)
  const manual = atividade.horas_mo === 0 && !atividade.orcamento_id

  const estilo: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    position: 'relative',
    zIndex: isDragging ? 2 : undefined,
    animationDelay: `${Math.min(indice, 30) * 20}ms`,
  }

  const guardar = (alt: Parameters<typeof atualizar.mutateAsync>[0]['alt'], recalcula = true) =>
    atualizar.mutateAsync({ id: atividade.id, alt, recalcula })

  return (
    <tr
      ref={setNodeRef}
      style={estilo}
      className={cn(
        'group border-b border-border/70 bg-card transition-colors animate-in fill-mode-backwards fade-in-0 duration-300 hover:bg-sage-50/60',
        isDragging && 'bg-card shadow-pop ring-1 ring-sage-500/30',
      )}
    >
      <td className="pl-1.5">
        <div className="flex items-center gap-0.5">
          <button
            ref={setActivatorNodeRef}
            type="button"
            aria-label={`Arrastar ${atividade.nome} para mudar a ordem`}
            className="grid size-7 cursor-grab touch-none place-items-center rounded-md text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <DotsSixVerticalIcon weight="bold" className="size-4" />
          </button>
          <span className="text-[13px] text-muted-foreground tabular">{atividade.ordem}</span>
        </div>
      </td>
      <td className="px-1 py-1.5">
        <EdicaoEmLinha
          rotulo={`Nome da atividade ${atividade.ordem}`}
          valor={atividade.nome}
          classeTexto="font-medium"
          aoGuardar={async (v) => {
            if (!v) throw new Error('Indique o nome da atividade.')
            await guardar({ nome: v }, false)
          }}
        />
        {manual && <span className="ml-2 text-[11.5px] text-muted-foreground">Adicionada à mão</span>}
      </td>
      <td className="px-3 text-right text-[13px] text-muted-foreground tabular">{manual ? '' : formatNumero(atividade.horas_mo, 1, 0)}</td>
      <td className="px-1">
        <EdicaoEmLinha
          tipo="numero"
          casas={0}
          rotulo={`Pessoas na equipa de ${atividade.nome}`}
          valor={atividade.equipa as number | null}
          aoGuardar={async (v) => {
            if (v === null || !Number.isInteger(v) || v < 1) throw new Error('A equipa tem de ter pelo menos 1 pessoa (número inteiro).')
            await guardar({ equipa: v })
          }}
        />
      </td>
      <td className="px-1">
        <div className="flex items-center justify-end gap-1">
          {atividade.duracao_forcada && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-bronze-100 bg-bronze-50 px-1.5 py-0.5 text-[10.5px] font-medium text-bronze-700">
                  <PushPinIcon weight="fill" className="size-3" />
                  Forçada
                </span>
              </TooltipTrigger>
              <TooltipContent>{manual ? 'Atividade sem horas do orçamento: a duração é introduzida à mão.' : 'Duração introduzida à mão. Não é recalculada pela equipa.'}</TooltipContent>
            </Tooltip>
          )}
          <EdicaoEmLinha
            tipo="numero"
            casas={0}
            className="w-[72px]"
            rotulo={`Duração em dias úteis de ${atividade.nome}`}
            valor={atividade.duracao_dias as number | null}
            aoGuardar={async (v) => {
              if (v === null || !Number.isInteger(v) || v < 1) throw new Error('A duração tem de ser um número inteiro de dias úteis, pelo menos 1.')
              await guardar({ duracao_dias: v, duracao_forcada: true })
            }}
          />
          {atividade.duracao_forcada && !manual && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Voltar à duração calculada"
                  onClick={() => guardar({ duracao_forcada: false }).catch(toastErro)}
                >
                  <ArrowCounterClockwiseIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Voltar à duração calculada pelas horas e pela equipa</TooltipContent>
            </Tooltip>
          )}
        </div>
      </td>
      <td className="px-1">
        <SeletorPrecedencias atividade={atividade} todas={todas} aoGuardar={(p) => guardar({ predecessoras: p })} />
      </td>
      <td className="px-3 py-1.5 text-right text-[13px] leading-tight whitespace-nowrap tabular">
        <span className="block">{formatData(atividade.data_inicio)}</span>
        <span className="block font-medium text-foreground">
          <span className="text-muted-foreground">a </span>
          {formatData(atividade.data_fim)}
        </span>
      </td>
      <td className="pr-2">
        <Button
          variant="ghost-danger"
          size="icon-sm"
          aria-label={`Eliminar ${atividade.nome}`}
          className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
          onClick={() => aoEliminar(atividade)}
        >
          <TrashIcon />
        </Button>
      </td>
    </tr>
  )
}

/** Tabela de atividades (PRD T9): ordem por arrastar, edição em linha e recálculo a cada mudança. */
export function TabelaAtividades({ atividades, projetoId }: { atividades: CronogramaAtividade[]; projetoId: Uuid }) {
  const qc = useQueryClient()
  const reordenar = useReordenarAtividades()
  const eliminar = useEliminarAtividade(projetoId)
  const [ordemLocal, setOrdemLocal] = useState<Uuid[] | null>(null)
  const [aEliminar, setAEliminar] = useState<CronogramaAtividade | null>(null)

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const porId = new Map(atividades.map((a) => [a.id, a]))
  const linhas = ordemLocal ? (ordemLocal.map((id) => porId.get(id)).filter(Boolean) as CronogramaAtividade[]) : atividades

  async function aoLargar(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const ids = linhas.map((a) => a.id)
    const novos = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
    setOrdemLocal(novos)
    const mudancas = novos.map((id, i) => ({ id, ordem: i + 1 })).filter((m) => porId.get(m.id)?.ordem !== m.ordem)
    try {
      await reordenar.mutateAsync(mudancas)
      await qc.refetchQueries({ queryKey: ['cronograma_atividades', projetoId] })
    } catch (err) {
      toastErro(err)
    } finally {
      setOrdemLocal(null)
    }
  }

  return (
    <>
      <div className="relative w-full overflow-x-auto">
        <table className="w-full caption-bottom text-sm">
          <thead className="bg-muted/40">
            <tr className="border-b">
              {CABECALHOS.map((c, i) => (
                <th key={i} title={c.titulo} className={cn('h-10 px-3 text-left align-middle text-xs font-medium whitespace-nowrap text-muted-foreground', c.className)}>
                  {c.rotulo}
                </th>
              ))}
            </tr>
          </thead>
          <DndContext sensors={sensores} collisionDetection={closestCenter} onDragEnd={aoLargar}>
            <SortableContext items={linhas.map((a) => a.id)} strategy={verticalListSortingStrategy}>
              <tbody>
                {linhas.map((a, i) => (
                  <LinhaAtividade key={a.id} atividade={a} todas={atividades} indice={i} projetoId={projetoId} aoEliminar={setAEliminar} />
                ))}
              </tbody>
            </SortableContext>
          </DndContext>
        </table>
      </div>
      <Confirmacao
        aberto={!!aEliminar}
        aoMudar={(v) => !v && setAEliminar(null)}
        titulo="Eliminar atividade?"
        descricao={
          <>
            A atividade <strong className="text-foreground">{aEliminar?.nome}</strong> sai do cronograma e deixa de ser precedência de outras. As datas são recalculadas.
          </>
        }
        rotuloConfirmar="Eliminar atividade"
        perigo
        aoConfirmar={() => eliminar.mutateAsync(aEliminar!.id)}
      />
    </>
  )
}
