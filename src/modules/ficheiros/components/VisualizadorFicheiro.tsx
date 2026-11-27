import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeftIcon, DownloadSimpleIcon, FileXIcon } from '@phosphor-icons/react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { TIPO_FICHEIRO, useNomeUtilizador } from '@/modules/referencias'
import type { Ficheiro, FicheiroFolha } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { toastErro } from '@/shared/lib/erros'
import { formatDataHora, formatTamanho } from '@/shared/lib/format'
import { descarregarBlob, lerFolhaCalculo, type Celula } from '@/shared/lib/pilar-utils'
import { Erro } from '@/shared/ui/Estados'
import { EASE_OUT } from '@/shared/ui/motion'
import { PainelLateral } from '@/shared/ui/PainelLateral'
import { Tag, type Tom } from '@/shared/ui/Tag'
import { descarregarFicheiro, extensao, useFolhas } from '../api'
import { MiniaturaPdf } from './MiniaturaPdf'

const ESTADO_FOLHA: Record<FicheiroFolha['estado'], { texto: string; tom: Tom }> = {
  pendente: { texto: 'Por processar', tom: 'neutral' },
  processada: { texto: 'Processada', tom: 'ok' },
  erro: { texto: 'Erro', tom: 'danger' },
}

export function EtiquetaFolha({ folha }: { folha: FicheiroFolha }) {
  const e = ESTADO_FOLHA[folha.estado]
  return (
    <Tag tom={e.tom} title={folha.erro ?? undefined}>
      {e.texto}
    </Tag>
  )
}

function useUrlFicheiro(caminho: string | null) {
  return useQuery({
    queryKey: ['ficheiros', 'url', caminho],
    queryFn: async () => URL.createObjectURL(await descarregarFicheiro(caminho!)),
    enabled: !!caminho,
    staleTime: Infinity,
  })
}

function useTabelaFicheiro(caminho: string | null, nome: string) {
  return useQuery({
    queryKey: ['ficheiros', 'tabela', caminho],
    queryFn: async () => {
      const blob = await descarregarFicheiro(caminho!)
      const f = Object.assign(blob, { name: nome })
      return (await lerFolhaCalculo(f)).linhas.slice(0, 60)
    },
    enabled: !!caminho,
    staleTime: Infinity,
  })
}

/** Folhas de uma planta: miniaturas, tipo de folha (preenchido pelo agente) e estado. */
function GrelhaFolhas({ ficheiro, aoAbrir }: { ficheiro: Ficheiro; aoAbrir: (f: FicheiroFolha) => void }) {
  const q = useFolhas(ficheiro.id)
  if (q.isPending)
    return (
      <div className="grid grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[1.41] rounded-lg" />
        ))}
      </div>
    )
  if (q.isError) return <Erro erro={q.error} aoTentar={() => void q.refetch()} />
  if (!q.data.length) return <p className="text-sm text-muted-foreground">Este ficheiro não tem folhas registadas.</p>
  return (
    <ul className="grid grid-cols-3 gap-4 max-lg:grid-cols-2">
      {q.data.map((f, i) => (
        <motion.li key={f.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03, ease: EASE_OUT }}>
          <button
            type="button"
            onClick={() => aoAbrir(f)}
            className={cn(
              'group flex w-full flex-col gap-2 rounded-xl border bg-card p-2 text-left transition-[border-color,box-shadow,transform] duration-200 outline-none hover:-translate-y-0.5 hover:border-sage-500/50 hover:shadow-card focus-visible:ring-2 focus-visible:ring-sage-500/40',
              f.estado === 'erro' && 'border-danger-border',
            )}
          >
            <div className="overflow-hidden rounded-md border bg-white">
              <MiniaturaPdf caminho={f.caminho} largura={238} rotulo={`Folha ${f.numero}`} className="max-w-full" />
            </div>
            <div className="flex items-start justify-between gap-2 px-1 pb-1">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-foreground">Folha {f.numero}</p>
                <p className="truncate text-xs text-muted-foreground">{f.tipo_folha ?? 'Tipo por identificar'}</p>
              </div>
              <EtiquetaFolha folha={f} />
            </div>
            {f.erro && <p className="px-1 pb-1 text-xs text-danger">{f.erro}</p>}
          </button>
        </motion.li>
      ))}
    </ul>
  )
}

