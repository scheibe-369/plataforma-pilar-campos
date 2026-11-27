import {
  ErroBackend,
  type Artigo,
  type EdgeFunctions,
  type NomeRpc,
  type NomeTabela,
  type Rpcs,
  type Tabelas,
  type Uuid,
} from '@/shared/api/contract'
import { formatNumero } from '@/shared/lib/format'
import { utilizadorAtualId } from './auth'
import { agora, atualizarLinha, bd, eliminarLinhas, inserirLinha, porId } from './db'
import { atualizarCompraLinha } from './motor/compras'
import { linhasDaComposicao } from './motor/composicoes'
import { atualizarDatasLimiteCompras, recalcularCronograma } from './motor/cronograma'
import {
  emitidoMaisRecente,
  emitir,
  marcarRascunhoDesatualizado,
  marcarRascunhosComArtigo,
  marcarRascunhosComComposicao,
  novaVersao,
  orcamentosDoProjeto,
  recomputarTotais,
  refrescarLinha,
} from './motor/orcamento'
import { invalidarCachePrecos } from './motor/precos'
import { remover } from './storage'
import { criarTarefa, repetirPasso } from './tarefas'

const eu = () => utilizadorAtualId()

function rascunhoOuErro(orcamentoId: Uuid) {
  const o = porId('orcamentos', orcamentoId)
  if (!o) throw new ErroBackend('nao_encontrado', 'Orçamento não encontrado.')
  if (o.estado !== 'rascunho') throw new ErroBackend('orcamento_emitido', 'Este orçamento já foi emitido e não pode ser alterado. Crie uma nova versão.')
  return o
}

function avancarParaQuantificacao(projetoId: Uuid) {
  const p = porId('projetos', projetoId)
  if (p?.estado === 'rascunho') atualizarLinha('projetos', projetoId, { estado: 'quantificacao' })
}

function capituloParaImportacao(nome: string, tipo: 'obra' | 'mobiliario') {
  const alvo = nome.trim().toLowerCase()
  const caps = bd.capitulos.filter((c) => c.grupo === 'unidade_obra' && (c.ambito === tipo || c.ambito === 'ambos'))
  return (
    caps.find((c) => c.codigo.toLowerCase() === alvo) ??
    caps.find((c) => c.nome.toLowerCase() === alvo) ??
    caps.find((c) => alvo && (c.nome.toLowerCase().includes(alvo) || alvo.includes(c.nome.toLowerCase())))
  )
}

function fundirArtigos(bc3Id: Uuid, odooId: Uuid) {
  const bc3 = porId('artigos', bc3Id)
  const odoo = porId('artigos', odooId)
  if (!bc3 || !odoo) throw new ErroBackend('nao_encontrado', 'Artigo não encontrado.')
  if (odoo.origem !== 'odoo') throw new ErroBackend('origem_invalida', 'O segundo artigo tem de ser de origem Odoo.')
  if (bc3.odoo_product_id) throw new ErroBackend('ja_ligado', 'Este artigo já está ligado a um artigo do Odoo.')
  for (const p of bd.precos.filter((x) => x.artigo_id === odoo.id)) atualizarLinha('precos', p.id, { artigo_id: bc3.id })
  for (const s of bd.stock.filter((x) => x.artigo_id === odoo.id)) atualizarLinha('stock', s.id, { artigo_id: bc3.id })
  atualizarLinha('artigos', bc3.id, { odoo_product_id: odoo.odoo_product_id, odoo_nome: odoo.odoo_nome ?? odoo.descricao })
  atualizarLinha('artigos', odoo.id, { ativo: false, fundido_em: bc3.id })
  for (const l of bd.ligacoes_propostas) {
    if (l.estado === 'proposta' && (l.artigo_id === bc3.id || l.artigo_odoo_id === odoo.id) && !(l.artigo_id === bc3.id && l.artigo_odoo_id === odoo.id)) {
      atualizarLinha('ligacoes_propostas', l.id, { estado: 'rejeitada' })
    }
  }
  invalidarCachePrecos()
  marcarRascunhosComArtigo(bc3.id)
}

