import { ErroBackend } from '@/shared/api/contract'
import type { Sessao } from '@/shared/api/backend'
import { bd } from './db'

/** Autenticação de demonstração (substitui o Supabase Auth). */

const CHAVE_SESSAO = 'pilar-demo-sessao'
const CHAVE_SENHAS = 'pilar-demo-palavras-passe'

export const PALAVRA_PASSE_DEMO = 'pilarcampos'
export const EMAIL_DEMO = 'luzia.kiala@pilarcampos.demo'

const ouvintes = new Set<(s: Sessao | null) => void>()

function lerJson<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem(chave)
    return v ? (JSON.parse(v) as T) : padrao
  } catch {
    return padrao
  }
}

function gravarJson(chave: string, v: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(v))
  } catch {
    /* ignora */
  }
}

let sessaoAtual: Sessao | null = lerJson<Sessao | null>(CHAVE_SESSAO, null)

function definirSessao(s: Sessao | null) {
  sessaoAtual = s
  if (s) gravarJson(CHAVE_SESSAO, s)
  else
    try {
      localStorage.removeItem(CHAVE_SESSAO)
    } catch {
      /* ignora */
    }
  ouvintes.forEach((o) => o(s))
}

export function utilizadorAtualId(): string | null {
  return sessaoAtual?.utilizador_id ?? null
}

export async function sessao(): Promise<Sessao | null> {
  if (!sessaoAtual) return null
  const u = bd.utilizadores.find((x) => x.id === sessaoAtual!.utilizador_id && x.ativo)
  if (!u) {
    definirSessao(null)
    return null
  }
  return sessaoAtual
}

export async function entrar(email: string, palavraPasse: string): Promise<Sessao> {
  const u = bd.utilizadores.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
  const senhas = lerJson<Record<string, string>>(CHAVE_SENHAS, {})
  const esperada = u ? (senhas[u.id] ?? PALAVRA_PASSE_DEMO) : null
  if (!u || palavraPasse !== esperada) throw new ErroBackend('credenciais_invalidas', 'E-mail ou palavra-passe incorretos.')
  if (!u.ativo) throw new ErroBackend('utilizador_inativo', 'Este utilizador está desativado. Fale com um administrador.')
  const s: Sessao = { utilizador_id: u.id, email: u.email, nome: u.nome }
  definirSessao(s)
  return s
}

export async function sair() {
  definirSessao(null)
}

export async function recuperarPalavraPasse(_email: string) {
  // O Supabase envia sempre a mesma resposta, exista ou não o e-mail (não revela contas).
}

export async function definirPalavraPasse(palavraPasse: string): Promise<Sessao> {
  if (palavraPasse.length < 8) throw new ErroBackend('palavra_passe_curta', 'A palavra-passe tem de ter pelo menos 8 caracteres.')
  // Na demonstração, o link do e-mail inicia sessão como o utilizador de demonstração.
  const u = sessaoAtual ? bd.utilizadores.find((x) => x.id === sessaoAtual!.utilizador_id) : bd.utilizadores.find((x) => x.email === EMAIL_DEMO)
  if (!u) throw new ErroBackend('link_invalido', 'O link expirou ou já foi usado. Peça um novo e-mail.')
  const senhas = lerJson<Record<string, string>>(CHAVE_SENHAS, {})
  senhas[u.id] = palavraPasse
  gravarJson(CHAVE_SENHAS, senhas)
  const s: Sessao = { utilizador_id: u.id, email: u.email, nome: u.nome }
  definirSessao(s)
  return s
}

export function aoMudar(cb: (s: Sessao | null) => void): () => void {
  ouvintes.add(cb)
  return () => ouvintes.delete(cb)
}
