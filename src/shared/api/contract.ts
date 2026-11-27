/**
 * Contrato de dados com o backend (PRD secção 7).
 * Os nomes de tabelas, colunas, vistas e funções são EXATAMENTE os do PRD:
 * quando o Supabase chegar, este ficheiro equivale ao `database.types.ts`.
 */

export type Uuid = string
/** Data simples `aaaa-mm-dd`. */
export type DataSimples = string
/** Carimbo ISO 8601. */
export type Carimbo = string

export interface Base {
  id: Uuid
  criado_em: Carimbo
  atualizado_em: Carimbo
}

/* ───────────── 7.1 Tabelas ───────────── */

export type TipoProjeto = 'obra' | 'mobiliario'
export type EstadoProjeto = 'rascunho' | 'quantificacao' | 'orcamento' | 'proposta_emitida' | 'fechado'

export interface Projeto extends Base {
  codigo: string
  nome: string
  cliente_nome: string
  cliente_contacto: string | null
  tipo: TipoProjeto
  estado: EstadoProjeto
  data_inicio: DataSimples | null
  horas_dia: number | null
  notas: string | null
  criado_por: Uuid
}

export type TipoFicheiro = 'planta' | 'imagem' | 'listagem_promob' | 'mapa_excel' | 'outro'

export interface Ficheiro extends Base {
  projeto_id: Uuid
  nome: string
  tipo: TipoFicheiro
  caminho: string
  caminho_csv: string | null
  tamanho: number
  n_folhas: number | null
  criado_por: Uuid
}

export type EstadoFolha = 'pendente' | 'processada' | 'erro'

export interface FicheiroFolha extends Base {
  ficheiro_id: Uuid
  numero: number
  caminho: string
  tipo_folha: string | null
  estado: EstadoFolha
  erro: string | null
}

export type AmbitoCapitulo = 'obra' | 'mobiliario' | 'ambos'
export type GrupoCapitulo = 'unidade_obra' | 'material' | 'mao_de_obra' | 'servico'

export interface Capitulo extends Base {
  codigo: string
  nome: string
  ordem: number
  ambito: AmbitoCapitulo
  grupo: GrupoCapitulo
}

export type OrigemLinha = 'planta' | 'promob' | 'imagem' | 'excel' | 'manual'
export type EstadoLinha = 'confirmada' | 'por_confirmar' | 'estimativa'

export interface MapaLinha extends Base {
  projeto_id: Uuid
  capitulo_id: Uuid
  ordem: number
  codigo: string | null
  descricao: string
  unidade: string
  quantidade: number | null
  origem_tipo: OrigemLinha
  ficheiro_id: Uuid | null
  folha_id: Uuid | null
  calculo: string | null
  estado: EstadoLinha
  e_estimativa: boolean
  motivo: string | null
  composicao_id: Uuid | null
}

export type TipoArtigo = 'material' | 'mao_de_obra' | 'servico' | 'equipamento'
export type OrigemArtigo = 'bc3' | 'odoo' | 'manual'

export interface Artigo extends Base {
  codigo: string
  descricao: string
  descricao_longa: string | null
  unidade: string
  tipo: TipoArtigo
  origem: OrigemArtigo
  capitulo_id: Uuid | null
  codigo_bc3: string | null
  odoo_product_id: number | null
  odoo_nome: string | null
  unidade_compra: string | null
  fator_compra: number | null
  ativo: boolean
  fundido_em: Uuid | null
}

export type FontePreco = 'bc3' | 'odoo_compra' | 'odoo_fornecedor' | 'proforma' | 'manual'

export interface Preco extends Base {
  artigo_id: Uuid
  valor: number
  fonte: FontePreco
  fornecedor_id: Uuid | null
  data_preco: DataSimples
  referencia: string | null
  confirmado: boolean
  criado_por: Uuid | null
}

export interface Fornecedor extends Base {
  nome: string
  email: string | null
  telefone: string | null
  odoo_partner_id: number | null
  prazo_entrega_dias: number | null
}

export interface Stock extends Base {
  artigo_id: Uuid
  armazem: string
  quantidade: number
}

export type OrigemComposicao = 'bc3' | 'ia' | 'manual'
export type EstadoComposicao = 'confirmada' | 'por_confirmar'