type Handlers = { [F in NomeRpc]: (p: Rpcs[F]['params']) => Rpcs[F]['result'] | Promise<Rpcs[F]['result']> }

export const rpcs: Handlers = {
  criar_tarefa: ({ tipo, projeto_id, parametros }) => criarTarefa(tipo, projeto_id ?? null, parametros ?? null),

  repetir_passo: async ({ passo_id }) => {
    await repetirPasso(passo_id)
    return null
  },

  registar_ficheiro: ({ id, projeto_id, nome, tipo, caminho, caminho_csv, tamanho, folhas }) => {
    if (!porId('projetos', projeto_id)) throw new ErroBackend('nao_encontrado', 'Projeto não encontrado.')
    const f = inserirLinha('ficheiros', {
      id,
      projeto_id,
      nome,
      tipo,
      caminho,
      caminho_csv: caminho_csv ?? null,
      tamanho: tamanho ?? 0,
      n_folhas: folhas?.length ?? null,
      criado_por: eu() ?? bd.utilizadores[0].id,
    })
    for (const fo of folhas ?? []) {
      inserirLinha('ficheiro_folhas', { ficheiro_id: id, numero: fo.numero, caminho: fo.caminho, tipo_folha: null, estado: 'pendente', erro: null })
    }
    return f
  },

  eliminar_ficheiro: async ({ ficheiro_id }) => {
    const f = porId('ficheiros', ficheiro_id)
    if (!f) throw new ErroBackend('nao_encontrado', 'Ficheiro não encontrado.')
    const n = bd.mapa_linhas.filter((l) => l.ficheiro_id === ficheiro_id).length
    if (n) throw new ErroBackend('ficheiro_em_uso', `Não é possível eliminar: ${n === 1 ? '1 linha do mapa tem' : `${n} linhas do mapa têm`} origem neste ficheiro.`)
    const caminhos = [f.caminho, ...(f.caminho_csv ? [f.caminho_csv] : []), ...bd.ficheiro_folhas.filter((x) => x.ficheiro_id === f.id).map((x) => x.caminho)]
    eliminarLinhas('ficheiro_folhas', (x) => x.ficheiro_id === ficheiro_id)
    eliminarLinhas('ficheiros', (x) => x.id === ficheiro_id)
    await remover('projetos', caminhos)
    return null
  },

  definir_estado_projeto: ({ projeto_id, fechado }) => {
    const p = porId('projetos', projeto_id)
    if (!p) throw new ErroBackend('nao_encontrado', 'Projeto não encontrado.')
    let estado = p.estado
    if (fechado) estado = 'fechado'
    else if (emitidoMaisRecente(projeto_id)) estado = 'proposta_emitida'
    else if (orcamentosDoProjeto(projeto_id).length) estado = 'orcamento'
    else if (bd.mapa_linhas.some((l) => l.projeto_id === projeto_id)) estado = 'quantificacao'
    else estado = 'rascunho'
    return atualizarLinha('projetos', projeto_id, { estado })!
  },

  eliminar_projeto: async ({ projeto_id }) => {
    if (emitidoMaisRecente(projeto_id))
      throw new ErroBackend('orcamento_emitido', 'Não é possível eliminar um projeto com orçamento emitido. Pode marcá-lo como fechado.')
    const orcs = new Set(bd.orcamentos.filter((o) => o.projeto_id === projeto_id).map((o) => o.id))
    const linhas = new Set(bd.orcamento_linhas.filter((l) => orcs.has(l.orcamento_id)).map((l) => l.id))
    const ativs = new Set(bd.cronograma_atividades.filter((a) => a.projeto_id === projeto_id).map((a) => a.id))
    const ficheiros = bd.ficheiros.filter((f) => f.projeto_id === projeto_id)
    const fids = new Set(ficheiros.map((f) => f.id))
    eliminarLinhas('orcamento_linha_componentes', (c) => linhas.has(c.orcamento_linha_id))
    eliminarLinhas('orcamento_linhas', (l) => orcs.has(l.orcamento_id))
    eliminarLinhas('orcamento_capitulos', (c) => orcs.has(c.orcamento_id))
    eliminarLinhas('propostas', (p) => orcs.has(p.orcamento_id))
    eliminarLinhas('orcamentos', (o) => orcs.has(o.id))
    eliminarLinhas('cronograma_atividade_linhas', (l) => ativs.has(l.atividade_id))
    eliminarLinhas('cronograma_atividades', (a) => a.projeto_id === projeto_id)
    eliminarLinhas('compras_linhas', (c) => c.projeto_id === projeto_id)
    eliminarLinhas('mapa_linhas', (l) => l.projeto_id === projeto_id)
    eliminarLinhas('ficheiro_folhas', (f) => fids.has(f.ficheiro_id))
    eliminarLinhas('ficheiros', (f) => f.projeto_id === projeto_id)
    const tarefas = new Set(bd.tarefas.filter((t) => t.projeto_id === projeto_id).map((t) => t.id))
    eliminarLinhas('tarefa_passos', (p) => tarefas.has(p.tarefa_id))
    eliminarLinhas('tarefas', (t) => t.projeto_id === projeto_id)
    eliminarLinhas('projetos', (p) => p.id === projeto_id)
    await remover('projetos', ficheiros.map((f) => f.caminho))
    return null
  },

  importar_mapa_linhas: ({ projeto_id, ficheiro_id, linhas }) => {
    const p = porId('projetos', projeto_id)
    if (!p) throw new ErroBackend('nao_encontrado', 'Projeto não encontrado.')
    if (!linhas.length) throw new ErroBackend('sem_linhas', 'O ficheiro não tem linhas para importar.')
    const outros = bd.capitulos.find((c) => c.codigo === '99')!
    let emOutros = 0
    const ordem = new Map<Uuid, number>()
    for (const l of linhas) {
      const cap = capituloParaImportacao(l.capitulo ?? '', p.tipo) ?? outros
      if (cap.id === outros.id) emOutros++
      const base =
        ordem.get(cap.id) ??
        Math.max(0, ...bd.mapa_linhas.filter((m) => m.projeto_id === projeto_id && m.capitulo_id === cap.id).map((m) => m.ordem))
      ordem.set(cap.id, base + 1)
      inserirLinha('mapa_linhas', {
        projeto_id,
        capitulo_id: cap.id,
        ordem: base + 1,
        codigo: l.codigo || null,
        descricao: l.descricao,
        unidade: l.unidade || 'un',
        quantidade: l.quantidade,
        origem_tipo: 'excel',
        ficheiro_id: ficheiro_id ?? null,
        folha_id: null,
        calculo: null,
        estado: 'por_confirmar',
        e_estimativa: false,
        motivo: l.quantidade === null ? 'Quantidade em falta no Excel' : null,
        composicao_id: l.codigo ? (bd.composicoes.find((c) => c.codigo === l.codigo)?.id ?? null) : null,
      })
    }
    avancarParaQuantificacao(projeto_id)
    marcarRascunhoDesatualizado(projeto_id)
    return { inseridas: linhas.length, em_outros: emOutros }
  },

  confirmar_linhas: ({ linha_ids }) => {
    let confirmadas = 0
    let ignoradas = 0
    const projetos = new Set<Uuid>()
    for (const id of linha_ids) {
      const l = porId('mapa_linhas', id)
      if (!l) continue
      if (l.quantidade === null) {
        ignoradas++
        continue
      }
      if (l.estado !== 'confirmada') {
        atualizarLinha('mapa_linhas', id, { estado: 'confirmada' })
        projetos.add(l.projeto_id)
      }
      confirmadas++
    }
    projetos.forEach(marcarRascunhoDesatualizado)
    return { confirmadas, ignoradas }
  },

  confirmar_mapa: ({ projeto_id }) => {
    const linhas = bd.mapa_linhas.filter((l) => l.projeto_id === projeto_id)
    if (!linhas.length) throw new ErroBackend('mapa_vazio', 'O mapa de quantidades está vazio.')
    const semQtd = linhas.filter((l) => l.quantidade === null).length
    if (semQtd)
      throw new ErroBackend(
        'linhas_sem_quantidade',
        `Há ${semQtd === 1 ? '1 linha' : `${semQtd} linhas`} sem quantidade. Preencha-as antes de confirmar o mapa.`,
        { n: semQtd },
      )
    let n = 0
    for (const l of linhas) {
      if (l.estado !== 'confirmada') {
        atualizarLinha('mapa_linhas', l.id, { estado: 'confirmada' })
        n++
      }
    }
    const p = porId('projetos', projeto_id)
    if (p && (p.estado === 'rascunho' || p.estado === 'quantificacao')) atualizarLinha('projetos', projeto_id, { estado: 'orcamento' })
    marcarRascunhoDesatualizado(projeto_id)
    return { confirmadas: n }
  },

  atualizar_orcamento: ({ orcamento_id, margem_pct, iva_pct, condicoes }) => {
    rascunhoOuErro(orcamento_id)
    if (margem_pct !== undefined && (margem_pct < 0 || margem_pct > 300)) throw new ErroBackend('margem_invalida', 'A margem tem de estar entre 0% e 300%.')
    if (iva_pct !== undefined && (iva_pct < 0 || iva_pct > 100)) throw new ErroBackend('iva_invalido', 'O IVA tem de estar entre 0% e 100%.')
    atualizarLinha('orcamentos', orcamento_id, {
      ...(margem_pct !== undefined && { margem_pct }),
      ...(iva_pct !== undefined && { iva_pct }),
      ...(condicoes !== undefined && { condicoes }),
    })
    recomputarTotais(orcamento_id)
    return porId('orcamentos', orcamento_id)!
  },

  definir_margem_capitulo: ({ orcamento_id, capitulo_id, margem_pct, oculto_cliente }) => {
    rascunhoOuErro(orcamento_id)
    const oc = bd.orcamento_capitulos.find((c) => c.orcamento_id === orcamento_id && c.capitulo_id === capitulo_id)
    if (!oc) throw new ErroBackend('nao_encontrado', 'Capítulo não encontrado neste orçamento.')
    if (margem_pct !== undefined && margem_pct !== null && (margem_pct < 0 || margem_pct > 300))
      throw new ErroBackend('margem_invalida', 'A margem tem de estar entre 0% e 300%.')
    atualizarLinha('orcamento_capitulos', oc.id, {
      ...(margem_pct !== undefined && { margem_pct }),
      ...(oculto_cliente !== undefined && { oculto_cliente }),
    })
    recomputarTotais(orcamento_id)
    return porId('orcamento_capitulos', oc.id)!
  },

  trocar_composicao: ({ orcamento_linha_id, composicao_id }) => {
    const l = porId('orcamento_linhas', orcamento_linha_id)
    if (!l) throw new ErroBackend('nao_encontrado', 'Linha não encontrada.')
    rascunhoOuErro(l.orcamento_id)
    if (!porId('composicoes', composicao_id)) throw new ErroBackend('nao_encontrado', 'Composição não encontrada.')
    atualizarLinha('orcamento_linhas', l.id, { composicao_id })
    if (l.mapa_linha_id) atualizarLinha('mapa_linhas', l.mapa_linha_id, { composicao_id })
    refrescarLinha(porId('orcamento_linhas', l.id)!)
    recomputarTotais(l.orcamento_id)
    return porId('orcamento_linhas', l.id)!
  },

  emitir_orcamento: ({ orcamento_id }) => emitir(orcamento_id, eu()),

  nova_versao_orcamento: ({ orcamento_id }) => novaVersao(orcamento_id),

  guardar_composicao: ({ composicao }) => {
    const codigo = composicao.codigo.trim()
    if (!codigo) throw new ErroBackend('codigo_obrigatorio', 'Indique o código da composição.')
    if (!composicao.descricao.trim()) throw new ErroBackend('descricao_obrigatoria', 'Indique a descrição da composição.')
    if (bd.composicoes.some((c) => c.codigo === codigo && c.id !== composicao.id))
      throw new ErroBackend('codigo_repetido', `Já existe uma composição com o código ${codigo}.`)
    if (!composicao.linhas.length) throw new ErroBackend('sem_componentes', 'A composição tem de ter pelo menos um componente.')
    for (const l of composicao.linhas) {
      if (!!l.artigo_id === !!l.subcomposicao_id) throw new ErroBackend('componente_invalido', 'Cada componente tem de ser um artigo ou uma composição.')
      if (!(l.rendimento > 0)) throw new ErroBackend('rendimento_invalido', 'Todos os rendimentos têm de ser maiores que zero.')
      if (composicao.id && l.subcomposicao_id === composicao.id) throw new ErroBackend('ciclo', 'Uma composição não se pode conter a si própria.')
    }
    const cab = {
      codigo,
      descricao: composicao.descricao.trim(),
      descricao_longa: composicao.descricao_longa ?? null,
      unidade: composicao.unidade,
      capitulo_id: composicao.capitulo_id,
      meios_auxiliares_pct: composicao.meios_auxiliares_pct,
      atualizado_por: eu(),
    }
    let id = composicao.id
    if (id && porId('composicoes', id)) {
      atualizarLinha('composicoes', id, cab)
      eliminarLinhas('composicao_linhas', (l) => l.composicao_id === id)
    } else {
      id = inserirLinha('composicoes', {
        ...cab,
        origem: 'manual',
        estado: 'confirmada',
        justificacao: null,
        confirmado_por: eu(),
        confirmado_em: agora(),
      }).id
    }
    composicao.linhas.forEach((l, i) =>
      inserirLinha('composicao_linhas', {
        composicao_id: id!,
        artigo_id: l.artigo_id,
        subcomposicao_id: l.subcomposicao_id,
        rendimento: l.rendimento,
        ordem: i + 1,
      }),
    )
    marcarRascunhosComComposicao(id!)
    return porId('composicoes', id!)!
  },

  confirmar_composicao: ({ composicao_id }) => {
    const c = porId('composicoes', composicao_id)
    if (!c) throw new ErroBackend('nao_encontrado', 'Composição não encontrada.')
    const r = atualizarLinha('composicoes', composicao_id, { estado: 'confirmada', confirmado_por: eu(), confirmado_em: agora() })!
    marcarRascunhosComComposicao(composicao_id)
    return r
  },

  confirmar_preco: ({ preco_id }) => {
    const p = porId('precos', preco_id)
    if (!p) throw new ErroBackend('nao_encontrado', 'Preço não encontrado.')
    const r = atualizarLinha('precos', preco_id, { confirmado: true })!
    invalidarCachePrecos()
    marcarRascunhosComArtigo(p.artigo_id)
    return r
  },

  eliminar_composicao: ({ composicao_id }) => {
    const orcs = new Set(bd.orcamento_linhas.filter((l) => l.composicao_id === composicao_id).map((l) => l.orcamento_id))
    if (orcs.size)
      throw new ErroBackend('composicao_em_uso', `Não é possível eliminar: a composição está em ${orcs.size === 1 ? '1 orçamento' : `${orcs.size} orçamentos`}.`)
    const comoSub = bd.composicao_linhas.filter((l) => l.subcomposicao_id === composicao_id).length
    if (comoSub) throw new ErroBackend('composicao_em_uso', `Não é possível eliminar: a composição faz parte de ${comoSub === 1 ? 'outra composição' : `${comoSub} outras composições`}.`)
    for (const m of bd.mapa_linhas.filter((x) => x.composicao_id === composicao_id)) atualizarLinha('mapa_linhas', m.id, { composicao_id: null })
    eliminarLinhas('composicao_linhas', (l) => l.composicao_id === composicao_id)
    eliminarLinhas('composicoes', (c) => c.id === composicao_id)
    return null
  },

  recalcular_cronograma: ({ projeto_id }) => {
    recalcularCronograma(projeto_id)
    return null
  },

  atualizar_compra_linha: ({ linha_id, ...alt }) => atualizarCompraLinha(linha_id, alt),

  confirmar_ligacao: ({ ligacao_id }) => {
    const l = porId('ligacoes_propostas', ligacao_id)
    if (!l) throw new ErroBackend('nao_encontrado', 'Ligação não encontrada.')
    if (l.estado !== 'proposta') throw new ErroBackend('ligacao_tratada', 'Esta ligação já foi tratada.')
    fundirArtigos(l.artigo_id, l.artigo_odoo_id)
    atualizarLinha('ligacoes_propostas', ligacao_id, { estado: 'confirmada' })
    return null
  },

  rejeitar_ligacao: ({ ligacao_id }) => {
    const l = porId('ligacoes_propostas', ligacao_id)
    if (!l) throw new ErroBackend('nao_encontrado', 'Ligação não encontrada.')
    atualizarLinha('ligacoes_propostas', ligacao_id, { estado: 'rejeitada' })
    return null
  },

  ligar_artigos_manual: ({ artigo_id, artigo_odoo_id }) => {
    fundirArtigos(artigo_id, artigo_odoo_id)
    const existente = bd.ligacoes_propostas.find((l) => l.artigo_id === artigo_id && l.artigo_odoo_id === artigo_odoo_id)
    if (existente) atualizarLinha('ligacoes_propostas', existente.id, { estado: 'confirmada' })
    else inserirLinha('ligacoes_propostas', { artigo_id, artigo_odoo_id, confianca: 1, estado: 'confirmada' })
    for (const l of bd.ligacoes_propostas.filter((x) => x.estado === 'proposta' && x.artigo_id === artigo_id)) {
      atualizarLinha('ligacoes_propostas', l.id, { estado: 'rejeitada' })
    }
    return null
  },
}

