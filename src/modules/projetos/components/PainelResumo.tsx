import { useState } from 'react'
import { motion } from 'motion/react'
import { CaretRightIcon, CheckCircleIcon, LockSimpleIcon, LockSimpleOpenIcon, TrashIcon } from '@phosphor-icons/react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ESTADO_TAREFA, TIPO_TAREFA, useNomeUtilizador } from '@/modules/referencias'
import { IconeTarefa, useTarefasRecentes } from '@/modules/tarefas'
import type { Projeto, ProjetoPendencias } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { formatDataHora, formatPct } from '@/shared/lib/format'
import { toastErro } from '@/shared/lib/erros'
import { CampoData } from '@/shared/ui/CampoData'
import { Confirmacao } from '@/shared/ui/Confirmacao'
import { EdicaoEmLinha, IndicadorGravacao } from '@/shared/ui/EdicaoEmLinha'
import { Erro } from '@/shared/ui/Estados'
import { Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { NumeroAnimado } from '@/shared/ui/Numero'
import { Tag } from '@/shared/ui/Tag'
import { useAtualizarProjeto, useDefinirEstadoProjeto, useEliminarProjeto, useOrcamentosDoProjeto, usePendencias } from '../api'

/* ───────── Pendências ───────── */

const PENDENCIAS: { chave: keyof Omit<ProjetoPendencias, 'projeto_id'>; singular: string; plural: string; caminho: string; bloqueia: boolean }[] = [
  { chave: 'linhas_por_confirmar', singular: 'linha do mapa por confirmar', plural: 'linhas do mapa por confirmar', caminho: 'quantificacao?filtro=por_confirmar', bloqueia: false },
  { chave: 'linhas_sem_quantidade', singular: 'linha sem quantidade', plural: 'linhas sem quantidade', caminho: 'quantificacao?filtro=sem_quantidade', bloqueia: true },
  { chave: 'linhas_sem_composicao', singular: 'linha sem composição', plural: 'linhas sem composição', caminho: 'orcamento?alerta=sem_composicao', bloqueia: true },
  { chave: 'artigos_sem_preco', singular: 'artigo sem preço', plural: 'artigos sem preço', caminho: 'orcamento?alerta=sem_preco', bloqueia: true },
  { chave: 'composicoes_por_confirmar', singular: 'composição por confirmar', plural: 'composições por confirmar', caminho: 'orcamento?alerta=composicao_por_confirmar', bloqueia: true },
  { chave: 'precos_antigos', singular: 'preço antigo', plural: 'preços antigos', caminho: 'orcamento?alerta=preco_antigo', bloqueia: false },
]

export function Pendencias({ projeto }: { projeto: Projeto }) {
  const q = usePendencias(projeto.id)
  const base = `/projetos/${projeto.id}`
  const ativas = q.data ? PENDENCIAS.filter((p) => q.data![p.chave] > 0) : []
  return (
    <Cartao>
      <CartaoCabecalho titulo="Pendências" descricao="O que falta resolver. Cada uma leva ao sítio onde se resolve." />
      {q.isPending ? (
        <div className="flex flex-col gap-2 p-5">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </div>
      ) : q.isError ? (
        <Erro erro={q.error} aoTentar={() => void q.refetch()} />
      ) : ativas.length === 0 ? (
        <div className="flex items-center gap-3 px-5 py-6 text-sm text-sage-700">
          <CheckCircleIcon weight="fill" className="size-5" />
          Sem pendências neste projeto.
        </div>
      ) : (
        <ul className="flex flex-col p-2">
          {ativas.map((p, i) => {
            const n = q.data![p.chave]
            return (
              <motion.li key={p.chave} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04, ease: EASE_OUT }}>
                <Link to={`${base}/${p.caminho}`} className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-sage-50">
                  <span
                    className={cn(
                      'grid h-7 min-w-9 place-items-center rounded-md px-2 text-sm font-semibold tabular',
                      p.bloqueia ? 'bg-danger-bg text-danger' : 'bg-warn-bg text-warn',
                    )}
                  >
                    {n}
                  </span>
                  <span className="flex-1 text-sm text-foreground">{n === 1 ? p.singular : p.plural}</span>
                  {p.bloqueia && <Tag tom="danger">Impede a emissão</Tag>}
                  <CaretRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </Link>
              </motion.li>
            )
          })}
        </ul>
      )}
    </Cartao>
  )
}