export interface Composicao extends Base {
  codigo: string
  descricao: string
  descricao_longa: string | null
  unidade: string
  capitulo_id: Uuid | null
  origem: OrigemComposicao
  estado: EstadoComposicao
  meios_auxiliares_pct: number
  justificacao: string | null
  confirmado_por: Uuid | null
  confirmado_em: Carimbo | null
  atualizado_por: Uuid | null
}

export interface ComposicaoLinha extends Base {
  composicao_id: Uuid
  artigo_id: Uuid | null
  subcomposicao_id: Uuid | null
  rendimento: number
  ordem: number
}

export type EstadoOrcamento = 'rascunho' | 'emitido'

export interface Orcamento extends Base {
  projeto_id: Uuid
  versao: number
  estado: EstadoOrcamento
  desatualizado: boolean
  margem_pct: number
  iva_pct: number
  condicoes: string | null
  total_material: number
  total_mao_de_obra: number
  total_auxiliares: number
  total_custo: number
  total_margem: number
  total_venda: number
  total_iva: number
  total_com_iva: number
  total_ocultos_venda: number
  emitido_em: Carimbo | null
  emitido_por: Uuid | null
}

export interface OrcamentoCapitulo extends Base {
  orcamento_id: Uuid
  capitulo_id: Uuid
  margem_pct: number | null
  oculto_cliente: boolean
  subtotal_custo: number
  subtotal_venda: number
}

export type AlertaLinha = 'sem_composicao' | 'composicao_por_confirmar' | 'sem_preco' | 'preco_antigo' | 'preco_por_confirmar'

export interface OrcamentoLinha extends Base {
  orcamento_id: Uuid
  mapa_linha_id: Uuid | null
  capitulo_id: Uuid
  ordem: number
  descricao: string
  unidade: string
  quantidade: number
  composicao_id: Uuid | null
  custo_material_unit: number
  custo_mo_unit: number
  custo_aux_unit: number
  custo_unit: number
  margem_pct: number
  preco_venda_unit: number
  total_custo: number
  total_venda: number
  horas_mo: number
  e_estimativa: boolean
  alertas: AlertaLinha[]
}

export interface OrcamentoLinhaComponente extends Base {
  orcamento_linha_id: Uuid
  artigo_id: Uuid | null
  descricao: string
  tipo: TipoArtigo
  unidade: string
  rendimento: number
  preco_unit: number
  fonte: FontePreco | null
  data_preco: DataSimples | null
  fornecedor_id: Uuid | null
  subtotal: number
  alertas: AlertaLinha[]
}

export interface PropostaRegisto extends Base {
  orcamento_id: Uuid
  formato: 'xlsx'
  caminho: string
  so_totais: boolean
  criado_por: Uuid
}

export interface CronogramaAtividade extends Base {
  projeto_id: Uuid
  orcamento_id: Uuid | null
  ordem: number
  nome: string
  horas_mo: number
  equipa: number
  duracao_dias: number
  duracao_forcada: boolean
  predecessoras: Uuid[]
  data_inicio: DataSimples | null
  data_fim: DataSimples | null
  provisorio: boolean
}

export interface ComprasLinha extends Base {
  projeto_id: Uuid
  orcamento_id: Uuid
  artigo_id: Uuid
  quantidade_necessaria: number
  unidade: string
  abater_stock: boolean
  stock_abatido: number
  quantidade_comprar: number
  unidade_compra: string
  fornecedor_id: Uuid | null
  preco_unit: number
  total: number
  atividade_id: Uuid | null
  data_limite: DataSimples | null
  provisorio: boolean
}

export type TipoTarefa =
  | 'quantificar_plantas'
  | 'quantificar_promob'
  | 'quantificar_imagem'
  | 'orcamentar'
  | 'propor_composicao'
  | 'gerar_cronograma'
  | 'gerar_compras'
  | 'importar_bc3'
  | 'sincronizar_odoo'
  | 'ligar_artigos'

export type EstadoTarefa = 'pendente' | 'em_curso' | 'concluida' | 'concluida_com_erros' | 'erro'

export interface Tarefa extends Base {
  projeto_id: Uuid | null
  tipo: TipoTarefa
  estado: EstadoTarefa
  progresso_atual: number
  progresso_total: number
  mensagem: string | null
  erro: string | null
  parametros: Record<string, unknown> | null
  resultado: Record<string, unknown> | null
  criado_por: Uuid
  terminado_em: Carimbo | null
}

