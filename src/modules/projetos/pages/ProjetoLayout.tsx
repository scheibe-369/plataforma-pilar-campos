import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeftIcon, ArmchairIcon, BuildingsIcon, FolderDashedIcon } from '@phosphor-icons/react'
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EtiquetaEstadoProjeto, TIPO_PROJETO } from '@/modules/referencias'
import { ProgressoTarefa, useTarefa, useTarefaAtiva } from '@/modules/tarefas'
import { cn } from '@/shared/lib/cn'
import { Erro, Vazio } from '@/shared/ui/Estados'
import { EASE_OUT } from '@/shared/ui/motion'
import { Tag } from '@/shared/ui/Tag'
import { useIndicador } from '@/shared/ui/useIndicador'
import { useProjeto } from '../api'
import type { ContextoProjeto } from '../hooks/useProjetoAtual'

const SEPARADORES = [
  { caminho: '', rotulo: 'Resumo' },
  { caminho: 'ficheiros', rotulo: 'Ficheiros' },
  { caminho: 'quantificacao', rotulo: 'Quantificação' },
  { caminho: 'orcamento', rotulo: 'Orçamento' },
  { caminho: 'proposta', rotulo: 'Proposta' },
  { caminho: 'cronograma', rotulo: 'Cronograma' },
  { caminho: 'compras', rotulo: 'Compras' },
]

/** Tarefa em curso no cabeçalho, com atualização imediata por Realtime. */
function TarefaDoCabecalho({ projetoId }: { projetoId: string }) {
  const { data: ativa } = useTarefaAtiva(projetoId)
  const { data: viva } = useTarefa(ativa?.id)
  const t = viva ?? ativa
  return (
    <AnimatePresence>
      {t && (t.estado === 'pendente' || t.estado === 'em_curso') && (
        <motion.div key={t.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} className="w-[340px]">
          <ProgressoTarefa tarefa={t} compacto />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Cabeçalho comum e separadores de `/projetos/:id` (PRD 3 e 5). */
export function ProjetoLayout() {
  const { id } = useParams()
  const local = useLocation()
  const consulta = useProjeto(id)
  const base = `/projetos/${id}`
  const separadorAtual = local.pathname.slice(base.length + 1).split('/')[0] ?? ''
  const indicador = useIndicador(SEPARADORES.findIndex((s) => s.caminho === separadorAtual))

  if (consulta.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-8 w-[420px]" />
        <Skeleton className="h-4 w-[260px]" />
        <Skeleton className="mt-4 h-10 w-full" />
      </div>
    )
  }
  if (consulta.isError) return <Erro erro={consulta.error} aoTentar={() => void consulta.refetch()} />
  const projeto = consulta.data
  if (!projeto) {
    return (
      <Vazio
        icone={<FolderDashedIcon />}
        titulo="Projeto não encontrado"
        descricao="O projeto pode ter sido eliminado."
        acoes={
          <Button asChild>
            <Link to="/projetos">Ver projetos</Link>
          </Button>
        }
      />
    )
  }

  const contexto: ContextoProjeto = { projeto }

  return (
    <>
      <header className="no-print mb-5">
        <Link to="/projetos" className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeftIcon className="size-3.5" /> Projetos
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="rounded-md border bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground tabular">{projeto.codigo}</span>
              <EtiquetaEstadoProjeto estado={projeto.estado} />
              <Tag tom="outline" icone={projeto.tipo === 'obra' ? <BuildingsIcon /> : <ArmchairIcon />}>
                {TIPO_PROJETO[projeto.tipo]}
              </Tag>
            </div>
            <h1 className="truncate font-display text-[26px] leading-tight font-semibold">{projeto.nome}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {projeto.cliente_nome}
              {projeto.cliente_contacto && <span className="text-muted-foreground/70"> · {projeto.cliente_contacto}</span>}
            </p>
          </div>
          <TarefaDoCabecalho projetoId={projeto.id} />
        </div>

        <nav aria-label="Separadores do projeto" className="relative mt-5 flex gap-1 overflow-x-auto overflow-y-hidden border-b [scrollbar-width:none]">
          <motion.span aria-hidden style={indicador.estilo} className="absolute bottom-0 left-0 px-2">
            <span className="block h-[2.5px] rounded-full bg-bronze-500" />
          </motion.span>
          {SEPARADORES.map((s, i) => {
            const ativo = separadorAtual === s.caminho
            return (
              <NavLink
                key={s.caminho}
                ref={indicador.registar(i)}
                to={s.caminho ? `${base}/${s.caminho}` : base}
                end={!s.caminho}
                className={cn(
                  'relative px-3.5 pt-2 pb-3 text-sm font-medium whitespace-nowrap transition-colors duration-200 outline-none focus-visible:text-foreground',
                  ativo ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {s.rotulo}
              </NavLink>
            )
          })}
        </nav>
      </header>

      <motion.div key={separadorAtual} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: EASE_OUT }}>
        <Outlet context={contexto} />
      </motion.div>
    </>
  )
}