/* ───────── Totais do orçamento mais recente ───────── */

export function TotaisResumo({ projeto }: { projeto: Projeto }) {
  const q = useOrcamentosDoProjeto(projeto.id)
  const o = q.data?.[0]
  const linhas = o
    ? [
        { rotulo: 'Custo', valor: o.total_custo },
        { rotulo: `Margem (${formatPct(o.total_custo ? (o.total_margem / o.total_custo) * 100 : 0)})`, valor: o.total_margem },
        { rotulo: 'Venda sem IVA', valor: o.total_venda },
        { rotulo: `IVA (${formatPct(o.iva_pct)})`, valor: o.total_iva },
      ]
    : []
  return (
    <Cartao className="overflow-hidden">
      <CartaoCabecalho
        titulo="Totais"
        descricao={o ? `Orçamento v${o.versao}, ${o.estado === 'emitido' ? 'emitido' : 'rascunho'}` : 'Do orçamento mais recente'}
        acoes={o && <Tag tom={o.estado === 'emitido' ? 'ok' : o.desatualizado ? 'warn' : 'outline'}>{o.estado === 'emitido' ? 'Emitido' : o.desatualizado ? 'Desatualizado' : 'Rascunho'}</Tag>}
      />
      {q.isPending ? (
        <div className="flex flex-col gap-2.5 p-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-4" />
          ))}
        </div>
      ) : !o ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Ainda não há orçamento. Os totais aparecem depois de orçamentar.</p>
      ) : (
        <>
          <dl className="flex flex-col gap-2.5 px-5 py-4 text-sm">
            {linhas.map((l) => (
              <div key={l.rotulo} className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">{l.rotulo}</dt>
                <dd className="font-medium">
                  <NumeroAnimado valor={l.valor} />
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex items-baseline justify-between gap-3 bg-graphite px-5 py-4 text-white">
            <span className="text-sm text-white/75">Total com IVA</span>
            <span className="font-display text-xl font-semibold tracking-tight">
              <NumeroAnimado valor={o.total_com_iva} />
            </span>
          </div>
        </>
      )}
    </Cartao>
  )
}

/* ───────── Dados do projeto (editáveis, menos o tipo) ───────── */

/** Linha rótulo + campo. Fica fora do componente para os campos não remontarem a cada render. */
function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-2">
      <span className="text-[13px] text-muted-foreground">{rotulo}</span>
      {children}
    </div>
  )
}

