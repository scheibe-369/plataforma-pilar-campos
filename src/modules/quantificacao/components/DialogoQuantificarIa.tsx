import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { CheckCircleIcon, FilePdfIcon, ImageIcon, InfoIcon, ListChecksIcon, SparkleIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { IconeFicheiro } from '@/modules/ficheiros'
import { useCriarTarefa } from '@/modules/tarefas'
import type { Ficheiro, MapaLinha, Projeto, TipoFicheiro, TipoTarefa, Uuid } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro } from '@/shared/lib/erros'
import { formatData } from '@/shared/lib/format'
import { mola } from '@/shared/ui/motion'

interface Modo {
  tarefa: TipoTarefa
  tipoFicheiro: TipoFicheiro
  rotulo: string
  descricao: string
  Icone: typeof FilePdfIcon
  enviar: string
}

const MODOS: Record<Projeto['tipo'], Modo[]> = {
  obra: [
    {
      tarefa: 'quantificar_plantas',
      tipoFicheiro: 'planta',
      rotulo: 'Plantas',
      descricao: 'A IA lê cada folha e mede paredes, áreas, vãos e pontos.',
      Icone: FilePdfIcon,
      enviar: 'planta',
    },
  ],
  mobiliario: [
    {
      tarefa: 'quantificar_promob',
      tipoFicheiro: 'listagem_promob',
      rotulo: 'Listagem do Promob',
      descricao: 'Converte cada linha da listagem em linhas do mapa.',
      Icone: ListChecksIcon,
      enviar: 'listagem_promob',
    },
    {
      tarefa: 'quantificar_imagem',
      tipoFicheiro: 'imagem',
      rotulo: 'Imagem com medidas',
      descricao: 'Estimativa rápida. As linhas ficam marcadas como estimativa.',
      Icone: ImageIcon,
      enviar: 'imagem',
    },
  ],
}