export const edgeFunctions: { [F in keyof EdgeFunctions]: (b: EdgeFunctions[F]['body']) => EdgeFunctions[F]['result'] } = {
  'convidar-utilizador': ({ nome, email }) => {
    const e = email.trim().toLowerCase()
    if (!nome.trim()) throw new ErroBackend('nome_obrigatorio', 'Indique o nome.')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new ErroBackend('email_invalido', 'O e-mail não é válido.')
    if (bd.utilizadores.some((u) => u.email.toLowerCase() === e)) throw new ErroBackend('email_existe', 'Já existe um utilizador com este e-mail.')
    return inserirLinha('utilizadores', { nome: nome.trim(), email: e, ativo: true })
  },
}

/* ───────── "Triggers" das escritas diretas (o que o backend faria sozinho) ───────── */

const CAMPOS_QUE_DESCONFIRMAM = ['descricao', 'unidade', 'quantidade'] as const

export function antesDeInserir<T extends NomeTabela>(t: T, v: Partial<Tabelas[T]>): Partial<Tabelas[T]> {
  const def = bd.definicoes[0]
  switch (t) {
    case 'projetos': {
      const ano = new Date().getFullYear()
      const nums = bd.projetos.map((p) => Number(p.codigo.split('-')[2]) || 0)
      const seq = Math.max(0, ...nums) + 1
      return {
        ...v,
        codigo: `PC-${ano}-${String(seq).padStart(3, '0')}`,
        estado: 'rascunho',
        horas_dia: (v as Partial<Tabelas['projetos']>).horas_dia ?? def?.horas_dia ?? 8,
        criado_por: eu(),
      } as unknown as Partial<Tabelas[T]>
    }
    case 'mapa_linhas': {
      const m = v as Partial<Tabelas['mapa_linhas']>
      if (!m.projeto_id || !m.capitulo_id) throw new ErroBackend('dados_em_falta', 'Indique o projeto e o capítulo.')
      const ordem = m.ordem ?? Math.max(0, ...bd.mapa_linhas.filter((l) => l.projeto_id === m.projeto_id && l.capitulo_id === m.capitulo_id).map((l) => l.ordem)) + 1
      return {
        codigo: null,
        unidade: 'un',
        quantidade: null,
        origem_tipo: 'manual',
        ficheiro_id: null,
        folha_id: null,
        calculo: null,
        motivo: null,
        composicao_id: null,
        e_estimativa: false,
        ...m,
        descricao: m.descricao ?? '',
        ordem,
        estado: 'por_confirmar',
      } as unknown as Partial<Tabelas[T]>
    }
    case 'precos': {
      const p = v as Partial<Tabelas['precos']>
      if (!(Number(p.valor) > 0)) throw new ErroBackend('valor_invalido', 'O valor tem de ser maior que zero.')
      return { fonte: 'manual', confirmado: true, referencia: null, fornecedor_id: null, ...p, criado_por: eu() } as unknown as Partial<Tabelas[T]>
    }
    case 'artigos': {
      const a = v as Partial<Artigo>
      const seq = bd.artigos.filter((x) => x.codigo.startsWith('MAN.')).length + 1
      const codigo = a.codigo?.trim() || `MAN.${String(seq).padStart(3, '0')}`
      if (bd.artigos.some((x) => x.codigo === codigo)) throw new ErroBackend('codigo_repetido', `Já existe um artigo com o código ${codigo}.`)
      return {
        descricao_longa: null,
        capitulo_id: null,
        codigo_bc3: null,
        odoo_product_id: null,
        odoo_nome: null,
        unidade_compra: null,
        fator_compra: null,
        ...a,
        codigo,
        origem: 'manual',
        ativo: true,
        fundido_em: null,
      } as unknown as Partial<Tabelas[T]>
    }
    case 'propostas':
      return { ...v, criado_por: eu() } as Partial<Tabelas[T]>
    case 'cronograma_atividades': {
      const a = v as Partial<Tabelas['cronograma_atividades']>
      const existentes = bd.cronograma_atividades.filter((x) => x.projeto_id === a.projeto_id)
      return {
        orcamento_id: null,
        horas_mo: 0,
        equipa: 2,
        duracao_dias: 1,
        duracao_forcada: true,
        predecessoras: [],
        data_inicio: null,
        data_fim: null,
        provisorio: existentes[0]?.provisorio ?? false,
        ordem: Math.max(0, ...existentes.map((x) => x.ordem)) + 1,
        ...a,
      } as unknown as Partial<Tabelas[T]>
    }
    default:
      return v
  }
}

