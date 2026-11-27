import { useState } from 'react'
import { motion } from 'motion/react'
import { DownloadSimpleIcon, MicrosoftExcelLogoIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useNomeUtilizador } from '@/modules/referencias'
import { backend, type Orcamento, type Projeto, type PropostaRegisto } from '@/shared/api'
import { toastErro } from '@/shared/lib/erros'
import { formatDataHora } from '@/shared/lib/format'
import { descarregarBlob } from '@/shared/lib/pilar-utils'
import { Erro, TabelaEsqueleto } from '@/shared/ui/Estados'
import { Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Tag } from '@/shared/ui/Tag'
import { useHistoricoPropostas } from '../api'

/** Histórico do que foi gerado em Excel (o PDF por impressão não fica guardado). */
export function HistoricoPropostas({ projeto, emitidos }: { projeto: Projeto; emitidos: Orcamento[] }) {
  const q = useHistoricoPropostas(emitidos.map((o) => o.id))
  const nome = useNomeUtilizador()
  const [aDescarregar, setADescarregar] = useState<string | null>(null)

  async function descarregar(p: PropostaRegisto) {
    const v = emitidos.find((o) => o.id === p.orcamento_id)?.versao
    setADescarregar(p.id)
    try {
      const blob = await backend.storage.descarregar('propostas', p.caminho)
      descarregarBlob(blob, `Proposta ${projeto.codigo} V${v ?? ''}${p.so_totais ? ' (totais)' : ''}.xlsx`)
    } catch (e) {
      toastErro(e)
    } finally {
      setADescarregar(null)
    }
  }

  return (
    <Cartao className="no-print">
      <CartaoCabecalho titulo="Histórico de exportações" descricao="Cada Excel exportado fica guardado aqui. O PDF sai pela impressão do navegador e não é guardado." />
      {emitidos.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Depois de emitir o orçamento, os Excel exportados aparecem aqui.</p>
      ) : q.isPending ? (
        <TabelaEsqueleto colunas={5} linhas={2} />
      ) : q.isError ? (
        <Erro erro={q.error} aoTentar={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <div className="flex items-center gap-3 px-5 py-6 text-sm text-muted-foreground">
          <MicrosoftExcelLogoIcon className="size-5 text-sage-700" />
          Ainda não foi exportado nenhum Excel desta proposta.
        </div>
      ) : (
        <ul className="divide-y">
          {q.data.map((p, i) => {
            const v = emitidos.find((o) => o.id === p.orcamento_id)?.versao
            return (
              <motion.li
                key={p.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03, ease: EASE_OUT }}
                className="flex items-center gap-4 px-5 py-3"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sage-100 text-sage-700">
                  <MicrosoftExcelLogoIcon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Proposta {projeto.codigo}, versão {v}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {formatDataHora(p.criado_em)}
                    {nome(p.criado_por) && ` · ${nome(p.criado_por)}`}
                  </p>
                </div>
                <Tag tom={p.so_totais ? 'outline' : 'sage'}>{p.so_totais ? 'Só totais' : 'Completa'}</Tag>
                <Button variant="outline" size="sm" onClick={() => descarregar(p)} loading={aDescarregar === p.id}>
                  {aDescarregar !== p.id && <DownloadSimpleIcon />}
                  Descarregar
                </Button>
              </motion.li>
            )
          })}
        </ul>
      )}
    </Cartao>
  )
}
