import { motion } from 'motion/react'
import { ArrowSquareOutIcon, EnvelopeIcon, PackageIcon, PhoneIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { FONTE_PRECO, unidade } from '@/modules/referencias'
import type { Uuid } from '@/shared/api'
import { formatData, formatNumero } from '@/shared/lib/format'
import { EdicaoEmLinha } from '@/shared/ui/EdicaoEmLinha'
import { Erro, Vazio } from '@/shared/ui/Estados'
import { EASE_OUT } from '@/shared/ui/motion'
import { Kz } from '@/shared/ui/Numero'
import { PainelLateral } from '@/shared/ui/PainelLateral'
import { Tag } from '@/shared/ui/Tag'
import { useArtigosDoFornecedor, useDefinirPrazo, useFornecedor } from '../api'
import { textoPrazo, validarPrazo } from '../utils'

/** Painel lateral com os artigos do fornecedor e o último preço de cada um (PRD T13). */
export function PainelFornecedor({ id, aoFechar }: { id: Uuid | null; aoFechar: () => void }) {
  const fornecedor = useFornecedor(id)
  const artigos = useArtigosDoFornecedor(id)
  const prazo = useDefinirPrazo()
  const f = fornecedor.data

  return (
    <PainelLateral
      aberto={!!id}
      aoMudar={(v) => !v && aoFechar()}
      largura="lg"
      titulo={f?.nome ?? (fornecedor.isPending ? 'A carregar' : 'Fornecedor')}
      descricao={
        f && (
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {f.email && (
              <a href={`mailto:${f.email}`} className="inline-flex items-center gap-1.5 hover:text-foreground">
                <EnvelopeIcon className="size-3.5" />
                {f.email}
              </a>
            )}
            {f.telefone && (
              <a href={`tel:${f.telefone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-foreground">
                <PhoneIcon className="size-3.5" />
                {f.telefone}
              </a>
            )}
          </span>
        )
      }
    >
      {fornecedor.isError ? (
        <Erro erro={fornecedor.error} aoTentar={() => void fornecedor.refetch()} />
      ) : (
        <div className="flex flex-col gap-6">
          <dl className="grid grid-cols-3 divide-x rounded-xl border bg-muted/30">
            <div className="px-4 py-3">
              <dt className="text-xs text-muted-foreground">Prazo de entrega</dt>
              <dd className="mt-0.5 -ml-2">
                {f ? (
                  <EdicaoEmLinha
                    rotulo="Prazo de entrega em dias"
                    tipo="numero"
                    casas={0}
                    valor={f.prazo_entrega_dias}
                    formatar={(v) => textoPrazo(v)}
                    placeholder="Definir"
                    realcarVazio
                    classeTexto="text-left font-display text-base font-semibold"
                    aoGuardar={async (v) => {
                      await prazo.mutateAsync({ id: f.id, prazo: validarPrazo(v) })
                    }}
                  />
                ) : (
                  <Skeleton className="mt-1 h-5 w-16" />
                )}
              </dd>
            </div>
            <div className="px-4 py-3">
              <dt className="text-xs text-muted-foreground">Artigos com preço</dt>
              <dd className="mt-1.5 font-display text-base font-semibold tabular">{f ? formatNumero(f.n_artigos_com_preco, 0) : <Skeleton className="h-5 w-10" />}</dd>
            </div>
            <div className="px-4 py-3">
              <dt className="text-xs text-muted-foreground">Última compra</dt>
              <dd className="mt-1.5 font-display text-base font-semibold tabular">
                {f ? f.ultima_compra ? formatData(f.ultima_compra) : <span className="text-sm font-normal text-muted-foreground">Sem compras</span> : <Skeleton className="h-5 w-20" />}
              </dd>
            </div>
          </dl>

          <section>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h3 className="font-display text-[15px] font-semibold">Artigos e último preço</h3>
              {artigos.data && artigos.data.total > artigos.data.linhas.length && (
                <span className="text-xs text-muted-foreground tabular">
                  A mostrar {formatNumero(artigos.data.linhas.length, 0)} de {formatNumero(artigos.data.total, 0)}
                </span>
              )}
            </div>
            {artigos.isPending ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-12" style={{ opacity: 1 - i * 0.12 }} />
                ))}
              </div>
            ) : artigos.isError ? (
              <Erro erro={artigos.error} aoTentar={() => void artigos.refetch()} />
            ) : artigos.data.linhas.length === 0 ? (
              <Vazio compacto icone={<PackageIcon />} titulo="Sem artigos com preço deste fornecedor" descricao="Os artigos aparecem aqui quando o último preço vem deste fornecedor." />
            ) : (
              <ul className="divide-y rounded-xl border">
                {artigos.data.linhas.map((a, i) => (
                  <motion.li
                    key={a.id}
                    initial={i < 20 ? { opacity: 0, y: 4 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 20) * 0.02, duration: 0.25, ease: EASE_OUT }}
                  >
                    <Link to={`/precos/${a.id}`} className="group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-sage-50/70">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground group-hover:text-primary">{a.descricao}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          <span className="tabular">{a.codigo}</span>
                          {a.fonte && <span> · {FONTE_PRECO[a.fonte]}</span>}
                          {a.data_preco && <span> · {formatData(a.data_preco)}</span>}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-sm font-medium">
                          <Kz valor={a.valor} />
                          <span className="text-xs font-normal text-muted-foreground"> / {unidade(a.unidade)}</span>
                        </span>
                        {!a.preco_confirmado ? <Tag tom="danger">Por confirmar</Tag> : a.preco_antigo ? <Tag tom="neutral">Preço antigo</Tag> : null}
                      </div>
                      <ArrowSquareOutIcon className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </Link>
                  </motion.li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </PainelLateral>
  )
}