export function depoisDeInserir<T extends NomeTabela>(t: T, linha: Tabelas[T]) {
  if (t === 'mapa_linhas') {
    const m = linha as Tabelas['mapa_linhas']
    avancarParaQuantificacao(m.projeto_id)
    marcarRascunhoDesatualizado(m.projeto_id)
  }
  if (t === 'precos') {
    invalidarCachePrecos()
    marcarRascunhosComArtigo((linha as Tabelas['precos']).artigo_id)
  }
}

export function antesDeAtualizar<T extends NomeTabela>(t: T, id: Uuid, alt: Partial<Tabelas[T]>): Partial<Tabelas[T]> {
  switch (t) {
    case 'projetos': {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { tipo, estado, codigo, ...resto } = alt as Partial<Tabelas['projetos']>
      return resto as Partial<Tabelas[T]>
    }
    case 'mapa_linhas': {
      const atual = porId('mapa_linhas', id)
      if (!atual) throw new ErroBackend('nao_encontrado', 'Linha não encontrada.')
      const m = { ...(alt as Partial<Tabelas['mapa_linhas']>) }
      delete m.estado
      const mudou = CAMPOS_QUE_DESCONFIRMAM.some((c) => c in m && m[c] !== atual[c])
      if (mudou && atual.estado === 'confirmada') m.estado = atual.e_estimativa ? 'estimativa' : 'por_confirmar'
      if ('quantidade' in m && m.quantidade !== null) m.motivo = null
      return m as Partial<Tabelas[T]>
    }
    case 'utilizadores': {
      const u = alt as Partial<Tabelas['utilizadores']>
      if (u.ativo === false && id === eu()) throw new ErroBackend('auto_desativar', 'Não pode desativar o seu próprio utilizador.')
      return alt
    }
    case 'fornecedores': {
      const f = alt as Partial<Tabelas['fornecedores']>
      if (f.prazo_entrega_dias !== undefined && f.prazo_entrega_dias !== null && (f.prazo_entrega_dias < 0 || f.prazo_entrega_dias > 365))
        throw new ErroBackend('prazo_invalido', 'O prazo tem de estar entre 0 e 365 dias.')
      return alt
    }
    case 'cronograma_atividades': {
      const a = alt as Partial<Tabelas['cronograma_atividades']>
      if (a.equipa !== undefined && !(a.equipa >= 1)) throw new ErroBackend('equipa_invalida', 'A equipa tem de ter pelo menos 1 pessoa.')
      if (a.duracao_dias !== undefined && !(a.duracao_dias >= 1)) throw new ErroBackend('duracao_invalida', 'A duração tem de ser de pelo menos 1 dia útil.')
      return alt
    }
    default:
      return alt
  }
}

