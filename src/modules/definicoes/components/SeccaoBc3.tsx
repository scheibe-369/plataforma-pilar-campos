import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircleIcon, DatabaseIcon, FileArrowUpIcon, InfoIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ESTADO_TAREFA, useNomeUtilizador } from '@/modules/referencias'
import { ProgressoTarefa, useTarefasRecentes } from '@/modules/tarefas'
import { backend, type Tarefa } from '@/shared/api'
import { mensagemDeErro } from '@/shared/lib/erros'
import { formatDataHora, formatNumero, formatTamanho } from '@/shared/lib/format'
import { BarraProgresso } from '@/shared/ui/BarraProgresso'
import { Erro } from '@/shared/ui/Estados'
import { Aviso, Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Tag } from '@/shared/ui/Tag'
import { ZonaEnvio } from '@/shared/ui/ZonaEnvio'
import { useTarefaGlobal } from '../hooks/useTarefaGlobal'
import { carimboCaminho, Contagem } from './comum'

const TAMANHO_MAX = 50 * 1024 * 1024

interface ResultadoBc3 {
  materiais?: number
  mao_de_obra?: number
  composicoes?: number
  precos_novos?: number
  erros?: string[]
}

function nomeDoCaminho(t: Tarefa) {
  return String(t.parametros?.caminho ?? '').split('/').pop() ?? ''
}

/** Resultado de uma importação: contagens, ou a lista de erros (nada entrou). */
function Resultado({ tarefa }: { tarefa: Tarefa }) {
  const r = (tarefa.resultado ?? {}) as ResultadoBc3
  if (tarefa.estado === 'erro') {
    const erros = r.erros?.length ? r.erros : [tarefa.erro ?? 'A importação falhou.']
    return (
      <Aviso tom="danger" icone={<WarningCircleIcon weight="fill" />} titulo="Nada foi importado">
        <ul className="mt-1 list-disc pl-4">
          {erros.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
        <p className="mt-1">Corrija o ficheiro e envie de novo. A base de preços continua como estava.</p>
      </Aviso>
    )
  }
  if (tarefa.estado !== 'concluida' && tarefa.estado !== 'concluida_com_erros') return null
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ ease: EASE_OUT }} className="rounded-xl border border-ok-border bg-ok-bg/40">
      <p className="flex items-center gap-2 border-b border-ok-border/60 px-4 py-2.5 text-sm font-medium text-ok">
        <CheckCircleIcon weight="fill" className="size-4" />
        Importação concluída: {nomeDoCaminho(tarefa)}
      </p>
      <div className="grid grid-cols-4 divide-x divide-ok-border/60">
        <Contagem rotulo="Materiais" valor={formatNumero(r.materiais ?? 0, 0)} />
        <Contagem rotulo="Mão de obra" valor={formatNumero(r.mao_de_obra ?? 0, 0)} />
        <Contagem rotulo="Composições" valor={formatNumero(r.composicoes ?? 0, 0)} />
        <Contagem rotulo="Preços novos" valor={formatNumero(r.precos_novos ?? 0, 0)} />
      </div>
    </motion.div>
  )
}

/** Secção 5 · Banco de preços (BC3). Endereço `/definicoes/bc3` (ligação a partir da Base de preços). */
export function SeccaoBc3() {
  const imp = useTarefaGlobal('importar_bc3')
  const historico = useTarefasRecentes(null, ['importar_bc3'], 10)
  const nome = useNomeUtilizador()
  const [envio, setEnvio] = useState<{ nome: string; tamanho: number; fracao: number } | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  async function enviar(f: File) {
    setErro(null)
    const caminho = `bc3/${carimboCaminho()}.bc3`
    setEnvio({ nome: f.name, tamanho: f.size, fracao: 0 })
    try {
      await backend.storage.enviar('sistema', caminho, f, (fracao) => setEnvio((e) => (e ? { ...e, fracao } : e)))
      await imp.iniciar({ caminho })
    } catch (e) {
      setErro(mensagemDeErro(e, 'Não foi possível enviar o ficheiro.'))
    } finally {
      setEnvio(null)
    }
  }

  const ocupado = !!envio || imp.emCurso || imp.aIniciar

  return (
    <Cartao id="bc3" className="scroll-mt-6">
      <CartaoCabecalho titulo="Banco de preços (BC3)" descricao="Importa materiais, mão de obra, composições e preços a partir de um ficheiro .bc3." />
      <div className="flex flex-col gap-5 p-5">
        <Aviso tom="neutral" icone={<InfoIcon />}>
          A importação é tudo ou nada: se houver um erro no ficheiro, nada entra e a base de preços fica como estava.
        </Aviso>

        <AnimatePresence mode="wait">
          {envio ? (
            <motion.div key="envio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-xl border px-4 py-3.5">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <p className="flex items-center gap-2 truncate text-sm font-medium">
                  <FileArrowUpIcon className="size-4 shrink-0 text-sage-700" />
                  A enviar {envio.nome}
                </p>
                <span className="shrink-0 text-xs text-muted-foreground tabular">{formatTamanho(envio.tamanho)}</span>
              </div>
              <BarraProgresso atual={Math.round(envio.fracao * 100)} total={100} rotulo="Envio do ficheiro BC3" />
            </motion.div>
          ) : imp.tarefa && (imp.emCurso || imp.lancadaAgora) ? (
            <motion.div key={imp.tarefa.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col gap-3">
              <ProgressoTarefa tarefa={imp.tarefa} />
              <Resultado tarefa={imp.tarefa} />
            </motion.div>
          ) : null}
        </AnimatePresence>

        <ZonaEnvio
          aceitar=".bc3"
          extensoes={['bc3']}
          tamanhoMax={TAMANHO_MAX}
          titulo="Arraste o ficheiro .bc3 para aqui"
          descricao="Um ficheiro de cada vez, até 50 MB."
          desativado={ocupado}
          aoEscolher={([f]) => void enviar(f)}
          aoRecusar={setErro}
        />
        {erro && (
          <p role="alert" className="text-sm font-medium text-danger">
            {erro}
          </p>
        )}

        <div>
          <h3 className="mb-2 text-[13px] font-medium text-foreground">Histórico de importações</h3>
          {historico.isPending ? (
            <Skeleton className="h-24" />
          ) : historico.isError ? (
            <Erro erro={historico.error} aoTentar={() => void historico.refetch()} />
          ) : historico.data.length === 0 ? (
            <p className="flex items-center gap-2 rounded-xl border border-dashed px-4 py-5 text-sm text-muted-foreground">
              <DatabaseIcon className="size-4" />
              Ainda não houve importações.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Data</TableHead>
                    <TableHead>Ficheiro</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Resultado</TableHead>
                    <TableHead className="pr-4">Por</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historico.data.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="pl-4 text-[13px] whitespace-nowrap tabular">{formatDataHora(t.terminado_em ?? t.criado_em)}</TableCell>
                      <TableCell className="max-w-[180px] truncate text-[13px] tabular">{nomeDoCaminho(t)}</TableCell>
                      <TableCell>
                        <Tag tom={ESTADO_TAREFA[t.estado].tom}>{ESTADO_TAREFA[t.estado].texto}</Tag>
                      </TableCell>
                      <TableCell className="max-w-[320px] truncate text-[13px] text-muted-foreground" title={t.erro ?? t.mensagem ?? ''}>
                        {t.erro ?? t.mensagem}
                      </TableCell>
                      <TableCell className="pr-4 text-[13px] whitespace-nowrap text-muted-foreground">{nome(t.criado_por)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </Cartao>
  )
}
