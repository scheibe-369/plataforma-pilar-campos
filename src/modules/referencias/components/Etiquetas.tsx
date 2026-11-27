import {
  ClockCounterClockwiseIcon,
  CheckCircleIcon,
  HourglassMediumIcon,
  RulerIcon,
  WarningIcon,
} from '@phosphor-icons/react'
import type { AlertaLinha, EstadoLinha, EstadoProjeto } from '@/shared/api/contract'
import { Tag } from '@/shared/ui/Tag'
import { ALERTA, ESTADO_LINHA, ESTADO_PROJETO } from '../estados'

export function EtiquetaEstadoProjeto({ estado, tamanho }: { estado: EstadoProjeto; tamanho?: 'sm' | 'md' }) {
  const e = ESTADO_PROJETO[estado]
  return (
    <Tag tom={e.tom} tamanho={tamanho}>
      {e.texto}
    </Tag>
  )
}

/**
 * Estado de uma linha do mapa. Uma estimativa confirmada continua a mostrar a etiqueta
 * laranja de estimativa ao lado (PRD T6).
 */
export function EtiquetaEstadoLinha({ estado, eEstimativa }: { estado: EstadoLinha; eEstimativa?: boolean }) {
  const e = ESTADO_LINHA[estado]
  return (
    <span className="inline-flex items-center gap-1">
      <Tag
        tom={e.tom}
        icone={estado === 'confirmada' ? <CheckCircleIcon weight="fill" /> : estado === 'estimativa' ? <RulerIcon /> : <HourglassMediumIcon />}
      >
        {e.texto}
      </Tag>
      {eEstimativa && estado !== 'estimativa' && (
        <Tag tom="est" icone={<RulerIcon />}>
          Estimativa
        </Tag>
      )}
    </span>
  )
}

export function EtiquetaAlerta({ alerta, curta }: { alerta: AlertaLinha; curta?: boolean }) {
  const a = ALERTA[alerta]
  return (
    <Tag tom={a.tom} icone={alerta === 'preco_antigo' ? <ClockCounterClockwiseIcon /> : <WarningIcon weight="fill" />}>
      {curta ? a.curto : a.texto}
    </Tag>
  )
}
