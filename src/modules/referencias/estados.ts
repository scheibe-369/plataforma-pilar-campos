import type {
  AlertaLinha,
  EstadoProjeto,
  EstadoTarefa,
  FontePreco,
  OrigemArtigo,
  OrigemComposicao,
  OrigemLinha,
  TipoArtigo,
  TipoFicheiro,
  TipoProjeto,
  TipoTarefa,
} from '@/shared/api/contract'
import type { Tom } from '@/shared/ui/Tag'

/**
 * Textos e cores de estado, iguais em toda a plataforma (PRD 2.9).
 * Confirmada = verde · Por confirmar = amarelo · Estimativa = laranja · erro = vermelho · Preço antigo = cinzento.
 */

export const ESTADO_PROJETO: Record<EstadoProjeto, { texto: string; tom: Tom }> = {
  rascunho: { texto: 'Rascunho', tom: 'neutral' },
  quantificacao: { texto: 'Em quantificação', tom: 'sage' },
  orcamento: { texto: 'Em orçamentação', tom: 'bronze' },
  proposta_emitida: { texto: 'Proposta emitida', tom: 'ok' },
  fechado: { texto: 'Fechado', tom: 'outline' },
}

export const TIPO_PROJETO: Record<TipoProjeto, string> = { obra: 'Obra', mobiliario: 'Mobiliário' }

export const ESTADO_LINHA = {
  confirmada: { texto: 'Confirmada', tom: 'ok' as Tom },
  por_confirmar: { texto: 'Por confirmar', tom: 'warn' as Tom },
  estimativa: { texto: 'Estimativa', tom: 'est' as Tom },
}

export const ALERTA: Record<AlertaLinha, { texto: string; curto: string; tom: Tom; bloqueia: boolean }> = {
  sem_composicao: { texto: 'Sem composição', curto: 'Sem composição', tom: 'danger', bloqueia: true },
  composicao_por_confirmar: { texto: 'Composição por confirmar', curto: 'Composição por confirmar', tom: 'danger', bloqueia: true },
  sem_preco: { texto: 'Artigo sem preço', curto: 'Sem preço', tom: 'danger', bloqueia: true },
  preco_por_confirmar: { texto: 'Preço por confirmar', curto: 'Preço por confirmar', tom: 'danger', bloqueia: true },
  preco_antigo: { texto: 'Preço antigo', curto: 'Preço antigo', tom: 'neutral', bloqueia: false },
}

export const FONTE_PRECO: Record<FontePreco, string> = {
  bc3: 'BC3',
  odoo_compra: 'Compra no Odoo',
  odoo_fornecedor: 'Fornecedor no Odoo',
  proforma: 'Proforma',
  manual: 'Manual',
}

export const TIPO_ARTIGO: Record<TipoArtigo, string> = {
  material: 'Material',
  mao_de_obra: 'Mão de obra',
  servico: 'Serviço',
  equipamento: 'Equipamento',
}

export const ORIGEM_ARTIGO: Record<OrigemArtigo, string> = { bc3: 'BC3', odoo: 'Odoo', manual: 'Manual' }
export const ORIGEM_COMPOSICAO: Record<OrigemComposicao, string> = { bc3: 'BC3', ia: 'IA', manual: 'Manual' }

export const ORIGEM_LINHA: Record<OrigemLinha, string> = {
  planta: 'Planta',
  promob: 'Promob',
  imagem: 'Imagem',
  excel: 'Excel',
  manual: 'Manual',
}

export const TIPO_FICHEIRO: Record<TipoFicheiro, string> = {
  planta: 'Planta',
  imagem: 'Imagem com medidas',
  listagem_promob: 'Listagem do Promob',
  mapa_excel: 'Mapa em Excel',
  outro: 'Outro',
}

export const TIPO_TAREFA: Record<TipoTarefa, string> = {
  quantificar_plantas: 'Quantificar plantas',
  quantificar_promob: 'Quantificar listagem do Promob',
  quantificar_imagem: 'Estimar a partir de imagem',
  orcamentar: 'Orçamentar',
  propor_composicao: 'Propor composição',
  gerar_cronograma: 'Gerar cronograma',
  gerar_compras: 'Gerar lista de compras',
  importar_bc3: 'Importar banco de preços (BC3)',
  sincronizar_odoo: 'Sincronizar com o Odoo',
  ligar_artigos: 'Propor ligações BC3 e Odoo',
}

export const ESTADO_TAREFA: Record<EstadoTarefa, { texto: string; tom: Tom }> = {
  pendente: { texto: 'Na fila', tom: 'neutral' },
  em_curso: { texto: 'Em curso', tom: 'sage' },
  concluida: { texto: 'Concluída', tom: 'ok' },
  concluida_com_erros: { texto: 'Concluída com erros', tom: 'warn' },
  erro: { texto: 'Erro', tom: 'danger' },
}

/** Unidades comuns para escolha rápida. */
export const UNIDADES = ['un', 'm', 'm2', 'm3', 'kg', 'l', 'h', 'vg', 'par', 'mes']

/** Mostra "m2" como "m²" e "m3" como "m³". */
export function unidade(u: string | null | undefined): string {
  if (!u) return ''
  return u.replace(/^m2$/, 'm²').replace(/^m3$/, 'm³')
}