export type EstadoPasso = 'pendente' | 'em_curso' | 'concluido' | 'erro'

export interface TarefaPasso extends Base {
  tarefa_id: Uuid
  ordem: number
  descricao: string
  folha_id: Uuid | null
  estado: EstadoPasso
  erro: string | null
  tentativas: number
}

export interface Sincronizacao extends Base {
  tarefa_id: Uuid
  inicio: Carimbo
  fim: Carimbo | null
  estado: 'em_curso' | 'concluida' | 'erro'
  n_artigos: number
  n_precos: number
  n_fornecedores: number
  n_stock: number
  erro: string | null
}

export interface LigacaoProposta extends Base {
  artigo_id: Uuid
  artigo_odoo_id: Uuid
  confianca: number
  estado: 'proposta' | 'confirmada' | 'rejeitada'
}

export interface Utilizador extends Base {
  nome: string
  email: string
  ativo: boolean
}

export interface Definicoes extends Base {
  empresa_nome: string
  empresa_nif: string
  empresa_morada: string
  empresa_contactos: string
  logotipo_caminho: string | null
  condicoes_proposta: string
  margem_padrao_pct: number
  iva_padrao_pct: number
  dias_preco_antigo: number
  horas_dia: number
  armazens_stock: string[]
}

/* ───────────── 7.2 Vistas ───────────── */

export interface ProjetoResumo extends Projeto {
  total_com_iva: number | null
  versao_atual: number | null
}

export interface ProjetoPendencias {
  projeto_id: Uuid
  linhas_por_confirmar: number
  linhas_sem_quantidade: number
  linhas_sem_composicao: number
  artigos_sem_preco: number
  composicoes_por_confirmar: number
  precos_antigos: number
}

export interface ArtigoPrecoAtual extends Artigo {
  valor: number | null
  fonte: FontePreco | null
  fornecedor_id: Uuid | null
  fornecedor_nome: string | null
  data_preco: DataSimples | null
  preco_confirmado: boolean
  preco_antigo: boolean
  sem_preco: boolean
  /** Conveniência da vista: nome do capítulo. */
  capitulo_nome: string | null
}

export interface ComposicaoResumo extends Composicao {
  n_componentes: number
  custo_material: number
  custo_mo: number
  custo_aux: number
  custo_unit: number
  n_orcamentos_rascunho: number
  /** Conveniência da vista: nome do capítulo. */
  capitulo_nome: string | null
}

export interface FornecedorResumo extends Fornecedor {
  n_artigos_com_preco: number
  ultima_compra: DataSimples | null
}

export interface PropostaClienteLinha {
  orcamento_id: Uuid
  capitulo_id: Uuid
  capitulo_codigo: string
  capitulo_nome: string
  capitulo_ordem: number
  ordem: number
  descricao: string
  unidade: string
  quantidade: number
  preco_venda_unit: number
  total_venda: number
  e_estimativa: boolean
}

/* ───────────── Mapa de relações para o cliente de dados ───────────── */

export interface Tabelas {
  projetos: Projeto
  ficheiros: Ficheiro
  ficheiro_folhas: FicheiroFolha
  capitulos: Capitulo
  mapa_linhas: MapaLinha
  artigos: Artigo
  precos: Preco
  fornecedores: Fornecedor
  stock: Stock
  composicoes: Composicao
  composicao_linhas: ComposicaoLinha
  orcamentos: Orcamento
  orcamento_capitulos: OrcamentoCapitulo
  orcamento_linhas: OrcamentoLinha
  orcamento_linha_componentes: OrcamentoLinhaComponente
  propostas: PropostaRegisto
  cronograma_atividades: CronogramaAtividade
  cronograma_atividade_linhas: Base & { atividade_id: Uuid; orcamento_linha_id: Uuid }
  compras_linhas: ComprasLinha
  tarefas: Tarefa
  tarefa_passos: TarefaPasso
  sincronizacoes: Sincronizacao
  ligacoes_propostas: LigacaoProposta
  utilizadores: Utilizador
  definicoes: Definicoes
}

export interface Vistas {
  projetos_resumo: ProjetoResumo
  projeto_pendencias: ProjetoPendencias
  artigos_preco_atual: ArtigoPrecoAtual
  composicoes_resumo: ComposicaoResumo
  fornecedores_resumo: FornecedorResumo
  proposta_cliente: PropostaClienteLinha
}

