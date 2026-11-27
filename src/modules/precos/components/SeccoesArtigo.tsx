import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  PlugsConnectedIcon,
  PlusIcon,
  StackIcon,
  WarehouseIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FONTE_PRECO, TIPO_ARTIGO, unidade, useCapitulos, useDefinicoes, useFornecedores } from '@/modules/referencias'
import type { ArtigoPrecoAtual, TipoArtigo } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { toastErro } from '@/shared/lib/erros'
import { formatData, formatNumero, formatQtd } from '@/shared/lib/format'
import { Confirmacao } from '@/shared/ui/Confirmacao'
import { EdicaoEmLinha, IndicadorGravacao } from '@/shared/ui/EdicaoEmLinha'
import { Erro } from '@/shared/ui/Estados'
import { Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Kz } from '@/shared/ui/Numero'
import { Seletor } from '@/shared/ui/Seletor'
import { Tag } from '@/shared/ui/Tag'
import { useArtigosOdoo, useAtualizarArtigo, useConfirmarPreco, useHistoricoPrecos, useLigarOdoo, useOndeUsado, useStockDoArtigo } from '../api'
import { AdicionarPrecoDialogo } from './AdicionarPrecoDialogo'
import { EtiquetaEstadoPreco } from './EstadoPreco'
import { GraficoPrecos } from './GraficoPrecos'

type EstadoGravacao = 'parado' | 'a_guardar' | 'guardado' | 'erro'

/* ───────── Preço atual + histórico ───────── */

export function PrecosDoArtigo({ artigo }: { artigo: ArtigoPrecoAtual }) {
  const q = useHistoricoPrecos(artigo.id)
  const { data: fornecedores } = useFornecedores()
  const confirmar = useConfirmarPreco()
  const [adicionar, setAdicionar] = useState(false)
  const [aConfirmar, setAConfirmar] = useState<string | null>(null)
  const nomeForn = (id: string | null) => (id ? (fornecedores?.find((f) => f.id === id)?.nome ?? '') : '')
  const iAtual = artigo.sem_preco
    ? -1
    : (q.data ?? []).findIndex((p) => p.valor === artigo.valor && p.data_preco === artigo.data_preco && p.fonte === artigo.fonte)

  async function confirmarPreco(id: string) {
    setAConfirmar(id)
    try {
      await confirmar.mutateAsync(id)
      toast.success('Preço confirmado', { description: 'Os orçamentos em rascunho que usam este artigo ficam desatualizados até recalcular.' })
    } catch (e) {
      toastErro(e)
    } finally {
      setAConfirmar(null)
    }
  }

  return (
    <Cartao>
      <CartaoCabecalho
        titulo="Preço atual e histórico"
        descricao="Do mais recente para o mais antigo. Os preços não se editam nem se apagam."
        acoes={
          <Button size="sm" onClick={() => setAdicionar(true)} disabled={!artigo.ativo}>
            <PlusIcon weight="bold" />
            Adicionar preço manual
          </Button>
        }
      />
      <div className="grid grid-cols-[minmax(0,240px)_minmax(0,1fr)] gap-6 border-b px-5 py-5 max-lg:grid-cols-1">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Preço atual por {unidade(artigo.unidade)}</span>
          <span className="font-display text-[28px] leading-tight font-semibold tracking-tight">
            {artigo.sem_preco ? <span className="text-danger">Sem preço</span> : <Kz valor={artigo.valor} />}
          </span>
          {!artigo.sem_preco && (
            <p className="text-[13px] text-muted-foreground">
              {artigo.fonte && FONTE_PRECO[artigo.fonte]}, {formatData(artigo.data_preco)}
              {artigo.fornecedor_nome && <span className="block truncate">{artigo.fornecedor_nome}</span>}
            </p>
          )}
          <div className="mt-2">
            <EtiquetaEstadoPreco artigo={artigo} />
          </div>
          {artigo.unidade_compra && artigo.fator_compra && artigo.valor !== null && (
            <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              Compra em <span className="font-medium text-foreground">{artigo.unidade_compra}</span> ({formatNumero(artigo.fator_compra, 3, 0)} {unidade(artigo.unidade)})
            </p>
          )}
        </div>
        {q.isPending ? <Skeleton className="h-[220px]" /> : q.data ? <GraficoPrecos precos={q.data} /> : null}
      </div>
      {q.isPending ? (
        <div className="flex flex-col gap-2 p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
      ) : q.isError ? (
        <Erro erro={q.error} aoTentar={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-muted-foreground">
          Este artigo ainda não tem preços.
          <Button size="sm" variant="outline" onClick={() => setAdicionar(true)} disabled={!artigo.ativo}>
            Adicionar o primeiro preço
          </Button>
        </div>
      ) : (
        <Table className="text-[13px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px] pl-5">Data</TableHead>
              <TableHead className="w-[140px] text-right">Valor</TableHead>
              <TableHead className="w-[140px]">Fonte</TableHead>
              <TableHead>Fornecedor</TableHead>
              <TableHead className="max-xl:hidden">Referência</TableHead>
              <TableHead className="w-[190px] pr-5 text-right">Confirmado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {q.data.map((p, i) => {
              const atual = i === iAtual
              return (
                <motion.tr
                  key={p.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 12) * 0.03, ease: EASE_OUT }}
                  className={cn('border-b border-border/70', atual && 'bg-sage-50/70')}
                >
                  <TableCell className="pl-5 whitespace-nowrap tabular">{formatData(p.data_preco)}</TableCell>
                  <TableCell className="text-right font-medium whitespace-nowrap">
                    <Kz valor={p.valor} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      {FONTE_PRECO[p.fonte]}
                      {atual && <Tag tom="sage">Atual</Tag>}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground" title={nomeForn(p.fornecedor_id)}>
                    {nomeForn(p.fornecedor_id)}
                  </TableCell>
                  <TableCell className="max-w-[180px] truncate text-muted-foreground max-xl:hidden" title={p.referencia ?? ''}>
                    {p.referencia}
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    {p.confirmado ? (
                      <span className="inline-flex items-center gap-1 text-ok">
                        <CheckCircleIcon weight="fill" className="size-4" /> Sim
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <Tag tom="warn">Por confirmar</Tag>
                        <Button size="xs" variant="outline" loading={aConfirmar === p.id} disabled={!!aConfirmar} onClick={() => confirmarPreco(p.id)}>
                          <CheckIcon weight="bold" />
                          Confirmar
                        </Button>
                      </span>
                    )}
                  </TableCell>
                </motion.tr>
              )
            })}
          </TableBody>
        </Table>
      )}
      <AdicionarPrecoDialogo aberto={adicionar} aoMudar={setAdicionar} artigoId={artigo.id} unidadeArtigo={artigo.unidade} />
    </Cartao>
  )
}

