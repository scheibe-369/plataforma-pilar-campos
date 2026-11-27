import type { CronogramaAtividade, Projeto } from '@/shared/api'
import { formatData, hojeLuanda } from '@/shared/lib/format'
import { descarregarBlob, gerarExcel, type Celula } from '@/shared/lib/pilar-utils'

/** Exportar Excel do cronograma (`gerarExcel` com a tabela, PRD T9). */
export async function exportarCronograma(projeto: Projeto, atividades: CronogramaAtividade[], provisorio: boolean) {
  const nomePor = new Map(atividades.map((a) => [a.id, `${a.ordem}. ${a.nome}`]))
  const linhas: Celula[][] = [
    [`Cronograma · ${projeto.codigo} · ${projeto.nome}`],
    [`Cliente: ${projeto.cliente_nome}`],
    [provisorio ? 'Cronograma provisório: não corresponde ao último orçamento emitido.' : `Exportado em ${formatData(hojeLuanda())}`],
    [],
    ['Ordem', 'Atividade', 'Horas de mão de obra', 'Pessoas na equipa', 'Duração (dias úteis)', 'Duração forçada', 'Depois de', 'Início', 'Fim'],
    ...atividades.map((a) => [
      a.ordem,
      a.nome,
      a.horas_mo,
      a.equipa,
      a.duracao_dias,
      a.duracao_forcada ? 'Sim' : 'Não',
      a.predecessoras.map((p) => nomePor.get(p) ?? '').filter(Boolean).join('; '),
      formatData(a.data_inicio),
      formatData(a.data_fim),
    ]),
  ]
  const blob = await gerarExcel([{ nome: 'Cronograma', linhas, larguras: [8, 42, 18, 16, 18, 15, 40, 12, 12] }])
  descarregarBlob(blob, `Cronograma ${projeto.codigo}.xlsx`)
}
