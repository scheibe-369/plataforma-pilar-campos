import { AnimatePresence, motion } from 'motion/react'
import { ArrowsClockwiseIcon, InfoIcon, PlugsConnectedIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ProgressoTarefa } from '@/modules/tarefas'
import type { Sincronizacao } from '@/shared/api'
import { toastErro } from '@/shared/lib/erros'
import { formatDataHora, formatNumero } from '@/shared/lib/format'
import { Erro, Vazio } from '@/shared/ui/Estados'
import { Aviso, Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { Tag, type Tom } from '@/shared/ui/Tag'
import { useSincronizacoes } from '../api'
import { useTarefaGlobal } from '../hooks/useTarefaGlobal'
import { Contagem } from './comum'

const ESTADO: Record<Sincronizacao['estado'], { texto: string; tom: Tom }> = {
  em_curso: { texto: 'Em curso', tom: 'sage' },
  concluida: { texto: 'Concluída', tom: 'ok' },
  erro: { texto: 'Erro', tom: 'danger' },
}

function duracao(s: Sincronizacao): string {
  if (!s.fim) return ''
  const seg = Math.max(0, Math.round((Date.parse(s.fim) - Date.parse(s.inicio)) / 1000))
  return seg < 60 ? `${seg} s` : `${Math.round(seg / 60)} min`
}

/** Secção 4 · Odoo: estado da sincronização, sincronizar agora e histórico. */
export function SeccaoOdoo() {
  const q = useSincronizacoes()
  const sinc = useTarefaGlobal('sincronizar_odoo')
  const ultima = q.data?.[0]

  async function sincronizar() {
    try {
      await sinc.iniciar()
    } catch (e) {
      toastErro(e)
    }
  }

  return (
    <Cartao id="odoo" className="scroll-mt-6">
      <CartaoCabecalho
        titulo="Odoo"
        descricao="Artigos, preços de compra, fornecedores e stock chegam do Odoo uma vez por dia. A plataforma não escreve no Odoo."
        acoes={
          <Button size="sm" onClick={sincronizar} loading={sinc.aIniciar} disabled={sinc.emCurso}>
            {!sinc.aIniciar && <ArrowsClockwiseIcon className={sinc.emCurso ? 'animate-spin' : undefined} />}
            {sinc.emCurso ? 'A sincronizar' : 'Sincronizar agora'}
          </Button>
        }
      />
      <div className="flex flex-col gap-5 p-5">
        <AnimatePresence>
          {sinc.tarefa && (sinc.emCurso || sinc.lancadaAgora) && (
            <motion.div key={sinc.tarefa.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <ProgressoTarefa tarefa={sinc.tarefa} />
            </motion.div>
          )}
        </AnimatePresence>

        {q.isPending ? (
          <Skeleton className="h-24" />
        ) : q.isError ? (
          <Erro erro={q.error} aoTentar={() => void q.refetch()} />
        ) : !ultima ? (
          <Vazio
            compacto
            icone={<PlugsConnectedIcon />}
            titulo="Ainda não houve sincronizações"
            descricao="Sincronize para trazer os artigos, preços, fornecedores e stock do Odoo."
          />
        ) : (
          <>
            <div className="rounded-xl border">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-medium text-foreground">Última sincronização</span>
                  <Tag tom={ESTADO[ultima.estado].tom}>{ESTADO[ultima.estado].texto}</Tag>
                </div>
                <span className="text-[13px] text-muted-foreground tabular">
                  {formatDataHora(ultima.inicio)}
                  {duracao(ultima) && <span className="text-muted-foreground/70"> · demorou {duracao(ultima)}</span>}
                </span>
              </div>
              <div className="grid grid-cols-4 divide-x">
                <Contagem rotulo="Artigos" valor={formatNumero(ultima.n_artigos, 0)} />
                <Contagem rotulo="Preços" valor={formatNumero(ultima.n_precos, 0)} />
                <Contagem rotulo="Fornecedores" valor={formatNumero(ultima.n_fornecedores, 0)} />
                <Contagem rotulo="Linhas de stock" valor={formatNumero(ultima.n_stock, 0)} />
              </div>
            </div>
            {ultima.estado === 'erro' && ultima.erro && (
              <Aviso tom="danger" icone={<WarningCircleIcon weight="fill" />} titulo="A última sincronização falhou">
                {ultima.erro} Os dados anteriores continuam em uso. Tente sincronizar de novo.
              </Aviso>
            )}
          </>
        )}

        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <InfoIcon className="size-4 shrink-0" />
          A chave de acesso ao Odoo é configurada no servidor, não nesta página.
        </p>

        {q.data && q.data.length > 1 && (
          <div>
            <h3 className="mb-2 text-[13px] font-medium text-foreground">Histórico</h3>
            <div className="overflow-hidden rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Início</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Artigos</TableHead>
                    <TableHead className="text-right">Preços</TableHead>
                    <TableHead className="text-right">Fornecedores</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="pr-4">Erro</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {q.data.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="pl-4 text-[13px] whitespace-nowrap tabular">{formatDataHora(s.inicio)}</TableCell>
                      <TableCell>
                        <Tag tom={ESTADO[s.estado].tom}>{ESTADO[s.estado].texto}</Tag>
                      </TableCell>
                      <TableCell className="text-right text-[13px] tabular">{formatNumero(s.n_artigos, 0)}</TableCell>
                      <TableCell className="text-right text-[13px] tabular">{formatNumero(s.n_precos, 0)}</TableCell>
                      <TableCell className="text-right text-[13px] tabular">{formatNumero(s.n_fornecedores, 0)}</TableCell>
                      <TableCell className="text-right text-[13px] tabular">{formatNumero(s.n_stock, 0)}</TableCell>
                      <TableCell className="max-w-[220px] truncate pr-4 text-[13px] text-danger" title={s.erro ?? ''}>
                        {s.erro ?? ''}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </div>
    </Cartao>
  )
}
