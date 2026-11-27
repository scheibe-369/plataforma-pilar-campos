import { CheckCircleIcon, HourglassMediumIcon, SparkleIcon } from '@phosphor-icons/react'
import { ORIGEM_COMPOSICAO } from '@/modules/referencias'
import type { EstadoComposicao, OrigemComposicao } from '@/shared/api'
import { Tag } from '@/shared/ui/Tag'

export function EtiquetaEstadoComposicao({ estado }: { estado: EstadoComposicao }) {
  return estado === 'confirmada' ? (
    <Tag tom="ok" icone={<CheckCircleIcon weight="fill" />}>
      Confirmada
    </Tag>
  ) : (
    <Tag tom="warn" icone={<HourglassMediumIcon />}>
      Por confirmar
    </Tag>
  )
}

export function EtiquetaOrigem({ origem }: { origem: OrigemComposicao }) {
  if (origem === 'ia')
    return (
      <Tag tom="bronze" icone={<SparkleIcon weight="fill" />}>
        IA
      </Tag>
    )
  return <Tag tom={origem === 'manual' ? 'sage' : 'outline'}>{ORIGEM_COMPOSICAO[origem]}</Tag>
}
