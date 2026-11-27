import { motion } from 'motion/react'
import { ArrowRightIcon, CheckIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { CronogramaAtividade, ComprasLinha, Orcamento, Projeto } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { plural } from '@/shared/lib/format'
import { Cartao } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { useContagem, useOrcamentosDoProjeto } from '../api'

type EstadoPasso = 'por_fazer' | 'em_curso' | 'concluido'

interface Passo {
  chave: string
  rotulo: string
  caminho: string
  estado: EstadoPasso
  detalhe: string
}

/** Calcula o estado de cada passo a partir dos dados do projeto (só leitura, nada é calculado em valores). */
function usePassos(projeto: Projeto) {
  const f = [['projeto_id', 'eq', projeto.id]] as [string, 'eq', string][]
  const ficheiros = useContagem('ficheiros', f)
  const linhas = useContagem('mapa_linhas', f)
  const porConfirmar = useContagem('mapa_linhas', [...f, ['estado', 'neq', 'confirmada']])
  const orcs = useOrcamentosDoProjeto(projeto.id)
  const ativ = useContagem('cronograma_atividades', f)
  const compras = useContagem('compras_linhas', f)

  const carregado = [ficheiros, linhas, porConfirmar, orcs, ativ, compras].every((q) => q.data !== undefined)
  if (!carregado) return null

  const nLinhas = linhas.data!.total
  const nPor = porConfirmar.data!.total
  const lista = orcs.data as Orcamento[]
  const emitido = lista.find((o) => o.estado === 'emitido')
  const rascunho = lista.find((o) => o.estado === 'rascunho')
  const a = ativ.data!.primeira as CronogramaAtividade | null
  const c = compras.data!.primeira as ComprasLinha | null

  const passos: Passo[] = [
    {
      chave: 'ficheiros',
      rotulo: 'Ficheiros',
      caminho: 'ficheiros',
      estado: ficheiros.data!.total > 0 || nLinhas > 0 ? 'concluido' : 'por_fazer',
      detalhe: ficheiros.data!.total > 0 ? plural(ficheiros.data!.total, 'ficheiro', 'ficheiros') : nLinhas > 0 ? 'Sem ficheiros' : 'Por enviar',
    },
    {
      chave: 'quantificacao',
      rotulo: 'Quantificação',
      caminho: 'quantificacao',
      estado: nLinhas > 0 && nPor === 0 ? 'concluido' : nLinhas > 0 ? 'em_curso' : 'por_fazer',
      detalhe: nLinhas === 0 ? 'Mapa vazio' : nPor > 0 ? `${nPor} por confirmar` : `${plural(nLinhas, 'linha', 'linhas')} confirmadas`,
    },
    {
      chave: 'orcamento',
      rotulo: 'Orçamento',
      caminho: 'orcamento',
      estado: emitido ? 'concluido' : rascunho ? 'em_curso' : 'por_fazer',
      detalhe: emitido ? `Versão ${emitido.versao} emitida` : rascunho ? `Rascunho v${rascunho.versao}${rascunho.desatualizado ? ', desatualizado' : ''}` : 'Por orçamentar',
    },
    {
      chave: 'proposta',
      rotulo: 'Proposta',
      caminho: 'proposta',
      estado: emitido ? 'concluido' : rascunho ? 'em_curso' : 'por_fazer',
      detalhe: emitido ? 'Pronta a exportar' : rascunho ? 'Pré-visualização' : 'Depois de emitir',
    },
    {
      chave: 'cronograma',
      rotulo: 'Cronograma',
      caminho: 'cronograma',
      estado: a ? (a.provisorio ? 'em_curso' : 'concluido') : 'por_fazer',
      detalhe: a ? (a.provisorio ? 'Provisório' : plural(ativ.data!.total, 'atividade', 'atividades')) : 'Por gerar',
    },
    {
      chave: 'compras',
      rotulo: 'Compras',
      caminho: 'compras',
      estado: c ? (c.provisorio ? 'em_curso' : 'concluido') : 'por_fazer',
      detalhe: c ? (c.provisorio ? 'Provisória' : plural(compras.data!.total, 'artigo', 'artigos')) : 'Por gerar',
    },
  ]

  // Sugestão do próximo passo.
  let proximo: { texto: string; acao: string; caminho: string } | null = null
  if (nLinhas === 0)
    proximo = projeto.tipo === 'obra'
      ? { texto: 'Envie as plantas para a IA propor o mapa de quantidades.', acao: 'Enviar plantas', caminho: 'ficheiros?enviar=planta' }
      : { texto: 'Envie a listagem do Promob ou uma imagem com medidas.', acao: 'Enviar ficheiros', caminho: 'ficheiros' }
  else if (nPor > 0) proximo = { texto: `Reveja e confirme as ${nPor} linhas do mapa por confirmar.`, acao: 'Rever o mapa', caminho: 'quantificacao?filtro=por_confirmar' }
  else if (!rascunho && !emitido) proximo = { texto: 'O mapa está confirmado. Calcule o orçamento.', acao: 'Orçamentar', caminho: 'orcamento' }
  else if (rascunho?.desatualizado) proximo = { texto: 'O rascunho está desatualizado. Recalcule antes de emitir.', acao: 'Abrir orçamento', caminho: 'orcamento' }
  else if (rascunho && !emitido) proximo = { texto: 'Resolva os alertas do orçamento e emita a proposta.', acao: 'Abrir orçamento', caminho: 'orcamento' }
  else if (emitido && !a) proximo = { texto: 'Gere o cronograma a partir do orçamento emitido.', acao: 'Gerar cronograma', caminho: 'cronograma' }
  else if (emitido && !c) proximo = { texto: 'Gere a lista de compras com as datas limite.', acao: 'Gerar compras', caminho: 'compras' }
  else if (a?.provisorio || c?.provisorio) proximo = { texto: 'Há uma versão emitida mais recente. Gere de novo o cronograma e as compras.', acao: 'Abrir cronograma', caminho: 'cronograma' }

  return { passos, proximo }
}

export function PassosProjeto({ projeto }: { projeto: Projeto }) {
  const r = usePassos(projeto)
  const base = `/projetos/${projeto.id}`
  const concluidos = r?.passos.filter((p) => p.estado === 'concluido').length ?? 0

  return (
    <Cartao className="overflow-hidden">
      <div className="px-6 pt-5 pb-6">
        {!r ? (
          <div className="grid grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <Skeleton className="size-9 rounded-full" />
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        ) : (
          <ol className="relative grid grid-cols-6">
            {r.passos.map((p, i) => (
              <li key={p.chave} className="relative flex flex-col items-center text-center">
                {i > 0 && (
                  <div aria-hidden className="absolute top-[18px] right-1/2 left-[-50%] -z-0 mx-6 h-0.5 overflow-hidden rounded-full bg-border">
                    <motion.div
                      className="h-full origin-left bg-sage-500"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: p.estado !== 'por_fazer' ? 1 : 0 }}
                      transition={{ delay: 0.12 * i, duration: 0.5, ease: EASE_OUT }}
                    />
                  </div>
                )}
                <Link to={p.caminho ? `${base}/${p.caminho}` : base} className="group relative z-10 flex flex-col items-center gap-2 rounded-lg px-2 outline-none">
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.1 * i, type: 'spring', stiffness: 380, damping: 22 }}
                    className={cn(
                      'relative grid size-9 place-items-center rounded-full border-2 bg-card text-sm font-semibold transition-transform duration-200 group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-sage-500/40',
                      p.estado === 'concluido' && 'border-sage-500 bg-sage-500 text-white',
                      p.estado === 'em_curso' && 'border-bronze-500 text-bronze-700',
                      p.estado === 'por_fazer' && 'border-border text-muted-foreground',
                    )}
                  >
                    {p.estado === 'concluido' ? <CheckIcon weight="bold" className="size-4" /> : i + 1}
                    {p.estado === 'em_curso' && <span aria-hidden className="absolute -inset-1 animate-ping rounded-full border border-bronze-500/40 [animation-duration:2.6s]" />}
                  </motion.span>
                  <span className="text-[13.5px] font-medium text-foreground group-hover:text-primary">{p.rotulo}</span>
                  <span className={cn('text-xs', p.estado === 'em_curso' ? 'text-bronze-700' : 'text-muted-foreground')}>{p.detalhe}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
      {r?.proximo && (
        <div className="flex items-center justify-between gap-4 border-t bg-sage-50/60 px-6 py-3">
          <p className="text-sm text-foreground">
            <span className="font-medium text-sage-700">Próximo passo: </span>
            {r.proximo.texto}
          </p>
          <Button asChild size="sm">
            <Link to={`${base}/${r.proximo.caminho}`}>
              {r.proximo.acao}
              <ArrowRightIcon />
            </Link>
          </Button>
        </div>
      )}
      {r && !r.proximo && concluidos === 6 && (
        <div className="border-t bg-sage-50/60 px-6 py-3 text-sm text-sage-700">Todos os passos concluídos.</div>
      )}
    </Cartao>
  )
}
