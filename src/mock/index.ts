import type { Backend } from '@/shared/api/backend'
import { ErroBackend, type NomeRelacao, type NomeTabela, type NomeVista } from '@/shared/api/contract'
import * as auth from './auth'
import { aplicarConsulta } from './consulta'
import { atualizarLinha, bd, carregarBd, eliminarLinhas, inserirLinha, ouvir, porId, reporDemonstracao } from './db'
import { antesDeAtualizar, antesDeEliminar, antesDeInserir, depoisDeAtualizar, depoisDeInserir, edgeFunctions, rpcs } from './rpc'
import { semear } from './semente'
import * as storage from './storage'
import { linhasDaVista, VISTAS } from './vistas'

/**
 * Latência simulada, curta: o suficiente para os estados "a carregar" existirem, sem tornar a
 * demonstração lenta (com valores altos, cada ecrã somava vários pedidos em espera).
 */
function latencia(min = 40, max = 120) {
  return new Promise((r) => setTimeout(r, min + Math.random() * (max - min)))
}

function eVista(r: NomeRelacao): r is NomeVista {
  return (VISTAS as string[]).includes(r)
}

function copia<T>(v: T): T {
  return structuredClone(v)
}

function exigirSessao() {
  if (!auth.utilizadorAtualId()) throw new ErroBackend('sem_sessao', 'A sessão terminou. Inicie sessão de novo.')
}

export const mockBackend: Backend = {
  demonstracao: true,
  acessoDemonstracao: { email: auth.EMAIL_DEMO, palavraPasse: auth.PALAVRA_PASSE_DEMO },
  reporDemonstracao: () => reporDemonstracao(semear),

  auth: {
    sessao: auth.sessao,
    entrar: async (e, p) => {
      await latencia(350, 650)
      return auth.entrar(e, p)
    },
    sair: auth.sair,
    recuperarPalavraPasse: async (e) => {
      await latencia(400, 700)
      return auth.recuperarPalavraPasse(e)
    },
    definirPalavraPasse: async (p) => {
      await latencia(400, 700)
      return auth.definirPalavraPasse(p)
    },
    aoMudar: auth.aoMudar,
  },

  async selecionar(relacao, consulta) {
    await latencia()
    exigirSessao()
    const fonte = eVista(relacao) ? linhasDaVista(relacao) : bd[relacao as NomeTabela]
    const r = aplicarConsulta(fonte as unknown[], consulta)
    return { linhas: copia(r.linhas), total: r.total } as never
  },

  async obter(relacao, id) {
    await latencia(30, 90)
    exigirSessao()
    const linha = eVista(relacao)
      ? (linhasDaVista(relacao) as { id?: string; projeto_id?: string }[]).find((l) => l.id === id || l.projeto_id === id)
      : porId(relacao as NomeTabela, id)
    return (linha ? copia(linha) : null) as never
  },

  async inserir(tabela, valores) {
    await latencia()
    exigirSessao()
    const v = antesDeInserir(tabela, valores)
    const linha = inserirLinha(tabela, v)
    depoisDeInserir(tabela, linha)
    return copia(linha)
  },

  async atualizar(tabela, id, alteracoes) {
    await latencia(40, 110)
    exigirSessao()
    if (!porId(tabela, id)) throw new ErroBackend('nao_encontrado', 'O registo já não existe.')
    const alt = antesDeAtualizar(tabela, id, alteracoes)
    const linha = atualizarLinha(tabela, id, alt)!
    depoisDeAtualizar(tabela, linha, alt)
    return copia(linha)
  },

  async eliminar(tabela, id) {
    await latencia()
    exigirSessao()
    antesDeEliminar(tabela, id)
    eliminarLinhas(tabela, (r) => (r as { id: string }).id === id)
  },

  async rpc(funcao, params) {
    await latencia(90, 200)
    exigirSessao()
    const handler = rpcs[funcao] as (p: unknown) => unknown
    const r = await handler(params)
    return copia(r) as never
  },

  async invocar(funcao, corpo) {
    await latencia(300, 600)
    exigirSessao()
    const handler = edgeFunctions[funcao] as (b: unknown) => unknown
    return copia(handler(corpo)) as never
  },

  subscrever(tabela, filtro, cb) {
    return ouvir((e) => {
      if (e.tabela !== tabela) return
      const linha = e.linha as Record<string, unknown>
      if (filtro && linha[filtro.coluna] !== filtro.valor) return
      cb({ tipo: e.tipo, linha: copia(linha) } as never)
    })
  },

  storage: {
    enviar: storage.enviar,
    descarregar: storage.descarregar,
    urlAssinado: storage.urlAssinado,
    remover: storage.remover,
  },
}

/** Carrega (ou semeia) a base de demonstração antes do primeiro render. */
export function iniciarMock(): Promise<void> {
  return carregarBd(semear)
}

/** Repõe os dados de demonstração de origem. */
export function reporDadosDemonstracao(): Promise<void> {
  return reporDemonstracao(semear)
}

export { EMAIL_DEMO, PALAVRA_PASSE_DEMO } from './auth'
