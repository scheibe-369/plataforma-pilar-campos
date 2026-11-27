import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { backend } from '@/shared/api'
import { useSessao } from '@/modules/auth'
import { TIPO_TAREFA } from '@/modules/referencias'
import { eTerminal } from '../api'

const DESTINO: Partial<Record<string, string>> = {
  quantificar_plantas: 'quantificacao',
  quantificar_promob: 'quantificacao',
  quantificar_imagem: 'quantificacao',
  orcamentar: 'orcamento',
  propor_composicao: 'orcamento',
  gerar_cronograma: 'cronograma',
  gerar_compras: 'compras',
}

/** Avisa quando uma tarefa iniciada por este utilizador termina, esteja onde estiver na plataforma. */
export function ObservadorTarefas() {
  const { sessao } = useSessao()
  const navegar = useNavigate()
  const avisadas = useRef(new Set<string>())

  useEffect(() => {
    if (!sessao) return
    return backend.subscrever('tarefas', null, ({ tipo, linha: t }) => {
      if (tipo !== 'UPDATE' || t.criado_por !== sessao.utilizador_id || !eTerminal(t.estado) || avisadas.current.has(t.id)) return
      avisadas.current.add(t.id)
      const destino = t.projeto_id && DESTINO[t.tipo] ? `/projetos/${t.projeto_id}/${DESTINO[t.tipo]}` : null
      const acao = destino && !location.pathname.startsWith(destino) ? { label: 'Ver', onClick: () => navegar(destino) } : undefined
      const opcoes = { description: t.erro ?? t.mensagem ?? undefined, action: acao, duration: 6000 }
      if (t.estado === 'concluida') toast.success(TIPO_TAREFA[t.tipo], opcoes)
      else if (t.estado === 'concluida_com_erros') toast.warning(`${TIPO_TAREFA[t.tipo]}: concluída com erros`, opcoes)
      else toast.error(`${TIPO_TAREFA[t.tipo]}: não concluída`, opcoes)
    })
  }, [sessao, navegar])

  return null
}
