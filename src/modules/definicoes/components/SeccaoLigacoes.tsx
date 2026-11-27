import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowsLeftRightIcon, CheckIcon, LinkSimpleIcon, MagicWandIcon, SwapIcon, WarningIcon, XIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { unidade } from '@/modules/referencias'
import { ProgressoTarefa } from '@/modules/tarefas'
import type { ArtigoPrecoAtual, LigacaoProposta } from '@/shared/api'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro, toastErro } from '@/shared/lib/erros'
import { formatData, formatNumero, parseNumero } from '@/shared/lib/format'
import { BarraProgresso } from '@/shared/ui/BarraProgresso'
import { Confirmacao } from '@/shared/ui/Confirmacao'
import { Erro, Vazio } from '@/shared/ui/Estados'
import { Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Kz } from '@/shared/ui/Numero'
import { Seletor } from '@/shared/ui/Seletor'
import { Tag } from '@/shared/ui/Tag'
import { useArtigosOdoo, useArtigosPorIds, useConfirmarLigacao, useLigacoesPropostas, useLigarManual, useRejeitarLigacao } from '../api'
import { useTarefaGlobal } from '../hooks/useTarefaGlobal'
import { CampoNumero } from './comum'

/** Confiança em percentagem, com barra curta sem trilho. */
function Confianca({ valor }: { valor: number }) {
  const pct = Math.round(valor * 100)
  const cor = pct >= 85 ? 'bg-sage-500' : pct >= 65 ? 'bg-[#c99a1a]' : 'bg-neutral'
  return (
    <span className="inline-flex items-center gap-2" title={`Confiança da IA: ${pct}%`}>
      <span className="w-9 text-right text-sm font-semibold tabular">{pct}%</span>
      <motion.span
        className={cn('h-1.5 rounded-full', cor)}
        initial={{ width: 0 }}
        animate={{ width: Math.max(4, valor * 56) }}
        transition={{ duration: 0.6, ease: EASE_OUT }}
      />
    </span>
  )
}

function Lado({ rotulo, artigo, odoo }: { rotulo: string; artigo: ArtigoPrecoAtual | undefined; odoo?: boolean }) {
  if (!artigo) return <Skeleton className="h-16" />
  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
        <Tag tom={odoo ? 'bronze' : 'sage'}>{rotulo}</Tag>
        <span className="truncate tabular">{artigo.codigo}</span>
        <span>· {unidade(artigo.unidade)}</span>
      </div>
      <p className="truncate text-sm font-medium text-foreground" title={odoo ? (artigo.odoo_nome ?? artigo.descricao) : artigo.descricao}>
        {odoo ? (artigo.odoo_nome ?? artigo.descricao) : artigo.descricao}
      </p>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        {artigo.valor !== null ? (
          <>
            <Kz valor={artigo.valor} className="text-foreground" />
            {artigo.data_preco && <span> · {formatData(artigo.data_preco)}</span>}
          </>
        ) : (
          'Sem preço'
        )}
      </p>
    </div>
  )
}

/** "Escolher outro": pesquisa nos artigos do Odoo ainda ativos. */
function EscolherOutro({ aoEscolher, desativado }: { aoEscolher: (a: ArtigoPrecoAtual) => void; desativado?: boolean }) {
  const [termo, setTermo] = useState('')
  const t = useDebounce(termo, 220)
  const q = useArtigosOdoo(t)
  const itens = (q.data ?? []).map((a) => ({
    valor: a.id,
    rotulo: a.odoo_nome ?? a.descricao,
    detalhe: `${a.codigo} · ${unidade(a.unidade)}`,
  }))
  return (
    <Seletor
      rotulo="Escolher outro artigo do Odoo"
      itens={itens}
      valor={null}
      aoPesquisar={setTermo}
      aCarregar={q.isFetching && !q.data}
      placeholderPesquisa="Pesquisar artigos do Odoo"
      vazio="Nenhum artigo do Odoo encontrado."
      desativado={desativado}
      aoMudar={(id) => {
        const a = q.data?.find((x) => x.id === id)
        if (a) aoEscolher(a)
      }}
      gatilho={
        <Button variant="ghost" size="sm" disabled={desativado}>
          <SwapIcon />
          Escolher outro
        </Button>
      }
    />
  )
}