export function depoisDeAtualizar<T extends NomeTabela>(t: T, linha: Tabelas[T], alt: Partial<Tabelas[T]>) {
  if (t === 'mapa_linhas') {
    const keys = Object.keys(alt)
    if (keys.some((k) => ['descricao', 'unidade', 'quantidade', 'capitulo_id', 'composicao_id'].includes(k))) {
      marcarRascunhoDesatualizado((linha as Tabelas['mapa_linhas']).projeto_id)
    }
  }
  if (t === 'fornecedores' && 'prazo_entrega_dias' in alt) {
    const projetos = new Set(bd.compras_linhas.filter((c) => c.fornecedor_id === (linha as Tabelas['fornecedores']).id).map((c) => c.projeto_id))
    projetos.forEach(atualizarDatasLimiteCompras)
  }
}

export function antesDeEliminar<T extends NomeTabela>(t: T, id: Uuid) {
  if (t === 'mapa_linhas') {
    const l = porId('mapa_linhas', id)
    if (l) queueMicrotask(() => marcarRascunhoDesatualizado(l.projeto_id))
  }
  if (t === 'cronograma_atividades') {
    for (const a of bd.cronograma_atividades.filter((x) => x.predecessoras.includes(id))) {
      atualizarLinha('cronograma_atividades', a.id, { predecessoras: a.predecessoras.filter((p) => p !== id) })
    }
    eliminarLinhas('cronograma_atividade_linhas', (l) => l.atividade_id === id)
  }
  if (t === 'precos') throw new ErroBackend('proibido', 'Os preços nunca se apagam. Adicione um preço novo.')
}

/** Conta linhas de composição (para mensagens). */
export function nComponentes(id: Uuid) {
  return formatNumero(linhasDaComposicao(id).length, 0)
}