function TabelaPrevia({ linhas }: { linhas: Celula[][] }) {
  const colunas = Math.max(0, ...linhas.map((l) => l.length))
  return (
    <div className="scrollbar-thin overflow-auto rounded-lg border">
      <table className="w-full text-[13px]">
        <tbody>
          {linhas.map((l, i) => (
            <tr key={i} className={cn('border-b last:border-0', i === 0 && 'bg-muted/50 font-medium')}>
              {Array.from({ length: colunas }).map((_, j) => (
                <td key={j} className="px-3 py-1.5 whitespace-nowrap">
                  {l[j] === null || l[j] === undefined ? '' : String(l[j])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ConteudoFicheiro({ ficheiro, folhaInicial }: { ficheiro: Ficheiro; folhaInicial?: FicheiroFolha | null }) {
  const ext = extensao(ficheiro.nome)
  const ePlanta = ficheiro.tipo === 'planta' && (ficheiro.n_folhas ?? 0) > 0
  const eImagem = ['png', 'jpg', 'jpeg'].includes(ext)
  const eTabela = ['xlsx', 'csv', 'txt'].includes(ext)
  const [folha, setFolha] = useState<FicheiroFolha | null>(folhaInicial ?? null)
  useEffect(() => setFolha(folhaInicial ?? null), [ficheiro.id, folhaInicial])

  const url = useUrlFicheiro(!ePlanta && (eImagem || ext === 'pdf') ? ficheiro.caminho : null)
  const tabela = useTabelaFicheiro(eTabela ? (ficheiro.caminho_csv ?? ficheiro.caminho) : null, ficheiro.caminho_csv ? 'listagem.csv' : ficheiro.nome)

  if (ePlanta) {
    return (
      <AnimatePresence mode="wait" initial={false}>
        {folha ? (
          <motion.div key={folha.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.25, ease: EASE_OUT }}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <Button variant="ghost" size="sm" onClick={() => setFolha(null)}>
                <ArrowLeftIcon /> Todas as folhas
              </Button>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{folha.tipo_folha ?? 'Tipo por identificar'}</span>
                <EtiquetaFolha folha={folha} />
              </div>
            </div>
            <div className="overflow-hidden rounded-lg border bg-white">
              <MiniaturaPdf caminho={folha.caminho} largura={800} imediato rotulo={`Folha ${folha.numero}`} className="max-w-full" />
            </div>
            {folha.erro && <p className="mt-3 rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">{folha.erro}</p>}
          </motion.div>
        ) : (
          <motion.div key="grelha" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25, ease: EASE_OUT }}>
            <GrelhaFolhas ficheiro={ficheiro} aoAbrir={setFolha} />
          </motion.div>
        )}
      </AnimatePresence>
    )
  }
  if (eImagem) {
    if (url.isPending) return <Skeleton className="h-[420px] w-full rounded-lg" />
    if (url.isError) return <Erro erro={url.error} aoTentar={() => void url.refetch()} />
    return <img src={url.data} alt={ficheiro.nome} className="w-full rounded-lg border bg-white object-contain" />
  }
  if (ext === 'pdf') {
    if (url.isPending) return <Skeleton className="h-[70vh] w-full rounded-lg" />
    if (url.isError) return <Erro erro={url.error} aoTentar={() => void url.refetch()} />
    return <iframe title={ficheiro.nome} src={url.data} className="h-[72vh] w-full rounded-lg border bg-white" loading="lazy" />
  }
  if (eTabela) {
    if (tabela.isPending) return <Skeleton className="h-[320px] w-full rounded-lg" />
    if (tabela.isError) return <Erro erro={tabela.error} aoTentar={() => void tabela.refetch()} />
    return (
      <div className="flex flex-col gap-2">
        {ficheiro.caminho_csv && ficheiro.caminho_csv !== ficheiro.caminho && <p className="text-xs text-muted-foreground">Pré-visualização da versão em CSV gerada no envio.</p>}
        <TabelaPrevia linhas={tabela.data} />
        {tabela.data.length >= 60 && <p className="text-xs text-muted-foreground">A mostrar as primeiras 60 linhas.</p>}
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-2 py-16 text-center text-sm text-muted-foreground">
      <FileXIcon className="size-7" />
      Pré-visualização indisponível para este formato. Use Descarregar.
    </div>
  )
}

/** Ver um ficheiro num painel lateral grande (plantas: folhas com miniatura). */
export function VisualizadorFicheiro({
  ficheiro,
  aoFechar,
  folhaInicial,
}: {
  ficheiro: Ficheiro | null
  aoFechar: () => void
  folhaInicial?: FicheiroFolha | null
}) {
  const nome = useNomeUtilizador()
  const [aDescarregar, setADescarregar] = useState(false)

  async function descarregar() {
    if (!ficheiro) return
    setADescarregar(true)
    try {
      descarregarBlob(await descarregarFicheiro(ficheiro.caminho), ficheiro.nome)
    } catch (e) {
      toastErro(e)
    } finally {
      setADescarregar(false)
    }
  }

  return (
    <PainelLateral
      aberto={!!ficheiro}
      aoMudar={(v) => !v && aoFechar()}
      largura="xl"
      titulo={ficheiro?.nome ?? ''}
      descricao={
        ficheiro && (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Tag tom="sage">{TIPO_FICHEIRO[ficheiro.tipo]}</Tag>
            {ficheiro.n_folhas ? <span>{ficheiro.n_folhas === 1 ? '1 folha' : `${ficheiro.n_folhas} folhas`}</span> : null}
            <span>{formatTamanho(ficheiro.tamanho)}</span>
            <span>
              Enviado {nome(ficheiro.criado_por) && `por ${nome(ficheiro.criado_por)}`} em {formatDataHora(ficheiro.criado_em)}
            </span>
          </span>
        )
      }
      rodape={
        <>
          <Button variant="outline" onClick={aoFechar}>
            Fechar
          </Button>
          <Button onClick={descarregar} loading={aDescarregar}>
            <DownloadSimpleIcon /> Descarregar
          </Button>
        </>
      }
    >
      {ficheiro && <ConteudoFicheiro ficheiro={ficheiro} folhaInicial={folhaInicial} />}
    </PainelLateral>
  )
}
