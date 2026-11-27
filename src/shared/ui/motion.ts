import type { Transition, Variants } from 'motion/react'

/**
 * Vocabulário de movimento da plataforma. Cada animação tem um motivo:
 * entrada de conteúdo (hierarquia), resposta a uma ação (feedback) ou mudança de estado.
 */

export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1]

export const mola: Transition = { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }
export const molaSuave: Transition = { type: 'spring', stiffness: 260, damping: 30 }

export const entrada: Variants = {
  inicial: { opacity: 0, y: 8 },
  visivel: { opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE_OUT } },
}

/** Lista que entra em cascata (só as primeiras linhas, para não atrasar tabelas grandes). */
export const cascata: Variants = {
  inicial: {},
  visivel: { transition: { staggerChildren: 0.025, delayChildren: 0.04 } },
}

export const itemCascata: Variants = {
  inicial: { opacity: 0, y: 6 },
  visivel: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE_OUT } },
}