export type NomeTabela = keyof Tabelas
export type NomeVista = keyof Vistas
export type NomeRelacao = NomeTabela | NomeVista
export type Linha<R extends NomeRelacao> = R extends NomeTabela ? Tabelas[R] : R extends NomeVista ? Vistas[R] : never

/* ───────────── 7.3 Funções (RPC) ───────────── */

export interface LinhaImportada {
  capitulo: string
  codigo: string | null
  descricao: string
  unidade: string
  quantidade: number | null
}

export interface ComposicaoParaGuardar {
  id?: Uuid
  codigo: string
  descricao: string
  descricao_longa?: string | null
  unidade: string
  capitulo_id: Uuid | null
  meios_auxiliares_pct: number
  linhas: { artigo_id: Uuid | null; subcomposicao_id: Uuid | null; rendimento: number }[]
}

export interface Rpcs {
  criar_tarefa: { params: { tipo: TipoTarefa; projeto_id?: Uuid | null; parametros?: Record<string, unknown> | null }; result: Uuid }
  repetir_passo: { params: { passo_id: Uuid }; result: null }
  registar_ficheiro: {
    params: {
      id: Uuid
      projeto_id: Uuid
      nome: string
      tipo: TipoFicheiro
      caminho: string
      caminho_csv?: string | null
      tamanho?: number
      folhas?: { numero: number; caminho: string }[] | null
    }
    result: Ficheiro
  }
  eliminar_ficheiro: { params: { ficheiro_id: Uuid }; result: null }
  definir_estado_projeto: { params: { projeto_id: Uuid; fechado: boolean }; result: Projeto }
  eliminar_projeto: { params: { projeto_id: Uuid }; result: null }
  importar_mapa_linhas: { params: { projeto_id: Uuid; ficheiro_id?: Uuid | null; linhas: LinhaImportada[] }; result: { inseridas: number; em_outros: number } }
  confirmar_linhas: { params: { linha_ids: Uuid[] }; result: { confirmadas: number; ignoradas: number } }
  confirmar_mapa: { params: { projeto_id: Uuid }; result: { confirmadas: number } }
  atualizar_orcamento: { params: { orcamento_id: Uuid; margem_pct?: number; iva_pct?: number; condicoes?: string }; result: Orcamento }
  definir_margem_capitulo: {
    params: { orcamento_id: Uuid; capitulo_id: Uuid; margem_pct?: number | null; oculto_cliente?: boolean }
    result: OrcamentoCapitulo
  }
  trocar_composicao: { params: { orcamento_linha_id: Uuid; composicao_id: Uuid }; result: OrcamentoLinha }
  emitir_orcamento: { params: { orcamento_id: Uuid }; result: Orcamento }
  nova_versao_orcamento: { params: { orcamento_id: Uuid }; result: Orcamento }
  guardar_composicao: { params: { composicao: ComposicaoParaGuardar }; result: Composicao }
  confirmar_composicao: { params: { composicao_id: Uuid }; result: Composicao }
  confirmar_preco: { params: { preco_id: Uuid }; result: Preco }
  eliminar_composicao: { params: { composicao_id: Uuid }; result: null }
  recalcular_cronograma: { params: { projeto_id: Uuid }; result: null }
  atualizar_compra_linha: {
    params: { linha_id: Uuid; fornecedor_id?: Uuid | null; quantidade_comprar?: number; abater_stock?: boolean }
    result: ComprasLinha
  }
  confirmar_ligacao: { params: { ligacao_id: Uuid }; result: null }
  rejeitar_ligacao: { params: { ligacao_id: Uuid }; result: null }
  ligar_artigos_manual: { params: { artigo_id: Uuid; artigo_odoo_id: Uuid }; result: null }
}

export type NomeRpc = keyof Rpcs

/** Edge Functions (functions.invoke). */
export interface EdgeFunctions {
  'convidar-utilizador': { body: { nome: string; email: string }; result: Utilizador }
}

/** Erro das funções: `codigo` + `mensagem` já em pt-AO (PRD 7.3). */
export class ErroBackend extends Error {
  codigo: string
  detalhes?: unknown
  constructor(codigo: string, mensagem: string, detalhes?: unknown) {
    super(mensagem)
    this.codigo = codigo
    this.detalhes = detalhes
  }
}

/* ───────────── 7.4 Storage ───────────── */

export type Balde = 'projetos' | 'propostas' | 'sistema'
