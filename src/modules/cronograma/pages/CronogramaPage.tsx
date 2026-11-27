import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  CalculatorIcon,
  CalendarBlankIcon,
  MicrosoftExcelLogoIcon,
  PlusIcon,
  SparkleIcon,
  WarningCircleIcon,
  WarningIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useOrcamentosDoProjeto, useProjetoAtual } from '@/modules/projetos'
import { useDefinicoes } from '@/modules/referencias'
import { ProgressoTarefa } from '@/modules/tarefas'
import type { Orcamento } from '@/shared/api'
import { toastErro } from '@/shared/lib/erros'
import { formatData, formatNumero } from '@/shared/lib/format'
import { Confirmacao } from '@/shared/ui/Confirmacao'
import { Erro, TabelaEsqueleto, Vazio } from '@/shared/ui/Estados'
import { Aviso, Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { useAtividades } from '../api'
import { DialogoNovaAtividade } from '../components/DialogoNovaAtividade'
import { ParametrosCronograma } from '../components/ParametrosCronograma'
import { TabelaAtividades } from '../components/TabelaAtividades'
import { VistaBarras } from '../components/VistaBarras'
import { useGeracao } from '../hooks/useGeracao'
import { exportarCronograma } from '../utils/exportar'

const AVISO_PROVISORIO = 'Cronograma provisório: não corresponde ao último orçamento emitido. Gere de novo.'

function descreverOrigem(o: Orcamento) {
  return o.estado === 'emitido' ? `orçamento v${o.versao}, emitido em ${formatData(o.emitido_em)}` : `rascunho do orçamento v${o.versao}`
}

/** T9 · Cronograma: obter e ajustar as atividades e os prazos. */
export function CronogramaPage() {
  const projeto = useProjetoAtual()
  const orcs = useOrcamentosDoProjeto(projeto.id)
  const ativs = useAtividades(projeto.id)
  const defs = useDefinicoes()
  const geracao = useGeracao(projeto.id, 'gerar_cronograma')
  const [confirmar, setConfirmar] = useState(false)
  const [novaAberta, setNovaAberta] = useState(false)
  const [aExportar, setAExportar] = useState(false)

  if (orcs.isPending || ativs.isPending) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-[108px] rounded-xl" />
          <Skeleton className="h-[108px] rounded-xl" />
          <Skeleton className="h-[108px] rounded-xl" />
        </div>
        <Cartao>
          <TabelaEsqueleto colunas={7} linhas={8} />
        </Cartao>
      </div>
    )
  }
  if (orcs.isError || ativs.isError) {
    return (
      <Cartao>
        <Erro
          erro={orcs.error ?? ativs.error}
          aoTentar={() => {
            void orcs.refetch()
            void ativs.refetch()
          }}
        />
      </Cartao>
    )
  }

  const lista = orcs.data
  // Usa o orçamento emitido mais recente; sem nenhum, o rascunho (PRD T9).
  const referencia = lista.find((o) => o.estado === 'emitido') ?? lista.find((o) => o.estado === 'rascunho') ?? null
  const atividades = ativs.data
  const temAtividades = atividades.length > 0
  const origem = temAtividades ? (lista.find((o) => o.id === atividades.find((a) => a.orcamento_id)?.orcamento_id) ?? referencia) : referencia
  const provisorio = atividades.some((a) => a.provisorio)
  const horasPadrao = defs.data?.horas_dia ?? 8

  async function gerar() {
    try {
      await geracao.gerar()
    } catch (e) {
      toastErro(e)
    }
  }

  const progresso = (
    <AnimatePresence>
      {geracao.emCurso && geracao.tarefa && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
          <ProgressoTarefa tarefa={geracao.tarefa} />
        </motion.div>
      )}
    </AnimatePresence>
  )

  const avisoErro = geracao.erro && (
    <Aviso
      tom="danger"
      icone={<WarningCircleIcon weight="fill" />}
      titulo="Não foi possível gerar o cronograma"
      acoes={
        <Button variant="ghost" size="sm" onClick={geracao.dispensarErro}>
          Fechar
        </Button>
      }
    >
      {geracao.erro.erro ?? geracao.erro.mensagem}
    </Aviso>
  )

  /* ───────── Sem orçamento ───────── */
  if (!referencia && !temAtividades) {
    return (
      <Cartao>
        <Vazio
          icone={<CalendarBlankIcon />}
          titulo="Ainda não há orçamento para planear."
          descricao="O cronograma usa as horas de mão de obra do orçamento emitido mais recente ou, sem nenhum, do rascunho. Orçamente primeiro."
          acoes={
            <Button asChild>
              <Link to={`/projetos/${projeto.id}/orcamento`}>
                Ir para o orçamento
                <ArrowRightIcon />
              </Link>
            </Button>
          }
        />
      </Cartao>
    )
  }

  /* ───────── Orçamento sem cronograma ───────── */
  if (!temAtividades) {
    return (
      <div className="flex flex-col gap-4">
        {avisoErro}
        <Cartao>
          <Vazio
            icone={<SparkleIcon />}
            titulo="Ainda não há cronograma."
            descricao={
              <>
                As atividades são geradas a partir do {descreverOrigem(referencia!)}, com as horas de mão de obra de cada capítulo. Depois ajusta equipas, durações e
                precedências.
                {referencia!.estado === 'rascunho' && ' Como ainda não há versão emitida, o cronograma fica provisório.'}
              </>
            }
            acoes={
              <Button onClick={gerar} loading={geracao.aCriar || geracao.emCurso} disabled={geracao.emCurso}>
                <CalculatorIcon />
                Gerar cronograma
              </Button>
            }
          />
          {geracao.emCurso && <div className="mx-auto max-w-md px-6 pb-8">{progresso}</div>}
        </Cartao>
      </div>
    )
  }

  /* ───────── Com cronograma ───────── */
  const totalHoras = atividades.reduce((s, a) => s + a.horas_mo, 0)

  return (
    <div className="flex flex-col gap-6">
      <AnimatePresence>
        {provisorio && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ ease: EASE_OUT }}>
            <Aviso
              tom="warn"
              icone={<WarningIcon weight="fill" />}
              acoes={
                <Button size="sm" variant="outline" onClick={() => setConfirmar(true)} disabled={geracao.emCurso}>
                  <ArrowClockwiseIcon />
                  Gerar de novo
                </Button>
              }
            >
              {AVISO_PROVISORIO}
            </Aviso>
          </motion.div>
        )}
      </AnimatePresence>
      {avisoErro}
      {progresso}

      <ParametrosCronograma projeto={projeto} atividades={atividades} horasPadrao={horasPadrao} origem={origem} />

      <Cartao>
        <CartaoCabecalho
          titulo="Atividades"
          descricao={
            <>
              {origem ? `Geradas a partir do ${descreverOrigem(origem)}. ` : ''}
              {formatNumero(totalHoras, 0)} horas de mão de obra. Arraste para mudar a ordem; equipa, duração e precedências recalculam as datas.
            </>
          }
          acoes={
            <>
              <Button variant="outline" size="sm" onClick={() => setNovaAberta(true)}>
                <PlusIcon weight="bold" />
                Adicionar atividade
              </Button>
              <Button
                variant="outline"
                size="sm"
                loading={aExportar}
                onClick={async () => {
                  setAExportar(true)
                  try {
                    await exportarCronograma(projeto, atividades, provisorio)
                  } catch (e) {
                    toastErro(e, 'Não foi possível gerar o Excel.')
                  } finally {
                    setAExportar(false)
                  }
                }}
              >
                <MicrosoftExcelLogoIcon />
                Exportar Excel
              </Button>
              <Button size="sm" onClick={() => setConfirmar(true)} loading={geracao.aCriar} disabled={geracao.emCurso}>
                <ArrowClockwiseIcon />
                Gerar de novo
              </Button>
            </>
          }
        />
        <TabelaAtividades atividades={atividades} projetoId={projeto.id} />
      </Cartao>

      <Cartao className="overflow-hidden">
        <CartaoCabecalho
          titulo="Vista em barras"
          descricao="Escala em semanas. Só leitura: para mudar datas, ajuste a tabela."
          acoes={
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-5 rounded-sm bg-gradient-to-r from-sage-700 to-sage-500" />
                Atividade
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-5 rounded-sm bg-gradient-to-r from-sage-700 to-sage-500 ring-1 ring-bronze-300" />
                Duração forçada
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-px bg-bronze-500" />
                Hoje
              </span>
            </div>
          }
        />
        <VistaBarras atividades={atividades} provisorio={provisorio} />
      </Cartao>

      <DialogoNovaAtividade aberto={novaAberta} aoMudar={setNovaAberta} projetoId={projeto.id} atividades={atividades} />
      <Confirmacao
        aberto={confirmar}
        aoMudar={setConfirmar}
        titulo="Gerar o cronograma de novo?"
        descricao={
          <>
            Voltar a gerar <strong className="text-foreground">substitui todas as atividades</strong>, incluindo as adicionadas à mão, as equipas, as durações forçadas e as
            precedências. Usa o {referencia ? descreverOrigem(referencia) : 'orçamento mais recente'}.
          </>
        }
        rotuloConfirmar="Gerar de novo"
        aoConfirmar={() => geracao.gerar()}
      />
    </div>
  )
}
