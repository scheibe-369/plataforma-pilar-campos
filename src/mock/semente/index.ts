import type { Artigo, Capitulo, EstadoTarefa, Fornecedor, Projeto, TipoTarefa, Uuid } from '@/shared/api/contract'
import { bd, bdVazia, definirBd, emLote, inserirLinha, porId, uid, type Bd } from '../db'
import { arred } from '../motor/composicoes'
import { gerarCompras } from '../motor/compras'
import { gerarCronograma } from '../motor/cronograma'
import { diasAtras, somarDias, hoje } from '../motor/datas'
import { emitir, marcarRascunhoDesatualizado, novaVersao, orcamentar, recomputarTotais } from '../motor/orcamento'
import { invalidarCachePrecos } from '../motor/precos'
import { prng, quantificarFolha, quantificarImagem, quantificarPromobCsv, tipoDaFolha } from '../motor/quantificacao'
import {
  ARTIGOS,
  ARTIGOS_MANUAIS,
  CAPITULOS,
  COMPOSICOES,
  COMPOSICOES_MANUAIS,
  DEMO_POR_CONFIRMAR,
  DEMO_PRECO_ANTIGO,
  DEMO_SEM_PRECO,
  FORNECEDORES,
  PARES_ODOO,
  SO_ODOO,
} from './catalogo'

/** Carimbo de há `dias` dias, à hora indicada (hora de Luanda). */
function ts(dias: number, hora = 10, minuto = 0): string {
  const d = new Date(`${diasAtras(dias)}T00:00:00Z`)
  d.setUTCHours(hora - 1, minuto)
  return d.toISOString()
}

function datar<T extends { criado_em: string; atualizado_em: string }>(linha: T, criado: string, atualizado = criado): T {
  linha.criado_em = criado
  linha.atualizado_em = atualizado
  return linha
}

const r = prng('pilar-campos-demo')

