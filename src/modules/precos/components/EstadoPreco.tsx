import { ClockCounterClockwiseIcon, HourglassMediumIcon, ProhibitIcon } from '@phosphor-icons/react'
import type { ArtigoPrecoAtual } from '@/shared/api'
import { Tag } from '@/shared/ui/Tag'

type Estado = 'sem_preco' | 'por_confirmar' | 'antigo' | null

/** Ordem do PRD T11: "Sem preço"; senão "Por confirmar"; senão "Preço antigo"; senão vazio. */
export function estadoDoPreco(a: Pick<ArtigoPrecoAtual, 'sem_preco' | 'preco_confirmado' | 'preco_antigo'>): Estado {
  if (a.sem_preco) return 'sem_preco'
  if (!a.preco_confirmado) return 'por_confirmar'
  if (a.preco_antigo) return 'antigo'
  return null
}

export function EtiquetaEstadoPreco({ artigo }: { artigo: Pick<ArtigoPrecoAtual, 'sem_preco' | 'preco_confirmado' | 'preco_antigo'> }) {
  const e = estadoDoPreco(artigo)
  if (e === 'sem_preco')
    return (
      <Tag tom="danger" icone={<ProhibitIcon />}>
        Sem preço
      </Tag>
    )
  if (e === 'por_confirmar')
    return (
      <Tag tom="warn" icone={<HourglassMediumIcon />}>
        Por confirmar
      </Tag>
    )
  if (e === 'antigo')
    return (
      <Tag tom="neutral" icone={<ClockCounterClockwiseIcon />} title="O preço atual é mais antigo do que o prazo definido em Definições.">
        Preço antigo
      </Tag>
    )
  return null
}
