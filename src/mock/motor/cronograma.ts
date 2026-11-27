import { ErroBackend, type CronogramaAtividade, type Uuid } from '@/shared/api/contract'
import { atualizarLinha, bd, eliminarLinhas, inserirLinha, porId } from '../db'
import { arred } from './composicoes'
import { hoje, proximoDiaUtil, somarDias, somarDiasUteis } from './datas'
import { emitidoMaisRecente, orcamentoDeReferencia } from './orcamento'

/** Fase de cada capítulo: capítulos na mesma fase correm em paralelo. */
const FASE_POR_CODIGO: Record<string, number> = {
  '01': 1,
  '02': 2,
  '03': 3,
  '04': 4,
  '07': 5,
  '09': 6,
  '10': 6,
  '08': 7,
  '05': 8,
  '06': 9,
  '11': 10,
  '12': 11,
  '99': 12,
  M1: 1,
  M2: 1,
  M3: 1,
  M4: 1,
  M5: 2,
}

function horasDia(projetoId: Uuid): number {
  return porId('projetos', projetoId)?.horas_dia ?? bd.definicoes[0]?.horas_dia ?? 8
}

export function atividadesDoProjeto(projetoId: Uuid): CronogramaAtividade[] {
  return bd.cronograma_atividades.filter((a) => a.projeto_id === projetoId).sort((a, b) => a.ordem - b.ordem)
}

export function gerarCronograma(projetoId: Uuid) {
  const orc = orcamentoDeReferencia(projetoId)
  if (!orc) throw new ErroBackend('sem_orcamento', 'Ainda não há orçamento neste projeto. Orçamente antes de gerar o cronograma.')
  const antigas = new Set(atividadesDoProjeto(projetoId).map((a) => a.id))
  eliminarLinhas('cronograma_atividade_linhas', (l) => antigas.has(l.atividade_id))
  eliminarLinhas('cronograma_atividades', (a) => a.projeto_id === projetoId)

  const linhas = bd.orcamento_linhas.filter((l) => l.orcamento_id === orc.id)
  const porCapitulo = new Map<Uuid, typeof linhas>()
  for (const l of linhas) {
    const g = porCapitulo.get(l.capitulo_id) ?? []
    g.push(l)
    porCapitulo.set(l.capitulo_id, g)
  }
  const capitulos = [...porCapitulo.keys()]
    .map((id) => porId('capitulos', id)!)
    .filter(Boolean)
    .sort((a, b) => a.ordem - b.ordem)

  const hd = horasDia(projetoId)
  const provisorio = orc.estado !== 'emitido' || emitidoMaisRecente(projetoId)?.id !== orc.id
  const criadas: { id: Uuid; fase: number }[] = []
  capitulos.forEach((cap, i) => {
    const doCap = porCapitulo.get(cap.id)!
    const horas = arred(doCap.reduce((s, l) => s + l.horas_mo, 0), 1)
    const equipa = Math.min(8, Math.max(2, Math.ceil(horas / (hd * 12))))
    const fase = FASE_POR_CODIGO[cap.codigo] ?? 50 + cap.ordem
    const anteriores = criadas.filter((c) => c.fase < fase)
    const faseAnterior = anteriores.length ? Math.max(...anteriores.map((c) => c.fase)) : null
    const at = inserirLinha('cronograma_atividades', {
      projeto_id: projetoId,
      orcamento_id: orc.id,
      ordem: i + 1,
      nome: cap.nome,
      horas_mo: horas,
      equipa,
      duracao_dias: 1,
      duracao_forcada: false,
      predecessoras: faseAnterior === null ? [] : criadas.filter((c) => c.fase === faseAnterior).map((c) => c.id),
      data_inicio: null,
      data_fim: null,
      provisorio,
    })
    criadas.push({ id: at.id, fase })
    doCap.forEach((l) => inserirLinha('cronograma_atividade_linhas', { atividade_id: at.id, orcamento_linha_id: l.id }))
  })
  recalcularCronograma(projetoId)
}

/** Recalcula durações e datas (dias úteis) e as datas limite das compras. */
export function recalcularCronograma(projetoId: Uuid) {
  const proj = porId('projetos', projetoId)
  if (!proj) return
  const hd = horasDia(projetoId)
  const inicioProjeto = proximoDiaUtil(proj.data_inicio ?? hoje())
  const ativs = atividadesDoProjeto(projetoId)
  const porIdAtiv = new Map(ativs.map((a) => [a.id, a]))
  const fim = new Map<Uuid, string>()
  const visitando = new Set<Uuid>()

  const calcular = (a: CronogramaAtividade): string => {
    const ja = fim.get(a.id)
    if (ja) return ja
    if (visitando.has(a.id)) return inicioProjeto // ciclo: ignora a precedência circular
    visitando.add(a.id)
    const duracao = a.duracao_forcada ? Math.max(1, a.duracao_dias) : Math.max(1, Math.ceil(a.horas_mo / (Math.max(1, a.equipa) * hd)))
    let inicio = inicioProjeto
    for (const p of a.predecessoras) {
      const pa = porIdAtiv.get(p)
      if (!pa) continue
      const fp = calcular(pa)
      const candidato = somarDiasUteis(fp, 1)
      if (candidato > inicio) inicio = candidato
    }
    const f = somarDiasUteis(inicio, duracao - 1)
    a.duracao_dias = duracao
    a.data_inicio = inicio
    a.data_fim = f
    fim.set(a.id, f)
    visitando.delete(a.id)
    return f
  }
  ativs.forEach(calcular)
  ativs.forEach((a) =>
    atualizarLinha('cronograma_atividades', a.id, {
      duracao_dias: a.duracao_dias,
      data_inicio: a.data_inicio,
      data_fim: a.data_fim,
    }),
  )
  atualizarDatasLimiteCompras(projetoId)
}

export function atualizarDatasLimiteCompras(projetoId: Uuid) {
  for (const c of bd.compras_linhas.filter((x) => x.projeto_id === projetoId)) {
    const nova = dataLimite(c.atividade_id, c.fornecedor_id)
    if (nova !== c.data_limite) atualizarLinha('compras_linhas', c.id, { data_limite: nova })
  }
}

export function dataLimite(atividadeId: Uuid | null, fornecedorId: Uuid | null): string | null {
  const at = porId('cronograma_atividades', atividadeId)
  if (!at?.data_inicio) return null
  const prazo = porId('fornecedores', fornecedorId)?.prazo_entrega_dias ?? 7
  return somarDias(at.data_inicio, -prazo)
}