export function semear(): Bd {
  definirBd(bdVazia())
  emLote(() => {
    /* ───────── Definições e utilizadores ───────── */
    datar(
      inserirLinha('definicoes', {
        empresa_nome: 'Pilar Campos, Engenharia e Construção, Lda.',
        empresa_nif: '5417029366',
        empresa_morada: 'Via AL 15, Edifício Kianda, 4.º andar, Talatona, Luanda',
        empresa_contactos: '+244 923 418 207 · geral@pilarcampos.demo',
        logotipo_caminho: 'logotipo.png',
        condicoes_proposta: [
          'Validade da proposta: 30 dias a contar da data de emissão.',
          'Pagamento: 40% na adjudicação, 40% a meio da obra e 20% na receção provisória.',
          'Prazo de execução conforme cronograma, contado a partir da consignação da obra.',
          'Não incluídos: licenças, ligações às redes públicas e trabalhos não descritos nesta proposta.',
          'Valores em Kwanza, com IVA à taxa legal em vigor.',
        ].join('\n'),
        margem_padrao_pct: 22,
        iva_padrao_pct: 14,
        dias_preco_antigo: 90,
        horas_dia: 8,
        armazens_stock: ['Armazém de Viana', 'Estaleiro de Talatona'],
      }),
      ts(200),
      ts(14),
    )
    const utilizadores = [
      ['Luzia Kiala', 'luzia.kiala@pilarcampos.demo', true],
      ['Nelson Mbala', 'nelson.mbala@pilarcampos.demo', true],
      ['Domingas Sebastião', 'domingas.sebastiao@pilarcampos.demo', true],
      ['Edson Chipenda', 'edson.chipenda@pilarcampos.demo', false],
    ] as const
    const [luzia, nelson, domingas] = utilizadores.map(([nome, email, ativo], i) =>
      datar(inserirLinha('utilizadores', { nome, email, ativo }), ts(190 - i * 20), ts(30 - i)),
    )

    /* ───────── Capítulos e fornecedores ───────── */
    const caps = new Map<string, Capitulo>()
    CAPITULOS.forEach(([codigo, nome, ambito, grupo], i) => {
      caps.set(codigo, datar(inserirLinha('capitulos', { codigo, nome, ambito, grupo, ordem: codigo === '99' ? 99 : i + 1 }), ts(200)))
    })
    const forn = new Map<string, Fornecedor>()
    FORNECEDORES.forEach(([chave, nome, email, telefone, prazo], i) => {
      forn.set(chave, datar(inserirLinha('fornecedores', { nome, email, telefone, odoo_partner_id: 3100 + i * 7, prazo_entrega_dias: prazo }), ts(200), ts(30)))
    })

    /* ───────── Artigos e preços ───────── */
    const art = new Map<string, Artigo>()
    for (const [codigo, descricao, unidade, tipo, cap, preco, uCompra, fator, f] of ARTIGOS) {
      const a = datar(
        inserirLinha('artigos', {
          codigo,
          descricao,
          descricao_longa: null,
          unidade,
          tipo,
          origem: ARTIGOS_MANUAIS.has(codigo) ? 'manual' : 'bc3',
          capitulo_id: caps.get(cap)?.id ?? null,
          codigo_bc3: ARTIGOS_MANUAIS.has(codigo) ? null : codigo,
          odoo_product_id: null,
          odoo_nome: null,
          unidade_compra: uCompra,
          fator_compra: fator,
          ativo: true,
          fundido_em: null,
        }),
        ts(380),
        ts(20),
      )
      art.set(codigo, a)
      const fid = f ? forn.get(f)!.id : null
      // Histórico: BC3 de há um ano, tabela de fornecedor, compras recentes.
      const preco0 = (fator2: number, dias: number, fonte: 'bc3' | 'odoo_compra' | 'odoo_fornecedor' | 'manual' | 'proforma', ref: string) =>
        datar(
          inserirLinha('precos', {
            artigo_id: a.id,
            valor: arred(preco * fator2, preco < 100 ? 2 : 0),
            fonte,
            fornecedor_id: fonte === 'bc3' ? null : fid,
            data_preco: diasAtras(dias),
            referencia: ref,
            confirmado: true,
            criado_por: null,
          }),
          ts(dias, 8),
        )
      preco0(0.86, 372, 'bc3', 'Banco de preços 2025')
      if (tipo === 'mao_de_obra') preco0(1, 44, 'manual', 'Tabela salarial 2026')
      else if (tipo === 'equipamento' || tipo === 'servico') preco0(1, 21 + Math.floor(r() * 40), 'proforma', `Proforma ${2600 + Math.floor(r() * 300)}`)
      else {
        if (fid && r() < 0.7) preco0(0.93, 160 + Math.floor(r() * 60), 'odoo_fornecedor', 'Tabela de preços do fornecedor')
        if (fid && r() < 0.8) preco0(0.97 + r() * 0.05, 6 + Math.floor(r() * 70), 'odoo_compra', `PO/2026/${String(3200 + Math.floor(r() * 900)).padStart(5, '0')}`)
        else preco0(1, 50 + Math.floor(r() * 30), 'bc3', 'Banco de preços 2026')
      }
    }

    // Artigos de origem Odoo e ligações propostas
    for (const [codigoBc3, nomeOdoo, idOdoo, confianca, estado] of PARES_ODOO) {
      const gemeo = art.get(codigoBc3)!
      const o = datar(
        inserirLinha('artigos', {
          codigo: `ODOO-${idOdoo}`,
          descricao: nomeOdoo,
          descricao_longa: null,
          unidade: gemeo.unidade,
          tipo: gemeo.tipo,
          origem: 'odoo',
          capitulo_id: gemeo.capitulo_id,
          codigo_bc3: null,
          odoo_product_id: idOdoo,
          odoo_nome: nomeOdoo,
          unidade_compra: gemeo.unidade_compra,
          fator_compra: gemeo.fator_compra,
          ativo: true,
          fundido_em: null,
        }),
        ts(300),
        ts(10),
      )
      const ultimo = bd.precos.filter((p) => p.artigo_id === gemeo.id).sort((a, b) => (a.data_preco < b.data_preco ? 1 : -1))[0]
      datar(
        inserirLinha('precos', {
          artigo_id: o.id,
          valor: arred((ultimo?.valor ?? 1000) * (1.01 + r() * 0.04), 0),
          fonte: 'odoo_compra',
          fornecedor_id: ultimo?.fornecedor_id ?? null,
          data_preco: diasAtras(3 + Math.floor(r() * 25)),
          referencia: `PO/2026/${String(4000 + Math.floor(r() * 500)).padStart(5, '0')}`,
          confirmado: true,
          criado_por: null,
        }),
        ts(5),
      )
      const lig = datar(inserirLinha('ligacoes_propostas', { artigo_id: gemeo.id, artigo_odoo_id: o.id, confianca, estado }), ts(20), ts(estado === 'proposta' ? 20 : 12))
      if (estado === 'confirmada') {
        for (const p of bd.precos.filter((x) => x.artigo_id === o.id)) p.artigo_id = gemeo.id
        gemeo.odoo_product_id = idOdoo
        gemeo.odoo_nome = nomeOdoo
        o.ativo = false
        o.fundido_em = gemeo.id
      }
      void lig
    }
    for (const [codigo, nome, id, unidade] of SO_ODOO) {
      datar(
        inserirLinha('artigos', {
          codigo,
          descricao: nome,
          descricao_longa: null,
          unidade,
          tipo: 'material',
          origem: 'odoo',
          capitulo_id: null,
          codigo_bc3: null,
          odoo_product_id: id,
          odoo_nome: nome,
          unidade_compra: null,
          fator_compra: null,
          ativo: true,
          fundido_em: null,
        }),
        ts(120),
      )
    }

    // Stock
    const armazens = ['Armazém de Viana', 'Estaleiro de Talatona', 'Armazém do Lobito']
    ARTIGOS.filter(([, , , tipo]) => tipo === 'material').forEach(([codigo, , unidade], i) => {
      if (i % 3 !== 0) return
      const a = art.get(codigo)!
      const base = unidade === 'kg' ? 400 : unidade === 'un' ? 60 : unidade === 'm' ? 80 : unidade === 'm2' ? 35 : 6
      armazens.forEach((armazem, j) => {
        if (r() < 0.45) return
        datar(inserirLinha('stock', { artigo_id: a.id, armazem, quantidade: Math.round(base * (0.3 + r() * 1.6) * (j === 2 ? 0.5 : 1)) }), ts(2))
      })
    })

    /* ───────── Composições ───────── */
    for (const [codigo, descricao, unidade, cap, aux] of COMPOSICOES) {
      datar(
        inserirLinha('composicoes', {
          codigo,
          descricao,
          descricao_longa: null,
          unidade,
          capitulo_id: caps.get(cap)?.id ?? null,
          origem: COMPOSICOES_MANUAIS.has(codigo) ? 'manual' : 'bc3',
          estado: 'confirmada',
          meios_auxiliares_pct: aux,
          justificacao: null,
          confirmado_por: luzia.id,
          confirmado_em: ts(360),
          atualizado_por: COMPOSICOES_MANUAIS.has(codigo) ? nelson.id : null,
        }),
        ts(372),
        ts(COMPOSICOES_MANUAIS.has(codigo) ? 60 : 372),
      )
    }
    for (const [codigo, , , , , linhas] of COMPOSICOES) {
      const comp = bd.composicoes.find((c) => c.codigo === codigo)!
      linhas.forEach(([ref, rend], i) => {
        const sub = ref.startsWith('@') ? bd.composicoes.find((c) => c.codigo === ref.slice(1)) : undefined
        inserirLinha('composicao_linhas', {
          composicao_id: comp.id,
          artigo_id: sub ? null : (art.get(ref)?.id ?? null),
          subcomposicao_id: sub?.id ?? null,
          rendimento: rend,
          ordem: i + 1,
        })
      })
    }

    /* ───────── Projetos ───────── */
    let seqTarefa = 0
    const registarTarefa = (
      tipo: TipoTarefa,
      projetoId: Uuid | null,
      mensagem: string,
      dias: number,
      estado: EstadoTarefa = 'concluida',
      por: Uuid = luzia.id,
      extra: Partial<{ resultado: Record<string, unknown>; parametros: Record<string, unknown>; total: number; erro: string }> = {},
    ) => {
      seqTarefa++
      const t = inserirLinha('tarefas', {
        projeto_id: projetoId,
        tipo,
        estado,
        progresso_atual: extra.total ?? 5,
        progresso_total: extra.total ?? 5,
        mensagem,
        erro: extra.erro ?? null,
        parametros: extra.parametros ?? null,
        resultado: extra.resultado ?? null,
        criado_por: por,
        terminado_em: ts(dias, 11, seqTarefa % 50),
      })
      return datar(t, ts(dias, 11, seqTarefa % 50))
    }

    const novoProjeto = (p: Pick<Projeto, 'nome' | 'cliente_nome' | 'cliente_contacto' | 'tipo' | 'data_inicio' | 'notas'>, codigo: string, dias: number, por: Uuid) =>
      datar(
        inserirLinha('projetos', { ...p, codigo, estado: 'rascunho', horas_dia: 8, criado_por: por }),
        ts(dias, 9),
      )

    const enviarPlantas = (projeto: Projeto, nome: string, n: number, dias: number, por: Uuid) => {
      const fid = uid()
      const f = datar(
        inserirLinha('ficheiros', {
          id: fid,
          projeto_id: projeto.id,
          nome,
          tipo: 'planta',
          caminho: `${projeto.id}/${fid}/original.pdf`,
          caminho_csv: null,
          tamanho: Math.round(n * 214_000 + r() * 90_000),
          n_folhas: n,
          criado_por: por,
        }),
        ts(dias, 10),
      )
      for (let i = 1; i <= n; i++) {
        inserirLinha('ficheiro_folhas', {
          ficheiro_id: fid,
          numero: i,
          caminho: `${projeto.id}/${fid}/folha-${i}.pdf`,
          tipo_folha: null,
          estado: 'pendente',
          erro: null,
        })
      }
      return f
    }

    const quantificarTudo = (projeto: Projeto, ficheiroId: Uuid, dias: number, falhar?: number) => {
      const folhas = bd.ficheiro_folhas.filter((x) => x.ficheiro_id === ficheiroId).sort((a, b) => a.numero - b.numero)
      let n = 0
      const t = registarTarefa(
        'quantificar_plantas',
        projeto.id,
        '',
        dias,
        falhar ? 'concluida_com_erros' : 'concluida',
        luzia.id,
        { total: folhas.length, parametros: { ficheiro_ids: [ficheiroId] } },
      )
      folhas.forEach((fo, i) => {
        const erro = fo.numero === falhar
        inserirLinha('tarefa_passos', {
          tarefa_id: t.id,
          ordem: i + 1,
          descricao: `Folha ${fo.numero}`,
          folha_id: fo.id,
          estado: erro ? 'erro' : 'concluido',
          erro: erro ? `Não foi possível ler a escala da folha ${fo.numero}.` : null,
          tentativas: 1,
        })
        fo.tipo_folha = tipoDaFolha(fo.numero)
        if (erro) {
          fo.estado = 'erro'
          fo.erro = `Não foi possível ler a escala da folha ${fo.numero}.`
        } else {
          fo.estado = 'processada'
          n += quantificarFolha(projeto.id, ficheiroId, fo.id, fo.numero).length
        }
      })
      t.mensagem = falhar ? `${n} linhas novas no mapa. 1 folha falhou: pode repetir.` : `Quantificação concluída. ${n} linhas novas no mapa.`
      t.resultado = { linhas: n, ...(falhar && { erros: 1 }) }
      for (const l of bd.mapa_linhas.filter((x) => x.projeto_id === projeto.id)) datar(l, ts(dias, 11))
      projeto.estado = 'quantificacao'
    }

    const prepararParaOrcamento = (projeto: Projeto, removerOutros: boolean) => {
      for (const l of bd.mapa_linhas.filter((x) => x.projeto_id === projeto.id)) {
        if (removerOutros && porId('capitulos', l.capitulo_id)?.codigo === '99') {
          bd.mapa_linhas.splice(bd.mapa_linhas.indexOf(l), 1)
          continue
        }
        if (l.quantidade === null) {
          l.quantidade = arred(4 + r() * 20, 2)
          l.calculo = 'Medido em obra pela equipa'
          l.motivo = null
        }
        l.estado = 'confirmada'
      }
      definirBd(bd)
    }

    const confirmarPropostasIa = (orcamentoId: Uuid) => {
      const comps = new Set(bd.orcamento_linhas.filter((l) => l.orcamento_id === orcamentoId).map((l) => l.composicao_id))
      for (const c of bd.composicoes) {
        if (comps.has(c.id) && c.origem === 'ia' && c.estado === 'por_confirmar') {
          c.estado = 'confirmada'
          c.confirmado_por = luzia.id
          c.confirmado_em = ts(12)
        }
      }
    }

    /* P1 · Moradia T4 em Talatona: proposta emitida, com cronograma e compras */
    const p1 = novoProjeto(
      {
        nome: 'Moradia T4 em Talatona',
        cliente_nome: 'Família Ndombele',
        cliente_contacto: '+244 923 556 104 · familia.ndombele@correio.demo',
        tipo: 'obra',
        data_inicio: somarDias(hoje(), 46),
        notas: 'Moradia de dois pisos com cave parcial. Cliente pediu alternativa de pavimento flutuante nos quartos.',
      },
      'PC-2026-014',
      41,
      luzia.id,
    )
    const f1 = enviarPlantas(p1, 'Projeto de execução, Moradia T4.pdf', 12, 40, luzia.id)
    quantificarTudo(p1, f1.id, 39)
    prepararParaOrcamento(p1, true)
    let o1 = orcamentar(p1.id, luzia.id).orcamento
    confirmarPropostasIa(o1.id)
    o1 = orcamentar(p1.id, luzia.id).orcamento
    const oc1 = bd.orcamento_capitulos.filter((c) => c.orcamento_id === o1.id)
    const capEst = oc1.find((c) => porId('capitulos', c.capitulo_id)?.codigo === '01')
    if (capEst) capEst.oculto_cliente = true
    const capBa = oc1.find((c) => porId('capitulos', c.capitulo_id)?.codigo === '03')
    if (capBa) capBa.margem_pct = 18
    recomputarTotais(o1.id)
    registarTarefa('orcamentar', p1.id, 'Orçamento calculado. 3 composições foram propostas pela IA.', 14, 'concluida', luzia.id)
    emitir(o1.id, luzia.id)
    const e1 = porId('orcamentos', o1.id)!
    e1.emitido_em = ts(9, 16, 20)
    datar(e1, ts(14), ts(9))
    gerarCronograma(p1.id)
    registarTarefa('gerar_cronograma', p1.id, 'Cronograma gerado.', 8, 'concluida', nelson.id, { total: 3 })
    gerarCompras(p1.id)
    registarTarefa('gerar_compras', p1.id, 'Lista de compras gerada.', 8, 'concluida', nelson.id, { total: 3 })
    p1.estado = 'proposta_emitida'
    datar(p1, ts(41), ts(8))

    /* P6 · Armazém em Viana: duas versões emitidas, fechado */
    const p6 = novoProjeto(
      {
        nome: 'Armazém logístico em Viana',
        cliente_nome: 'Transportes Kwanza Sul, Lda.',
        cliente_contacto: '+244 912 604 338 · compras@kwanzasul.demo',
        tipo: 'obra',
        data_inicio: diasAtras(20),
        notas: 'Adjudicado na versão 2. Obra em curso.',
      },
      'PC-2026-009',
      96,
      nelson.id,
    )
    const f6 = enviarPlantas(p6, 'Armazém Viana, projeto de licenciamento.pdf', 10, 95, nelson.id)
    quantificarTudo(p6, f6.id, 94)
    prepararParaOrcamento(p6, true)
    let o6 = orcamentar(p6.id, nelson.id).orcamento
    confirmarPropostasIa(o6.id)
    o6 = orcamentar(p6.id, nelson.id).orcamento
    emitir(o6.id, nelson.id)
    datar(porId('orcamentos', o6.id)!, ts(80), ts(75)).emitido_em = ts(75, 15)
    const v2 = novaVersao(o6.id)
    v2.margem_pct = 19
    recomputarTotais(v2.id)
    emitir(v2.id, nelson.id)
    datar(porId('orcamentos', v2.id)!, ts(45), ts(40)).emitido_em = ts(40, 11)
    gerarCronograma(p6.id)
    gerarCompras(p6.id)
    p6.estado = 'fechado'
    datar(p6, ts(96), ts(18))

    /* P8 · Escola no Cazenga: v1 emitida, v2 em rascunho desatualizado */
    const p8 = novoProjeto(
      {
        nome: 'Escola primária no Cazenga, ampliação',
        cliente_nome: 'Fundação Horizonte Educativo',
        cliente_contacto: '+244 926 771 502 · projetos@horizonteeducativo.demo',
        tipo: 'obra',
        data_inicio: somarDias(hoje(), 75),
        notas: 'Ampliação com quatro salas de aula e instalações sanitárias.',
      },
      'PC-2026-011',
      62,
      domingas.id,
    )
    const f8 = enviarPlantas(p8, 'Ampliação escola Cazenga.pdf', 9, 61, domingas.id)
    quantificarTudo(p8, f8.id, 60)
    prepararParaOrcamento(p8, true)
    let o8 = orcamentar(p8.id, domingas.id).orcamento
    confirmarPropostasIa(o8.id)
    o8 = orcamentar(p8.id, domingas.id).orcamento
    emitir(o8.id, domingas.id)
    datar(porId('orcamentos', o8.id)!, ts(33), ts(30)).emitido_em = ts(30, 17)
    gerarCronograma(p8.id)
    gerarCompras(p8.id)
    const v8 = novaVersao(o8.id)
    datar(v8, ts(6), ts(6))
    p8.estado = 'proposta_emitida'
    datar(p8, ts(62), ts(5))

    /* ───────── Degradações de demonstração (depois dos emitidos) ───────── */
    for (const codigo of DEMO_SEM_PRECO) {
      const a = art.get(codigo)!
      bd.precos = bd.precos.filter((p) => p.artigo_id !== a.id)
    }
    for (const codigo of DEMO_POR_CONFIRMAR) {
      const a = art.get(codigo)!
      const antes = bd.precos.filter((p) => p.artigo_id === a.id).sort((x, y) => (x.data_preco < y.data_preco ? 1 : -1))[0]
      bd.precos = bd.precos.filter((p) => p.artigo_id !== a.id)
      datar(
        inserirLinha('precos', {
          artigo_id: a.id,
          valor: arred((antes?.valor ?? 1000) * 1.06, 0),
          fonte: 'proforma',
          fornecedor_id: antes?.fornecedor_id ?? null,
          data_preco: diasAtras(11),
          referencia: `Proforma ${2700 + Math.floor(r() * 200)}`,
          confirmado: false,
          criado_por: nelson.id,
        }),
        ts(11),
      )
    }
    for (const codigo of DEMO_PRECO_ANTIGO) {
      const a = art.get(codigo)!
      const limite = diasAtras(130)
      bd.precos = bd.precos.filter((p) => p.artigo_id !== a.id || p.data_preco < limite)
    }
    definirBd(bd)
    invalidarCachePrecos()

    // P8: alteração no mapa depois de criar a v2 deixa o rascunho desatualizado
    const capAlv = caps.get('04')!
    datar(
      inserirLinha('mapa_linhas', {
        projeto_id: p8.id,
        capitulo_id: capAlv.id,
        ordem: 99,
        codigo: 'ALV.003',
        descricao: 'Alvenaria de blocos de cimento 10×20×40 em divisórias',
        unidade: 'm2',
        quantidade: 46.8,
        origem_tipo: 'manual',
        ficheiro_id: null,
        folha_id: null,
        calculo: null,
        estado: 'por_confirmar',
        e_estimativa: false,
        motivo: null,
        composicao_id: bd.composicoes.find((c) => c.codigo === 'ALV.003')?.id ?? null,
      }),
      ts(5),
    )
    marcarRascunhoDesatualizado(p8.id)

    /* P2 · Escritórios Kinaxixi: em orçamentação, rascunho com alertas */
    const p2 = novoProjeto(
      {
        nome: 'Escritórios Kinaxixi, piso 3',
        cliente_nome: 'Kianda Capital, S.A.',
        cliente_contacto: '+244 935 220 871 · facilities@kiandacapital.demo',
        tipo: 'obra',
        data_inicio: somarDias(hoje(), 30),
        notas: 'Fit-out de escritórios em open space com duas salas de reunião.',
      },
      'PC-2026-017',
      23,
      nelson.id,
    )
    const f2 = enviarPlantas(p2, 'Kinaxixi piso 3, arquitetura e especialidades.pdf', 8, 22, nelson.id)
    quantificarTudo(p2, f2.id, 21)
    // Itens próprios de escritório, sem composição no banco: a IA vai propor (ficam por confirmar).
    const extrasP2: [string, string, string, number][] = [
      ['04', 'Divisória em vidro temperado com perfil de alumínio', 'm2', 64.2],
      ['06', 'Pavimento técnico elevado com placas de 60×60', 'm2', 412.5],
      ['09', 'Calha técnica de pavimento para postos de trabalho', 'm', 96.4],
      ['05', 'Teto acústico em placas minerais 60×60', 'm2', 388.75],
    ]
    for (const [cap, descricao, unidade, quantidade] of extrasP2) {
      datar(
        inserirLinha('mapa_linhas', {
          projeto_id: p2.id,
          capitulo_id: caps.get(cap)!.id,
          ordem: 80,
          codigo: null,
          descricao,
          unidade,
          quantidade,
          origem_tipo: 'excel',
          ficheiro_id: null,
          folha_id: null,
          calculo: null,
          estado: 'confirmada',
          e_estimativa: false,
          motivo: null,
          composicao_id: null,
        }),
        ts(20),
      )
    }
    prepararParaOrcamento(p2, false)
    orcamentar(p2.id, nelson.id)
    registarTarefa('orcamentar', p2.id, 'Orçamento calculado. 4 composições foram propostas pela IA. 1 linha ficou sem composição.', 2, 'concluida', nelson.id)
    gerarCronograma(p2.id)
    registarTarefa('gerar_cronograma', p2.id, 'Cronograma gerado a partir do rascunho.', 2, 'concluida', nelson.id, { total: 3 })
    p2.estado = 'orcamento'
    datar(p2, ts(23), ts(2))

    /* P3 · Apartamento no Miramar: quantificação com folha falhada */
    const p3 = novoProjeto(
      {
        nome: 'Remodelação de apartamento no Miramar',
        cliente_nome: 'Isabel Mendonça',
        cliente_contacto: '+244 924 019 663 · isabel.mendonca@correio.demo',
        tipo: 'obra',
        data_inicio: null,
        notas: 'Remodelação total de T3 no 7.º andar. Acesso de cargas só pelo elevador de serviço.',
      },
      'PC-2026-019',
      9,
      luzia.id,
    )
    const f3 = enviarPlantas(p3, 'Miramar T3, levantamento e proposta.pdf', 6, 8, luzia.id)
    quantificarTudo(p3, f3.id, 1, 4)
    const linhasP3 = bd.mapa_linhas.filter((l) => l.projeto_id === p3.id && l.quantidade !== null)
    linhasP3.slice(0, 6).forEach((l) => (l.estado = 'confirmada'))
    datar(
      inserirLinha('mapa_linhas', {
        projeto_id: p3.id,
        capitulo_id: caps.get('01')!.id,
        ordem: 50,
        codigo: null,
        descricao: 'Proteção de elevador e zonas comuns durante a obra',
        unidade: 'vg',
        quantidade: 1,
        origem_tipo: 'manual',
        ficheiro_id: null,
        folha_id: null,
        calculo: null,
        estado: 'por_confirmar',
        e_estimativa: false,
        motivo: null,
        composicao_id: null,
      }),
      ts(1, 15),
    )
    datar(p3, ts(9), ts(1))

    /* P4 · Cozinha e roupeiros: listagem do Promob */
    const p4 = novoProjeto(
      {
        nome: 'Cozinha e roupeiros, Condomínio Jardim do Éden',
        cliente_nome: 'Nuno Cardoso',
        cliente_contacto: '+244 931 448 270',
        tipo: 'mobiliario',
        data_inicio: somarDias(hoje(), 21),
        notas: 'Cozinha em L com ilha. Roupeiros em dois quartos.',
      },
      'PC-2026-021',
      6,
      domingas.id,
    )
    const fid4 = uid()
    datar(
      inserirLinha('ficheiros', {
        id: fid4,
        projeto_id: p4.id,
        nome: 'Listagem Promob, Jardim do Éden.csv',
        tipo: 'listagem_promob',
        caminho: `${p4.id}/${fid4}/original.csv`,
        caminho_csv: `${p4.id}/${fid4}/listagem.csv`,
        tamanho: 1840,
        n_folhas: null,
        criado_por: domingas.id,
      }),
      ts(5),
    )
    const csv = [
      'Item;Descrição;Largura;Altura;Profundidade;Qtd;Un',
      '1;Módulo base de cozinha 600 mm;600;720;560;5;un',
      '2;Módulo superior de cozinha 800 mm;800;720;350;4;un',
      '3;Coluna de forno 600 mm;600;2160;560;1;un',
      '4;Bancada em quartzo compacto 20 mm;3200;20;620;3,2;m',
      '5;Módulo de três gavetas 600 mm;600;720;560;2;un',
      '6;Roupeiro de portas de correr com 2400 mm;2400;2500;600;2;un',
      '7;Módulo interior de roupeiro com gavetas;900;800;550;3;un',
      '8;Móvel de lavatório suspenso 800 mm;800;500;460;2;un',
      '9;Espelho com iluminação LED;800;700;30;;un',
    ].join('\n')
    quantificarPromobCsv(p4.id, fid4, csv)
    registarTarefa('quantificar_promob', p4.id, 'Quantificação concluída. 9 linhas novas no mapa.', 4, 'concluida', domingas.id, {
      total: 3,
      parametros: { ficheiro_ids: [fid4] },
    })
    p4.estado = 'quantificacao'
    datar(p4, ts(6), ts(4))

    /* P5 · Lounge do hotel: estimativa a partir de imagem */
    const p5 = novoProjeto(
      {
        nome: 'Lounge do Hotel Baía Azul',
        cliente_nome: 'Hotel Baía Azul, Lda.',
        cliente_contacto: '+244 922 310 845 · direcao@hotelbaiaazul.demo',
        tipo: 'mobiliario',
        data_inicio: null,
        notas: 'Estimativa rápida para reunião com a direção. Aguarda levantamento em obra.',
      },
      'PC-2026-022',
      3,
      luzia.id,
    )
    const fid5 = uid()
    datar(
      inserirLinha('ficheiros', {
        id: fid5,
        projeto_id: p5.id,
        nome: 'Esboço do lounge com medidas.png',
        tipo: 'imagem',
        caminho: `${p5.id}/${fid5}/original.png`,
        caminho_csv: null,
        tamanho: 412_330,
        n_folhas: null,
        criado_por: luzia.id,
      }),
      ts(3),
    )
    quantificarImagem(p5.id, fid5, fid5)
    registarTarefa('quantificar_imagem', p5.id, 'Linhas de estimativa no mapa. Use a listagem do Promob para o orçamento final.', 3, 'concluida', luzia.id, {
      total: 3,
      parametros: { ficheiro_ids: [fid5] },
    })
    p5.estado = 'quantificacao'
    datar(p5, ts(3), ts(3))

    /* P7 · Clínica: rascunho sem ficheiros */
    const p7 = novoProjeto(
      {
        nome: 'Clínica dentária no Bairro Azul',
        cliente_nome: 'Clínica Sorriso Atlântico',
        cliente_contacto: '+244 913 870 226',
        tipo: 'obra',
        data_inicio: null,
        notas: 'Aguarda plantas do arquiteto.',
      },
      'PC-2026-023',
      0,
      nelson.id,
    )
    datar(p7, ts(0, 9, 40))

    /* ───────── Tarefas globais e sincronizações ───────── */
    registarTarefa('importar_bc3', null, 'Banco de preços importado. 1 310 preços novos.', 45, 'concluida', luzia.id, {
      parametros: { caminho: 'bc3/2026-10-12-0930.bc3' },
      resultado: { materiais: 1243, mao_de_obra: 87, composicoes: 512, precos_novos: 1310, erros: [] },
    })
    registarTarefa('importar_bc3', null, 'Linha 3412: código de composição repetido (ALV.001). Nada foi importado.', 46, 'erro', luzia.id, {
      parametros: { caminho: 'bc3/2026-10-11-1702.bc3' },
      erro: 'Linha 3412: código de composição repetido (ALV.001). Nada foi importado.',
      resultado: { erros: ['Linha 3412: código de composição repetido (ALV.001). Nada foi importado.'] },
      total: 2,
    })
    registarTarefa('ligar_artigos', null, '18 ligações propostas.', 20, 'concluida', luzia.id, { total: 3 })
    for (let d = 7; d >= 1; d--) {
      const falhou = d === 3
      const t = registarTarefa(
        'sincronizar_odoo',
        null,
        falhou ? 'Tempo de ligação ao Odoo esgotado.' : 'Sincronização concluída.',
        d,
        falhou ? 'erro' : 'concluida',
        luzia.id,
        falhou ? { erro: 'Tempo de ligação ao Odoo esgotado.', total: 5 } : {},
      )
      t.criado_em = ts(d, 6, 0)
      t.terminado_em = ts(d, 6, falhou ? 2 : 4)
      datar(
        inserirLinha('sincronizacoes', {
          tarefa_id: t.id,
          inicio: ts(d, 6, 0),
          fim: ts(d, 6, falhou ? 2 : 4),
          estado: falhou ? 'erro' : 'concluida',
          n_artigos: falhou ? 0 : 1474 + (7 - d) * 2,
          n_precos: falhou ? 0 : 12 + Math.floor(r() * 30),
          n_fornecedores: falhou ? 0 : 64,
          n_stock: falhou ? 0 : 720 + Math.floor(r() * 20),
          erro: falhou ? 'Tempo de ligação ao Odoo esgotado.' : null,
        }),
        ts(d, 6, 0),
      )
    }
  })
  invalidarCachePrecos()
  return bd
}