export function DadosProjeto({ projeto }: { projeto: Projeto }) {
  const atualizar = useAtualizarProjeto(projeto.id)
  const estado = useDefinirEstadoProjeto()
  const eliminar = useEliminarProjeto()
  const navegar = useNavigate()
  const [confirmarEliminar, setConfirmarEliminar] = useState(false)
  const [gravacaoData, setGravacaoData] = useState<'parado' | 'a_guardar' | 'guardado' | 'erro'>('parado')
  const fechado = projeto.estado === 'fechado'

  const guardar = (campo: 'nome' | 'cliente_nome' | 'cliente_contacto' | 'notas') => async (v: string | null) => {
    if ((campo === 'nome' || campo === 'cliente_nome') && !v) throw new Error('Este campo é obrigatório.')
    await atualizar.mutateAsync({ [campo]: v || null })
  }

  async function guardarData(iso: string | null) {
    if (iso === projeto.data_inicio) return
    setGravacaoData('a_guardar')
    try {
      await atualizar.mutateAsync({ data_inicio: iso })
      setGravacaoData('guardado')
      setTimeout(() => setGravacaoData('parado'), 1500)
    } catch (e) {
      setGravacaoData('erro')
      toastErro(e)
    }
  }

  return (
    <Cartao>
      <CartaoCabecalho titulo="Dados do projeto" descricao="Clique num valor para editar. Grava ao sair do campo." />
      <div className="flex flex-col gap-1.5 px-3 py-3">
        <Linha rotulo="Nome">
          <EdicaoEmLinha rotulo="Nome do projeto" valor={projeto.nome} aoGuardar={guardar('nome')} />
        </Linha>
        <Linha rotulo="Cliente">
          <EdicaoEmLinha rotulo="Nome do cliente" valor={projeto.cliente_nome} aoGuardar={guardar('cliente_nome')} />
        </Linha>
        <Linha rotulo="Contacto">
          <EdicaoEmLinha rotulo="Contacto do cliente" valor={projeto.cliente_contacto ?? ''} aoGuardar={guardar('cliente_contacto')} placeholder="Sem contacto" />
        </Linha>
        <Linha rotulo="Início previsto">
          <div className="flex items-center gap-1 pl-2">
            <CampoData rotulo="Data prevista de início" valor={projeto.data_inicio} aoMudar={() => undefined} aoSair={guardarData} className="flex-1" />
            <IndicadorGravacao estado={gravacaoData} />
          </div>
        </Linha>
        <Linha rotulo="Notas">
          <EdicaoEmLinha rotulo="Notas" valor={projeto.notas ?? ''} aoGuardar={guardar('notas')} placeholder="Sem notas" />
        </Linha>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3">
        <Button
          variant="outline"
          size="sm"
          loading={estado.isPending}
          onClick={async () => {
            try {
              const p = await estado.mutateAsync({ projeto_id: projeto.id, fechado: !fechado })
              toast.success(fechado ? 'Projeto reaberto' : 'Projeto marcado como fechado', { description: p.nome })
            } catch (e) {
              toastErro(e)
            }
          }}
        >
          {fechado ? <LockSimpleOpenIcon /> : <LockSimpleIcon />}
          {fechado ? 'Reabrir' : 'Marcar como fechado'}
        </Button>
        <Button variant="ghost-danger" size="sm" onClick={() => setConfirmarEliminar(true)}>
          <TrashIcon />
          Eliminar projeto
        </Button>
      </div>
      <Confirmacao
        aberto={confirmarEliminar}
        aoMudar={setConfirmarEliminar}
        titulo={`Eliminar ${projeto.codigo}?`}
        descricao={
          <>
            O projeto <strong className="text-foreground">{projeto.nome}</strong>, os ficheiros, o mapa, os orçamentos em rascunho, o cronograma e as compras são eliminados. Não é possível desfazer.
          </>
        }
        rotuloConfirmar="Eliminar projeto"
        perigo
        aoConfirmar={async () => {
          await eliminar.mutateAsync(projeto.id)
          toast.success('Projeto eliminado', { description: projeto.nome })
          navegar('/projetos', { replace: true })
        }}
      />
    </Cartao>
  )
}

/* ───────── Atividade recente ───────── */

export function AtividadeRecente({ projeto }: { projeto: Projeto }) {
  const q = useTarefasRecentes(projeto.id, undefined, 8)
  const nome = useNomeUtilizador()
  return (
    <Cartao>
      <CartaoCabecalho titulo="Atividade recente" descricao="Últimas tarefas do projeto." />
      {q.isPending ? (
        <div className="flex flex-col gap-3 p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : q.isError ? (
        <Erro erro={q.error} aoTentar={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Ainda não houve tarefas neste projeto.</p>
      ) : (
        <ol className="relative flex flex-col px-5 py-3">
          {q.data.map((t, i) => (
            <motion.li
              key={t.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03, ease: EASE_OUT }}
              className="relative flex gap-3 py-2.5"
            >
              {i < q.data.length - 1 && <span aria-hidden className="absolute top-9 bottom-0 left-[9px] w-px bg-border" />}
              <IconeTarefa estado={t.estado} className="relative mt-0.5 shrink-0 bg-card" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p className="text-sm font-medium text-foreground">{TIPO_TAREFA[t.tipo]}</p>
                  <span className="text-xs text-muted-foreground tabular">{formatDataHora(t.terminado_em ?? t.criado_em)}</span>
                </div>
                <p className="truncate text-[13px] text-muted-foreground" title={t.erro ?? t.mensagem ?? ''}>
                  {t.estado === 'pendente' || t.estado === 'em_curso' ? ESTADO_TAREFA[t.estado].texto : (t.erro ?? t.mensagem)}
                  {nome(t.criado_por) && <span className="text-muted-foreground/70"> · {nome(t.criado_por)}</span>}
                </p>
              </div>
            </motion.li>
          ))}
        </ol>
      )}
    </Cartao>
  )
}
