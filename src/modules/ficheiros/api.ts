import { useMutation, useQuery } from '@tanstack/react-query'
import { backend, type Ficheiro, type TipoFicheiro, type Uuid } from '@/shared/api'
import { dividirPdf, lerFolhaCalculo, paraCsv } from '@/shared/lib/pilar-utils'

/** T5 · Ficheiros: leitura, envio (Storage + registar_ficheiro) e eliminação. */

export const TAMANHO_MAX = 50 * 1024 * 1024

/** Formatos aceites por tipo (PRD T5: PDF, PNG, JPG, XLSX, CSV; texto do Promob). */
export const EXTENSOES: Record<TipoFicheiro, string[]> = {
  planta: ['pdf'],
  imagem: ['png', 'jpg', 'jpeg'],
  listagem_promob: ['xlsx', 'csv', 'txt'],
  mapa_excel: ['xlsx', 'csv'],
  outro: ['pdf', 'png', 'jpg', 'jpeg', 'xlsx', 'csv'],
}

export const TODAS_EXTENSOES = ['pdf', 'png', 'jpg', 'jpeg', 'xlsx', 'csv', 'txt']

export function aceitarDe(ext: string[]) {
  return ext.map((e) => `.${e}`).join(',')
}

export function extensao(nome: string) {
  return nome.split('.').pop()?.toLowerCase() ?? ''
}

export function useFicheiros(projetoId: Uuid) {
  return useQuery({
    queryKey: ['ficheiros', projetoId],
    queryFn: async () =>
      (await backend.selecionar('ficheiros', { filtros: [['projeto_id', 'eq', projetoId]], ordem: [{ coluna: 'criado_em', asc: false }] })).linhas,
  })
}

export function useFolhas(ficheiroId: Uuid | null | undefined) {
  return useQuery({
    queryKey: ['ficheiro_folhas', ficheiroId],
    queryFn: async () =>
      (await backend.selecionar('ficheiro_folhas', { filtros: [['ficheiro_id', 'eq', ficheiroId]], ordem: [{ coluna: 'numero' }] })).linhas,
    enabled: !!ficheiroId,
  })
}

/** Folhas de vários ficheiros (para mostrar "folha 4" na origem das linhas do mapa). */
export function useFolhasDoProjeto(projetoId: Uuid, ficheiroIds: Uuid[]) {
  return useQuery({
    queryKey: ['ficheiro_folhas', 'projeto', projetoId, ficheiroIds.join(',')],
    queryFn: async () =>
      (await backend.selecionar('ficheiro_folhas', { filtros: [['ficheiro_id', 'in', ficheiroIds]], ordem: [{ coluna: 'numero' }] })).linhas,
    enabled: ficheiroIds.length > 0,
  })
}

export function useEliminarFicheiro() {
  return useMutation({ mutationFn: (ficheiro_id: Uuid) => backend.rpc('eliminar_ficheiro', { ficheiro_id }) })
}

export async function descarregarFicheiro(caminho: string): Promise<Blob> {
  return backend.storage.descarregar('projetos', caminho)
}

export interface ProgressoEnvio {
  fase: 'a_preparar' | 'a_dividir' | 'a_converter' | 'a_enviar' | 'a_registar'
  atual: number
  total: number
  mensagem: string
}

/**
 * Envio de um ficheiro, na ordem do PRD (T5): o front gera o id, envia para o Storage
 * (`{projeto_id}/{ficheiro_id}/...`) e só no fim chama `registar_ficheiro`.
 * Plantas em PDF são divididas numa folha por PDF; listagens do Promob em Excel
 * são convertidas para CSV e enviadas junto do original.
 */
export async function enviarFicheiro(
  projetoId: Uuid,
  ficheiro: File,
  tipo: TipoFicheiro,
  aoProgredir: (p: ProgressoEnvio) => void,
): Promise<Ficheiro> {
  const id = crypto.randomUUID()
  const ext = extensao(ficheiro.name)
  const pasta = `${projetoId}/${id}`
  const caminho = `${pasta}/original.${ext}`
  let caminhoCsv: string | null = null
  let folhas: { numero: number; caminho: string }[] | null = null

  if (tipo === 'planta' && ext === 'pdf') {
    aoProgredir({ fase: 'a_dividir', atual: 0, total: 0, mensagem: 'A dividir o PDF em folhas' })
    const partes = await dividirPdf(ficheiro, (n, total) =>
      aoProgredir({ fase: 'a_dividir', atual: n, total, mensagem: `A dividir: folha ${n} de ${total}` }),
    )
    const total = partes.length + 1
    aoProgredir({ fase: 'a_enviar', atual: 0, total, mensagem: 'A enviar o original' })
    await backend.storage.enviar('projetos', caminho, ficheiro, (f) =>
      aoProgredir({ fase: 'a_enviar', atual: f, total, mensagem: 'A enviar o original' }),
    )
    folhas = []
    for (const p of partes) {
      const c = `${pasta}/folha-${p.numero}.pdf`
      aoProgredir({ fase: 'a_enviar', atual: p.numero, total, mensagem: `A enviar: folha ${p.numero} de ${partes.length}` })
      await backend.storage.enviar('projetos', c, p.ficheiro)
      folhas.push({ numero: p.numero, caminho: c })
    }
  } else {
    if (tipo === 'listagem_promob' && ext === 'xlsx') {
      aoProgredir({ fase: 'a_converter', atual: 0, total: 0, mensagem: 'A converter a listagem para CSV' })
      const { linhas } = await lerFolhaCalculo(ficheiro)
      caminhoCsv = `${pasta}/listagem.csv`
      await backend.storage.enviar('projetos', caminhoCsv, paraCsv(linhas))
    } else if (tipo === 'listagem_promob') {
      caminhoCsv = caminho
    }
    aoProgredir({ fase: 'a_enviar', atual: 0, total: 1, mensagem: `A enviar ${ficheiro.name}` })
    await backend.storage.enviar('projetos', caminho, ficheiro, (f) =>
      aoProgredir({ fase: 'a_enviar', atual: f, total: 1, mensagem: `A enviar ${ficheiro.name}` }),
    )
  }

  aoProgredir({ fase: 'a_registar', atual: 1, total: 1, mensagem: 'A registar o ficheiro' })
  return backend.rpc('registar_ficheiro', {
    id,
    projeto_id: projetoId,
    nome: ficheiro.name,
    tipo,
    caminho,
    caminho_csv: caminhoCsv,
    tamanho: ficheiro.size,
    folhas,
  })
}