/** Secção 6 · Ligar artigos BC3 e Odoo (`ligacoes_propostas`). */
export function SeccaoLigacoes() {
  const q = useLigacoesPropostas()
  const ids = useMemo(() => (q.data ?? []).flatMap((l) => [l.artigo_id, l.artigo_odoo_id]), [q.data])
  const artigos = useArtigosPorIds(ids)
  const confirmar = useConfirmarLigacao()
  const rejeitar = useRejeitarLigacao()
  const manual = useLigarManual()
  const propor = useTarefaGlobal('ligar_artigos')
  const [aTratar, setATratar] = useState<string | null>(null)
  const [escolha, setEscolha] = useState<{ ligacao: LigacaoProposta; odoo: ArtigoPrecoAtual } | null>(null)
  const [limiar, setLimiar] = useState('85')
  const [emMassa, setEmMassa] = useState(false)
  const [progressoMassa, setProgressoMassa] = useState<{ feitas: number; total: number } | null>(null)

  const lista = q.data ?? []
  const limiarNum = parseNumero(limiar)
  const acima = limiarNum === null ? [] : lista.filter((l) => Math.round(l.confianca * 100) >= limiarNum)
  const mapa = artigos.data

  async function aoConfirmar(l: LigacaoProposta) {
    setATratar(l.id)
    try {
      await confirmar.mutateAsync(l.id)
      const a = mapa?.get(l.artigo_id)
      toast.success('Artigos fundidos', { description: a ? `${a.codigo} passa a usar os preços e o stock do Odoo.` : undefined })
    } catch (e) {
      toastErro(e)
    } finally {
      setATratar(null)
    }
  }

  async function aoRejeitar(l: LigacaoProposta) {
    setATratar(l.id)
    try {
      await rejeitar.mutateAsync(l.id)
      toast('Ligação rejeitada', { description: 'O par deixa de ser proposto.' })
    } catch (e) {
      toastErro(e)
    } finally {
      setATratar(null)
    }
  }

  async function confirmarEmMassa() {
    const alvo = [...acima]
    const falhas: string[] = []
    setProgressoMassa({ feitas: 0, total: alvo.length })
    for (let i = 0; i < alvo.length; i++) {
      try {
        await confirmar.mutateAsync(alvo[i].id)
      } catch (e) {
        falhas.push(mensagemDeErro(e))
      }
      setProgressoMassa({ feitas: i + 1, total: alvo.length })
    }
    setProgressoMassa(null)
    const ok = alvo.length - falhas.length
    if (ok) toast.success(ok === 1 ? '1 ligação confirmada' : `${ok} ligações confirmadas`, { description: 'Os artigos foram fundidos.' })
    if (falhas.length) throw new Error(`${falhas.length === 1 ? '1 ligação não foi confirmada' : `${falhas.length} ligações não foram confirmadas`}: ${falhas[0]}`)
  }

  async function proporLigacoes() {
    try {
      await propor.iniciar()
    } catch (e) {
      toastErro(e)
    }
  }

  return (
    <Cartao id="ligacoes" className="scroll-mt-6">
      <CartaoCabecalho
        titulo="Ligar artigos BC3 e Odoo"
        descricao="A IA propõe pares entre os artigos do banco de preços e os do Odoo. Confirmar funde os dois num só artigo."
        acoes={
          <Button variant="outline" size="sm" onClick={proporLigacoes} loading={propor.aIniciar} disabled={propor.emCurso}>
            {!propor.aIniciar && <MagicWandIcon />}
            Propor ligações
          </Button>
        }
      />

      <AnimatePresence>
        {propor.tarefa && (propor.emCurso || propor.lancadaAgora) && (
          <motion.div key={propor.tarefa.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="px-5 pt-5">
            <ProgressoTarefa tarefa={propor.tarefa} />
          </motion.div>
        )}
      </AnimatePresence>

      {q.isPending ? (
        <div className="flex flex-col gap-3 p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : q.isError ? (
        <Erro erro={q.error} aoTentar={() => void q.refetch()} />
      ) : lista.length === 0 ? (
        <Vazio
          compacto
          icone={<LinkSimpleIcon />}
          titulo="Não há ligações por rever"
          descricao="Peça à IA para procurar pares entre os artigos do BC3 e do Odoo que ainda não estão ligados."
          acoes={
            <Button size="sm" onClick={proporLigacoes} loading={propor.aIniciar} disabled={propor.emCurso}>
              Propor ligações
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-b bg-muted/30 px-5 py-3">
            <span className="text-[13px] text-muted-foreground tabular">{lista.length === 1 ? '1 par por rever' : `${lista.length} pares por rever`}</span>
            <div className="ml-auto flex items-center gap-2">
              <label htmlFor="limiar" className="text-[13px] text-muted-foreground">
                Confirmar todas a partir de
              </label>
              <CampoNumero id="limiar" valor={limiar} aoMudar={setLimiar} sufixo="%" className="w-24" invalido={limiarNum === null || limiarNum < 0 || limiarNum > 100} />
              <Button size="sm" disabled={!acima.length || !mapa} onClick={() => setEmMassa(true)}>
                <CheckIcon weight="bold" />
                Confirmar {formatNumero(acima.length, 0)}
              </Button>
            </div>
          </div>

          <ul>
            <AnimatePresence initial={false}>
              {lista.map((l, i) => {
                const a = mapa?.get(l.artigo_id)
                const o = mapa?.get(l.artigo_odoo_id)
                const ocupado = aTratar === l.id || !!progressoMassa
                const unidadesDiferentes = !!a && !!o && a.unidade !== o.unidade
                return (
                  <motion.li
                    key={l.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 12) * 0.03, ease: EASE_OUT } }}
                    exit={{ opacity: 0, x: 24, transition: { duration: 0.25 } }}
                    className="border-b last:border-b-0"
                  >
                    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 px-5 pt-4 pb-3">
                      <Lado rotulo="BC3" artigo={a} />
                      <span className="grid size-8 place-items-center rounded-full border bg-card text-muted-foreground">
                        <ArrowsLeftRightIcon className="size-4" />
                      </span>
                      <Lado rotulo="Odoo" artigo={o} odoo />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 px-5 pb-4">
                      <Confianca valor={l.confianca} />
                      {unidadesDiferentes && (
                        <Tag tom="danger" icone={<WarningIcon weight="fill" />}>
                          Unidades diferentes
                        </Tag>
                      )}
                      <div className="ml-auto flex items-center gap-1">
                        <Button variant="ghost-danger" size="sm" onClick={() => void aoRejeitar(l)} disabled={ocupado}>
                          <XIcon />
                          Rejeitar
                        </Button>
                        <EscolherOutro desativado={ocupado || !a} aoEscolher={(odoo) => setEscolha({ ligacao: l, odoo })} />
                        <Button size="sm" variant="outline" onClick={() => void aoConfirmar(l)} loading={aTratar === l.id && confirmar.isPending} disabled={ocupado}>
                          {!(aTratar === l.id && confirmar.isPending) && <CheckIcon weight="bold" className="text-ok" />}
                          Confirmar
                        </Button>
                      </div>
                    </div>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        </>
      )}

      <Confirmacao
        aberto={emMassa}
        aoMudar={setEmMassa}
        titulo={acima.length === 1 ? 'Confirmar 1 ligação?' : `Confirmar ${formatNumero(acima.length, 0)} ligações?`}
        descricao={
          <>
            Os pares com confiança a partir de <strong className="text-foreground">{limiar}%</strong> são fundidos: cada artigo do Odoo junta-se ao do BC3, com os
            preços e o stock. <strong className="text-foreground">Fundir não se desfaz.</strong>
          </>
        }
        rotuloConfirmar="Fundir artigos"
        perigo
        aoConfirmar={confirmarEmMassa}
      >
        {progressoMassa && (
          <div className="rounded-lg border px-3 py-2.5">
            <p className="mb-1.5 text-xs text-muted-foreground tabular">
              A confirmar {progressoMassa.feitas} de {progressoMassa.total}
            </p>
            <BarraProgresso atual={progressoMassa.feitas} total={progressoMassa.total} rotulo="Confirmação em massa" />
          </div>
        )}
      </Confirmacao>

      <Confirmacao
        aberto={!!escolha}
        aoMudar={(v) => !v && setEscolha(null)}
        titulo="Ligar a outro artigo do Odoo?"
        descricao={
          escolha && (
            <>
              <strong className="text-foreground">{mapa?.get(escolha.ligacao.artigo_id)?.descricao}</strong> fica ligado a{' '}
              <strong className="text-foreground">{escolha.odoo.odoo_nome ?? escolha.odoo.descricao}</strong>
              {escolha.odoo.unidade !== mapa?.get(escolha.ligacao.artigo_id)?.unidade && (
                <span className="text-danger"> (unidade diferente: {unidade(escolha.odoo.unidade)})</span>
              )}
              . Os dois artigos são fundidos num só e isto não se desfaz.
            </>
          )
        }
        rotuloConfirmar="Ligar e fundir"
        perigo
        aoConfirmar={async () => {
          if (!escolha) return
          await manual.mutateAsync({ artigo_id: escolha.ligacao.artigo_id, artigo_odoo_id: escolha.odoo.id })
          toast.success('Artigos ligados', { description: 'A proposta anterior foi descartada.' })
          setEscolha(null)
        }}
      />
    </Cartao>
  )
}
