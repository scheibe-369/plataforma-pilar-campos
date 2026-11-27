import type { Backend } from './backend'
import { iniciarMock, mockBackend } from '@/mock'

/**
 * Ponto único de troca do backend.
 * Hoje: dados de demonstração (decisão de 26/11/2026, o backend Supabase ainda não existe).
 * Amanhã: `export const backend: Backend = supabaseBackend` e `iniciarBackend` sem efeito.
 */
export const backend: Backend = mockBackend

/** Prepara o backend antes do primeiro render (no mock, carrega a base de demonstração). */
export const iniciarBackend: () => Promise<void> = iniciarMock

export * from './backend'
export * from './contract'
