import { useMemo, useState } from 'react'
import { CaretDownIcon, TreeStructureIcon } from '@phosphor-icons/react'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { CronogramaAtividade, Uuid } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro } from '@/shared/lib/erros'
import { IndicadorGravacao } from '@/shared/ui/EdicaoEmLinha'

/** Atividades que dependem (direta ou indiretamente) de `id`: escolhê-las criaria um ciclo. */
function dependentes(id: Uuid, todas: CronogramaAtividade[]): Set<Uuid> {
  const resultado = new Set<Uuid>()
  const pilha = [id]
  while (pilha.length) {
    const atual = pilha.pop()!
    for (const a of todas) {
      if (a.predecessoras.includes(atual) && !resultado.has(a.id)) {
        resultado.add(a.id)
        pilha.push(a.id)
      }
    }
  }
  return resultado
}

/** "Depois de": escolha múltipla das atividades que têm de terminar antes desta (PRD T9). */
export function SeletorPrecedencias({
  atividade,
  todas,
  aoGuardar,
}: {
  atividade: CronogramaAtividade
  todas: CronogramaAtividade[]
  aoGuardar: (predecessoras: Uuid[]) => Promise<unknown>
}) {
  const [aberto, setAberto] = useState(false)
  const [estado, setEstado] = useState<'parado' | 'a_guardar' | 'guardado' | 'erro'>('parado')
  const [erro, setErro] = useState<string | null>(null)
  const bloqueadas = useMemo(() => dependentes(atividade.id, todas), [atividade.id, todas])
  const nomes = atividade.predecessoras.map((p) => todas.find((a) => a.id === p)).filter(Boolean) as CronogramaAtividade[]

  async function alternar(id: Uuid, marcado: boolean) {
    const nova = marcado ? [...atividade.predecessoras, id] : atividade.predecessoras.filter((p) => p !== id)
    setEstado('a_guardar')
    setErro(null)
    try {
      await aoGuardar(nova)
      setEstado('guardado')
      setTimeout(() => setEstado('parado'), 1400)
    } catch (e) {
      setEstado('erro')
      setErro(mensagemDeErro(e, 'Não foi possível guardar.'))
    }
  }

  return (
    <div className="flex items-center gap-1">
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Depois de, para ${atividade.nome}`}
            className={cn(
              'flex h-8 w-full min-w-0 items-center justify-between gap-1.5 rounded-md border border-transparent px-2 text-left text-sm transition-[background-color,border-color] duration-150 outline-none',
              'hover:border-border hover:bg-card focus-visible:border-sage-500 focus-visible:bg-card',
              aberto && 'border-sage-500 bg-card',
            )}
          >
            <span className={cn('truncate', !nomes.length && 'text-muted-foreground')}>
              {nomes.length === 0 ? 'Início da obra' : nomes.length === 1 ? `${nomes[0].ordem}. ${nomes[0].nome}` : `${nomes.length} atividades`}
            </span>
            <CaretDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[340px] p-0">
          <div className="flex items-center gap-2 border-b px-3.5 py-2.5">
            <TreeStructureIcon className="size-4 text-sage-700" />
            <p className="text-[13px] font-medium">Começa depois de</p>
          </div>
          <ul className="scrollbar-thin max-h-72 overflow-y-auto p-1.5">
            {todas
              .filter((a) => a.id !== atividade.id)
              .map((a) => {
                const marcado = atividade.predecessoras.includes(a.id)
                const ciclo = bloqueadas.has(a.id) && !marcado
                return (
                  <li key={a.id}>
                    <label
                      className={cn(
                        'flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-sage-50',
                        ciclo && 'cursor-not-allowed opacity-50 hover:bg-transparent',
                      )}
                      title={ciclo ? 'Esta atividade já depende desta. Escolhê-la criaria um ciclo.' : undefined}
                    >
                      <Checkbox
                        checked={marcado}
                        disabled={ciclo || estado === 'a_guardar'}
                        onCheckedChange={(v) => void alternar(a.id, v === true)}
                      />
                      <span className="w-6 shrink-0 text-xs text-muted-foreground tabular">{a.ordem}.</span>
                      <span className="truncate">{a.nome}</span>
                    </label>
                  </li>
                )
              })}
          </ul>
          <p className="border-t px-3.5 py-2 text-xs text-muted-foreground">Sem nenhuma escolhida, a atividade começa na data de início da obra.</p>
        </PopoverContent>
      </Popover>
      <IndicadorGravacao estado={estado} erro={erro} />
    </div>
  )
}