/** "Quantificar com IA": escolha do modo e dos ficheiros (PRD T6). */
export function DialogoQuantificarIa({
  aberto,
  aoMudar,
  projeto,
  ficheiros,
  linhas,
  aoIniciar,
}: {
  aberto: boolean
  aoMudar: (v: boolean) => void
  projeto: Projeto
  ficheiros: Ficheiro[]
  linhas: MapaLinha[]
  aoIniciar: (tarefaId: Uuid) => void
}) {
  const modos = MODOS[projeto.tipo]
  const disponiveis = (m: Modo) => ficheiros.filter((f) => f.tipo === m.tipoFicheiro && (m.tipoFicheiro !== 'planta' || (f.n_folhas ?? 0) > 0))
  const primeiroComFicheiros = modos.find((m) => disponiveis(m).length > 0) ?? modos[0]
  const [modo, setModo] = useState<Modo>(primeiroComFicheiros)
  const [escolhidos, setEscolhidos] = useState<Set<Uuid>>(new Set())
  const [erro, setErro] = useState<string | null>(null)
  const criar = useCriarTarefa()

  useEffect(() => {
    if (!aberto) return
    setModo(primeiroComFicheiros)
    setEscolhidos(new Set(disponiveis(primeiroComFicheiros).map((f) => f.id)))
    setErro(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto])

  const lista = disponiveis(modo)
  const aSubstituir = useMemo(
    () =>
      linhas.filter(
        (l) =>
          !!l.ficheiro_id &&
          escolhidos.has(l.ficheiro_id) &&
          ['planta', 'promob', 'imagem'].includes(l.origem_tipo) &&
          (l.estado === 'por_confirmar' || l.estado === 'estimativa'),
      ).length,
    [linhas, escolhidos],
  )
  const jaQuantificados = linhas.some((l) => !!l.ficheiro_id && escolhidos.has(l.ficheiro_id))

  function escolherModo(m: Modo) {
    setModo(m)
    setEscolhidos(new Set(disponiveis(m).map((f) => f.id)))
    setErro(null)
  }

  async function iniciar() {
    setErro(null)
    try {
      const id = await criar.mutateAsync({ tipo: modo.tarefa, projeto_id: projeto.id, parametros: { ficheiro_ids: [...escolhidos] } })
      toast.success('Quantificação iniciada', { description: 'Pode continuar a trabalhar. O progresso aparece no topo da página.' })
      aoIniciar(id)
      aoMudar(false)
    } catch (e) {
      setErro(mensagemDeErro(e))
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={aoMudar}>
      <DialogContent className="sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle>Quantificar com IA</DialogTitle>
          <DialogDescription>Escolha a fonte e os ficheiros. As linhas novas entram no mapa por confirmar.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {modos.length > 1 && (
            <div role="radiogroup" aria-label="Modo" className="grid grid-cols-2 gap-2">
              {modos.map((m) => {
                const ativo = m.tarefa === modo.tarefa
                const n = disponiveis(m).length
                return (
                  <button
                    key={m.tarefa}
                    type="button"
                    role="radio"
                    aria-checked={ativo}
                    onClick={() => escolherModo(m)}
                    className={cn(
                      'relative flex items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-[border-color,background-color,box-shadow] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-sage-500/40',
                      ativo ? 'border-sage-500 bg-sage-50/70 shadow-[0_0_0_3px] shadow-sage-500/15' : 'bg-card hover:border-sage-500/40',
                    )}
                  >
                    <m.Icone className={cn('mt-0.5 size-5 shrink-0', ativo ? 'text-sage-700' : 'text-muted-foreground')} />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-foreground">{m.rotulo}</span>
                      <span className="block text-xs text-muted-foreground">{n ? (n === 1 ? '1 ficheiro' : `${n} ficheiros`) : 'Sem ficheiros enviados'}</span>
                    </span>
                    {ativo && (
                      <motion.span layoutId="modo-ia" transition={mola} className="absolute top-2.5 right-2.5 text-sage-700">
                        <CheckCircleIcon weight="fill" className="size-4" />
                      </motion.span>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          <p className="text-[13px] text-muted-foreground">{modo.descricao}</p>

          {lista.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-8 text-center">
              <modo.Icone className="size-6 text-muted-foreground" />
              <p className="text-sm text-foreground">Ainda não há {modo.rotulo.toLowerCase()} neste projeto.</p>
              <Button asChild variant="outline" size="sm">
                <Link to={`/projetos/${projeto.id}/ficheiros?enviar=${modo.enviar}`} onClick={() => aoMudar(false)}>
                  Enviar em Ficheiros
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="scrollbar-thin flex max-h-[240px] flex-col gap-1.5 overflow-y-auto" aria-label="Ficheiros a usar">
              {lista.map((f) => {
                const marcado = escolhidos.has(f.id)
                return (
                  <li key={f.id}>
                    <label
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors',
                        marcado ? 'border-sage-500/50 bg-sage-50/60' : 'hover:bg-muted/50',
                      )}
                    >
                      <Checkbox
                        checked={marcado}
                        onCheckedChange={(v) =>
                          setEscolhidos((s) => {
                            const n = new Set(s)
                            if (v) n.add(f.id)
                            else n.delete(f.id)
                            return n
                          })
                        }
                        aria-label={f.nome}
                      />
                      <IconeFicheiro nome={f.nome} className="size-8" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">{f.nome}</span>
                        <span className="block text-xs text-muted-foreground">
                          {f.n_folhas ? `${f.n_folhas} folhas · ` : ''}
                          enviado em {formatData(f.criado_em)}
                        </span>
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          )}

          <div className="flex items-start gap-2.5 rounded-lg border border-sage-200 bg-sage-50 px-3.5 py-3 text-[13px] leading-relaxed text-sage-700">
            <InfoIcon className="mt-0.5 size-4 shrink-0" />
            <p>
              Voltar a quantificar substitui só as linhas vindas da IA destes ficheiros que ainda não foram confirmadas (por confirmar ou estimativa). Linhas
              confirmadas, manuais e de Excel ficam como estão.
              {jaQuantificados && (
                <span className="mt-1 block font-medium">
                  {aSubstituir === 0
                    ? 'Nenhuma linha vai ser substituída.'
                    : aSubstituir === 1
                      ? '1 linha não confirmada vai ser substituída.'
                      : `${aSubstituir} linhas não confirmadas vão ser substituídas.`}
                </span>
              )}
            </p>
          </div>

          {erro && (
            <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
              {erro}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => aoMudar(false)}>
            Cancelar
          </Button>
          <Button onClick={iniciar} disabled={escolhidos.size === 0 || lista.length === 0} loading={criar.isPending}>
            <SparkleIcon />
            {jaQuantificados ? 'Quantificar de novo' : 'Quantificar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
