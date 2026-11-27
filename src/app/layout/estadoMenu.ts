import { useSyncExternalStore } from 'react'

/**
 * Estado do menu lateral, partilhado entre o menu e a área de trabalho.
 * Ecrã largo (1280 px ou mais): o menu empurra o conteúdo e a escolha "recolhido" fica guardada.
 * Ecrã estreito (tablet): o menu é um trilho de ícones e, ao expandir, abre por cima do conteúdo.
 */

const CHAVE = 'pilar-menu-recolhido'
const LARGO = '(min-width: 1280px)'

export const LARGURA_MENU = { expandido: 244, recolhido: 72 }

function lerPreferencia(): boolean {
  try {
    return localStorage.getItem(CHAVE) === '1'
  } catch {
    return false
  }
}

let estado = { recolhido: lerPreferencia(), sobreposto: false }
const ouvintes = new Set<() => void>()

function definir(novo: Partial<typeof estado>) {
  estado = { ...estado, ...novo }
  ouvintes.forEach((o) => o())
}

function subscrever(cb: () => void) {
  ouvintes.add(cb)
  return () => {
    ouvintes.delete(cb)
  }
}

function subscreverEcra(cb: () => void) {
  const m = window.matchMedia(LARGO)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}

/** Recolhe ou expande (ecrã largo, escolha guardada) ou abre e fecha por cima (ecrã estreito). */
function alternar() {
  if (!window.matchMedia(LARGO).matches) return definir({ sobreposto: !estado.sobreposto })
  const recolhido = !estado.recolhido
  try {
    localStorage.setItem(CHAVE, recolhido ? '1' : '0')
  } catch {
    /* sem armazenamento: a escolha vale só nesta sessão */
  }
  definir({ recolhido })
}

function fecharSobreposto() {
  if (estado.sobreposto) definir({ sobreposto: false })
}

export function useMenuLateral() {
  const largo = useSyncExternalStore(subscreverEcra, () => window.matchMedia(LARGO).matches)
  const { recolhido, sobreposto } = useSyncExternalStore(subscrever, () => estado)

  return {
    expandido: largo ? !recolhido : sobreposto,
    /** Aberto por cima do conteúdo (só em ecrã estreito). */
    sobreposto: !largo && sobreposto,
    /** Largura que a área de trabalho tem de reservar. */
    reserva: largo && !recolhido ? LARGURA_MENU.expandido : LARGURA_MENU.recolhido,
    alternar,
    fecharSobreposto,
  }
}