/* ───────── Dados editáveis ───────── */

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-2">
      <span className="text-[13px] text-muted-foreground">{rotulo}</span>
      {children}
    </div>
  )
}

export function DadosArtigo({ artigo }: { artigo: ArtigoPrecoAtual }) {
  const atualizar = useAtualizarArtigo(artigo.id)
  const { data: caps } = useCapitulos()
  const [gTipo, setGTipo] = useState<EstadoGravacao>('parado')
  const [gCap, setGCap] = useState<EstadoGravacao>('parado')
  const bloqueado = !artigo.ativo

  async function guardarSelecao(alt: Parameters<typeof atualizar.mutateAsync>[0], set: (e: EstadoGravacao) => void) {
    set('a_guardar')
    try {
      await atualizar.mutateAsync(alt)
      set('guardado')
      setTimeout(() => set('parado'), 1500)
    } catch (e) {
      set('erro')
      toastErro(e)
    }
  }

  const grupos = [
    { grupo: 'material', rotulo: 'Materiais' },
    { grupo: 'mao_de_obra', rotulo: 'Mão de obra' },
    { grupo: 'servico', rotulo: 'Serviços' },
  ] as const

  return (
    <Cartao>
      <CartaoCabecalho titulo="Dados do artigo" descricao={bloqueado ? 'Artigo inativo: só de leitura.' : 'Clique num valor para editar. Grava ao sair do campo.'} />
      <div className="flex flex-col gap-1.5 px-3 py-3">
        <Linha rotulo="Descrição">
          <EdicaoEmLinha
            rotulo="Descrição"
            valor={artigo.descricao}
            desativado={bloqueado}
            aoGuardar={async (v) => {
              if (!v) throw new Error('A descrição é obrigatória.')
              await atualizar.mutateAsync({ descricao: v })
            }}
          />
        </Linha>
        <Linha rotulo="Unidade">
          <EdicaoEmLinha
            rotulo="Unidade"
            valor={artigo.unidade}
            desativado={bloqueado}
            aoGuardar={async (v) => {
              if (!v) throw new Error('A unidade é obrigatória.')
              await atualizar.mutateAsync({ unidade: v })
            }}
          />
        </Linha>
        <Linha rotulo="Tipo">
          <div className="flex items-center gap-1 pl-2">
            <Select value={artigo.tipo} disabled={bloqueado} onValueChange={(v) => guardarSelecao({ tipo: v as TipoArtigo }, setGTipo)}>
              <SelectTrigger className="h-8 w-full" aria-label="Tipo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(TIPO_ARTIGO) as TipoArtigo[]).map((t) => (
                  <SelectItem key={t} value={t}>
                    {TIPO_ARTIGO[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <IndicadorGravacao estado={gTipo} />
          </div>
        </Linha>
        <Linha rotulo="Capítulo">
          <div className="flex items-center gap-1 pl-2">
            <Select
              value={artigo.capitulo_id ?? 'nenhum'}
              disabled={bloqueado}
              onValueChange={(v) => guardarSelecao({ capitulo_id: v === 'nenhum' ? null : v }, setGCap)}
            >
              <SelectTrigger className="h-8 w-full" aria-label="Capítulo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-80">
                <SelectItem value="nenhum">Sem capítulo</SelectItem>
                {grupos.map((g) => (
                  <SelectGroup key={g.grupo}>
                    <SelectLabel>{g.rotulo}</SelectLabel>
                    {(caps ?? [])
                      .filter((c) => c.grupo === g.grupo)
                      .map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome}
                        </SelectItem>
                      ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
            <IndicadorGravacao estado={gCap} />
          </div>
        </Linha>
        <Linha rotulo="Unidade de compra">
          <EdicaoEmLinha
            rotulo="Unidade de compra"
            valor={artigo.unidade_compra ?? ''}
            placeholder="Igual à unidade"
            desativado={bloqueado}
            aoGuardar={async (v) => {
              await atualizar.mutateAsync({ unidade_compra: (v as string) || null })
            }}
          />
        </Linha>
        <Linha rotulo="Fator de compra">
          <EdicaoEmLinha
            rotulo="Fator de compra"
            tipo="numero"
            valor={artigo.fator_compra}
            placeholder="1"
            desativado={bloqueado}
            classeTexto="text-left"
            aoGuardar={async (v) => {
              if (v !== null && !(v > 0)) throw new Error('O fator tem de ser maior que zero.')
              await atualizar.mutateAsync({ fator_compra: v })
            }}
          />
        </Linha>
        {artigo.unidade_compra && artigo.fator_compra ? (
          <p className="px-2 pt-1 text-xs text-muted-foreground">
            1 {artigo.unidade_compra} = {formatNumero(artigo.fator_compra, 3, 0)} {unidade(artigo.unidade)}
          </p>
        ) : null}
      </div>
    </Cartao>
  )
}

/* ───────── Ligações BC3 e Odoo ───────── */

export function LigacoesArtigo({ artigo }: { artigo: ArtigoPrecoAtual }) {
  const [termo, setTermo] = useState('')
  const [escolhido, setEscolhido] = useState<{ id: string; nome: string } | null>(null)
  const podeLigar = artigo.ativo && artigo.origem !== 'odoo' && !artigo.odoo_product_id
  const odoo = useArtigosOdoo(termo, podeLigar)
  const ligar = useLigarOdoo()

  return (
    <Cartao>
      <CartaoCabecalho titulo="Ligações" descricao="Código no banco de preços (BC3) e artigo no Odoo." />
      <dl className="flex flex-col gap-3 px-5 py-4 text-sm">
        <div className="flex items-start justify-between gap-3">
          <dt className="text-muted-foreground">Código no BC3</dt>
          <dd className="text-right font-medium tabular">{artigo.codigo_bc3 ?? <span className="font-normal text-muted-foreground">Sem código BC3</span>}</dd>
        </div>
        <div className="flex items-start justify-between gap-3">
          <dt className="shrink-0 text-muted-foreground">Artigo no Odoo</dt>
          <dd className="min-w-0 text-right">
            {artigo.odoo_product_id ? (
              <>
                <span className="block truncate font-medium" title={artigo.odoo_nome ?? ''}>
                  {artigo.odoo_nome}
                </span>
                <span className="text-xs text-muted-foreground tabular">ID {artigo.odoo_product_id}</span>
              </>
            ) : (
              <span className="text-muted-foreground">Sem ligação</span>
            )}
          </dd>
        </div>
      </dl>
      {podeLigar && (
        <div className="border-t px-5 py-4">
          <Seletor
            rotulo="Ligar a artigo do Odoo"
            itens={(odoo.data ?? []).map((a) => ({
              valor: a.id,
              rotulo: a.odoo_nome ?? a.descricao,
              detalhe: `${a.codigo}, ${unidade(a.unidade)}${a.valor !== null ? `, último preço ${formatNumero(a.valor, 2)} Kz` : ''}`,
              pesquisa: a.codigo,
            }))}
            valor={null}
            aoPesquisar={setTermo}
            aCarregar={odoo.isFetching && !odoo.data}
            placeholderPesquisa="Pesquisar artigos do Odoo"
            vazio="Nenhum artigo do Odoo por ligar com esse nome."
            aoMudar={(v, item) => setEscolhido({ id: v, nome: item.rotulo })}
            largura={460}
            gatilho={
              <Button variant="outline" size="sm" className="w-full">
                <PlugsConnectedIcon />
                Ligar a artigo do Odoo
              </Button>
            }
          />
          <p className="mt-2 text-xs text-muted-foreground">Depois de ligado, não se desfaz.</p>
        </div>
      )}
      <Confirmacao
        aberto={!!escolhido}
        aoMudar={(v) => !v && setEscolhido(null)}
        titulo="Ligar ao artigo do Odoo?"
        descricao={
          <>
            <strong className="text-foreground">{artigo.descricao}</strong> e <strong className="text-foreground">{escolhido?.nome}</strong> passam a ser um só artigo, com os preços e o stock dos dois. Não é possível desfazer.
          </>
        }
        rotuloConfirmar="Ligar artigos"
        aoConfirmar={async () => {
          await ligar.mutateAsync({ artigo_id: artigo.id, artigo_odoo_id: escolhido!.id })
          toast.success('Artigos ligados', { description: `${artigo.descricao} está agora ligado ao Odoo.` })
        }}
      />
    </Cartao>
  )
}

/* ───────── Stock ───────── */

export function StockArtigo({ artigo }: { artigo: ArtigoPrecoAtual }) {
  const q = useStockDoArtigo(artigo.id)
  const { data: def } = useDefinicoes()
  const considerados = new Set(def?.armazens_stock ?? [])
  const total = (q.data ?? []).filter((s) => considerados.has(s.armazem)).reduce((t, s) => t + s.quantidade, 0)
  return (
    <Cartao>
      <CartaoCabecalho titulo="Stock por armazém" descricao="Vem do Odoo." />
      {q.isPending ? (
        <div className="flex flex-col gap-2 p-5">
          <Skeleton className="h-8" />
          <Skeleton className="h-8" />
        </div>
      ) : q.isError ? (
        <Erro erro={q.error} aoTentar={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <p className="flex items-center gap-2 px-5 py-5 text-sm text-muted-foreground">
          <WarehouseIcon className="size-4" /> Sem stock em nenhum armazém.
        </p>
      ) : (
        <ul className="flex flex-col px-5 py-3">
          {q.data.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-1.5 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate">{s.armazem}</span>
                {!considerados.has(s.armazem) && (
                  <Tag tom="outline" title="Este armazém não conta para o stock das compras (ver Definições).">
                    Não conta
                  </Tag>
                )}
              </span>
              <span className="font-medium tabular">
                {formatQtd(s.quantidade)} {unidade(artigo.unidade)}
              </span>
            </li>
          ))}
          <li className="mt-1 flex items-center justify-between gap-3 border-t pt-2.5 text-sm">
            <span className="text-muted-foreground">Disponível para compras</span>
            <span className="font-semibold tabular">
              {formatQtd(total)} {unidade(artigo.unidade)}
            </span>
          </li>
        </ul>
      )}
    </Cartao>
  )
}

/* ───────── Onde é usado ───────── */

export function OndeUsado({ artigo }: { artigo: ArtigoPrecoAtual }) {
  const q = useOndeUsado(artigo.id)
  return (
    <Cartao>
      <CartaoCabecalho titulo="Onde é usado" descricao="Composições que contêm este artigo." />
      {q.isPending ? (
        <div className="flex flex-col gap-2 p-5">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : q.isError ? (
        <Erro erro={q.error} aoTentar={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <p className="flex items-center gap-2 px-5 py-5 text-sm text-muted-foreground">
          <StackIcon className="size-4" /> Não faz parte de nenhuma composição.
        </p>
      ) : (
        <ul className="flex flex-col p-2">
          {q.data.map(({ composicao: c, rendimento }, i) => (
            <motion.li key={c.id} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03, ease: EASE_OUT }}>
              <Link to={`/composicoes/${c.id}`} className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-sage-50">
                <span className="w-[72px] shrink-0 text-xs text-muted-foreground tabular">{c.codigo}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-foreground">{c.descricao}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatNumero(rendimento, 4, 0)} {unidade(artigo.unidade)} por {unidade(c.unidade)}
                  </span>
                </span>
                {c.estado === 'por_confirmar' && <Tag tom="warn">Por confirmar</Tag>}
                <ArrowRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            </motion.li>
          ))}
        </ul>
      )}
    </Cartao>
  )
}

