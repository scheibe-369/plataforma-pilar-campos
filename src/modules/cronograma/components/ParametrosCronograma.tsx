import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { FlagCheckeredIcon } from '@phosphor-icons/react'
import { Input } from '@/components/ui/input'
import type { CronogramaAtividade, Orcamento, Projeto } from '@/shared/api'
import { mensagemDeErro } from '@/shared/lib/erros'
import { formatData, formatNumero, parseNumero, plural } from '@/shared/lib/format'
import { CampoData } from '@/shared/ui/CampoData'
import { IndicadorGravacao } from '@/shared/ui/EdicaoEmLinha'
import { Campo, Cartao } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { useAtualizarParametrosProjeto } from '../api'

type Gravacao = 'parado' | 'a_guardar' | 'guardado' | 'erro'

function useGravacao() {
  const [estado, setEstado] = useState<Gravacao>('parado')
  const [erro, setErro] = useState<string | null>(null)
  async function correr(fn: () => Promise<unknown>) {
    setEstado('a_guardar')
    setErro(null)
    try {
      await fn()
      setEstado('guardado')
      setTimeout(() => setEstado('parado'), 1500)
    } catch (e) {
      setEstado('erro')
      setErro(mensagemDeErro(e, 'Não foi possível guardar.'))
    }
  }
  return { estado, erro, correr }
}

/**
 * Topo do cronograma: data de início e horas de trabalho por dia (gravam no projeto e recalculam),
 * a data de fim prevista em destaque e de que orçamento vem o plano.
 */
export function ParametrosCronograma({
  projeto,
  atividades,
  horasPadrao,
  origem,
}: {
  projeto: Projeto
  atividades: CronogramaAtividade[]
  horasPadrao: number
  origem: Orcamento | null
}) {
  const atualizar = useAtualizarParametrosProjeto(projeto.id)
  const gData = useGravacao()
  const gHoras = useGravacao()
  const horasAtuais = projeto.horas_dia ?? horasPadrao
  const [horas, setHoras] = useState(formatNumero(horasAtuais, 1, 0))

  useEffect(() => {
    setHoras(formatNumero(projeto.horas_dia ?? horasPadrao, 1, 0))
  }, [projeto.horas_dia, horasPadrao])

  const fim = atividades.reduce<string | null>((m, a) => (a.data_fim && (!m || a.data_fim > m) ? a.data_fim : m), null)
  const inicio = atividades.reduce<string | null>((m, a) => (a.data_inicio && (!m || a.data_inicio < m) ? a.data_inicio : m), null)

  function guardarHoras() {
    const v = parseNumero(horas)
    if (v === horasAtuais) return
    if (v === null || v <= 0 || v > 24) {
      gHoras.correr(async () => {
        throw new Error('As horas por dia têm de estar entre 1 e 24.')
      })
      setHoras(formatNumero(horasAtuais, 1, 0))
      return
    }
    void gHoras.correr(() => atualizar.mutateAsync({ horas_dia: v }))
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)] gap-4 max-lg:grid-cols-2">
      <Cartao className="px-5 py-4">
        <Campo rotulo="Data de início" htmlFor="cron-inicio" ajuda="Dia de arranque da obra. Sem data, conta a partir de hoje.">
          <div className="flex items-center gap-1.5">
            <CampoData
              id="cron-inicio"
              valor={projeto.data_inicio}
              aoMudar={() => undefined}
              aoSair={(iso) => {
                if (iso !== projeto.data_inicio) void gData.correr(() => atualizar.mutateAsync({ data_inicio: iso }))
              }}
              className="flex-1"
            />
            <IndicadorGravacao estado={gData.estado} erro={gData.erro} />
          </div>
        </Campo>
      </Cartao>
      <Cartao className="px-5 py-4">
        <Campo
          rotulo="Horas de trabalho por dia"
          htmlFor="cron-horas"
          ajuda={projeto.horas_dia === null ? `Valor das definições (${formatNumero(horasPadrao, 1, 0)} h).` : 'Usado para converter horas de mão de obra em dias.'}
        >
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Input
                id="cron-horas"
                inputMode="decimal"
                value={horas}
                onChange={(e) => setHoras(e.target.value)}
                onBlur={guardarHoras}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                className="pr-8 tabular"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px] text-muted-foreground">h</span>
            </div>
            <IndicadorGravacao estado={gHoras.estado} erro={gHoras.erro} />
          </div>
        </Campo>
      </Cartao>
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        className="relative flex items-center gap-4 overflow-hidden rounded-xl border border-graphite bg-graphite px-5 py-4 text-white shadow-card max-lg:col-span-2"
      >
        <div aria-hidden className="pointer-events-none absolute -top-12 -right-10 size-36 rounded-full bg-bronze-500/25 blur-2xl" />
        <span className="relative grid size-11 shrink-0 place-items-center rounded-lg bg-white/10 text-bronze-300">
          <FlagCheckeredIcon weight="fill" className="size-5" />
        </span>
        <div className="relative min-w-0">
          <p className="text-xs font-medium text-white/70">Fim previsto da obra</p>
          <motion.p key={fim ?? 'sem'} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="font-display text-[24px] leading-tight font-semibold tracking-tight tabular">
            {fim ? formatData(fim) : 'Sem data'}
          </motion.p>
          <p className="truncate text-xs text-white/65">
            {inicio ? `Início a ${formatData(inicio)} · ` : ''}
            {plural(atividades.length, 'atividade', 'atividades')}
            {origem ? ` · orçamento v${origem.versao}${origem.estado === 'emitido' ? ', emitido' : ', rascunho'}` : ''}
          </p>
        </div>
      </motion.div>
    </div>
  )
}
