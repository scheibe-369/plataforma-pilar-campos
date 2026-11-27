import { useMemo, useState } from 'react'
import { ArrowRightIcon, FileTextIcon, InfoIcon, MicrosoftExcelLogoIcon, PrinterIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useOrcamentosDoProjeto, useProjetoAtual } from '@/modules/projetos'
import { useDefinicoes } from '@/modules/referencias'
import { toastErro } from '@/shared/lib/erros'
import { formatData } from '@/shared/lib/format'
import { descarregarBlob, gerarExcel } from '@/shared/lib/pilar-utils'
import { Erro, Vazio } from '@/shared/ui/Estados'
import { Aviso, Cartao } from '@/shared/ui/Layout'
import { useGuardarPropostaExcel, useLogotipo, usePropostaCliente, useSubtotaisCapitulos } from '../api'
import { FolhaProposta } from '../components/FolhaProposta'
import { HistoricoPropostas } from '../components/HistoricoPropostas'
import { agruparPorCapitulo, nomeFicheiro, separadorExcel } from '../utils/dados'

/** T8 · Proposta: o que o cliente vai receber, e exportação em PDF e Excel. */
export function PropostaPage() {
  const projeto = useProjetoAtual()
  const orcs = useOrcamentosDoProjeto(projeto.id)
  const definicoes = useDefinicoes()
  const logotipo = useLogotipo(definicoes.data?.logotipo_caminho)
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null)
  const [soTotais, setSoTotais] = useState(false)
  const guardarExcel = useGuardarPropostaExcel()
  const [aExportar, setAExportar] = useState(false)

  const emitidos = useMemo(() => (orcs.data ?? []).filter((o) => o.estado === 'emitido'), [orcs.data])
  const rascunho = orcs.data?.find((o) => o.estado === 'rascunho')
  const orc = emitidos.find((o) => o.id === selecionadoId) ?? emitidos[0] ?? rascunho
  const eRascunho = orc?.estado === 'rascunho'

  const linhas = usePropostaCliente(orc?.id)
  const subtotais = useSubtotaisCapitulos(orc?.id)
  const capitulos = useMemo(() => (linhas.data && subtotais.data ? agruparPorCapitulo(linhas.data, subtotais.data) : []), [linhas.data, subtotais.data])

  if (orcs.isPending) {
    return (
      <div className="flex flex-col items-center gap-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-[900px] w-[794px] max-w-full" />
      </div>
    )
  }
  if (orcs.isError) return <Erro erro={orcs.error} aoTentar={() => void orcs.refetch()} />
  if (!orc) {
    return (
      <Cartao>
        <Vazio
          icone={<FileTextIcon />}
          titulo="Ainda não há orçamento"
          descricao="A proposta é a versão do cliente de um orçamento emitido. Orçamente primeiro."
          acoes={
            <Button asChild>
              <Link to={`/projetos/${projeto.id}/orcamento`}>
                Ir para o orçamento
                <ArrowRightIcon />
              </Link>
            </Button>
          }
        />
      </Cartao>
    )
  }

  async function exportarExcel() {
    if (!orc || eRascunho) return
    setAExportar(true)
    try {
      const blob = await gerarExcel([separadorExcel({ projeto, orc, definicoes: definicoes.data ?? null, capitulos, soTotais })])
      descarregarBlob(blob, nomeFicheiro(projeto, orc, soTotais))
      await guardarExcel.mutateAsync({ projetoId: projeto.id, orcamentoId: orc.id, ficheiro: blob, soTotais })
      toast.success('Excel exportado', { description: 'Ficou guardado no histórico desta proposta.' })
    } catch (e) {
      toastErro(e, 'Não foi possível exportar o Excel.')
    } finally {
      setAExportar(false)
    }
  }

  const aCarregar = linhas.isPending || subtotais.isPending || definicoes.isPending

  return (
    <div className="flex flex-col gap-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          {emitidos.length > 0 ? (
            <Select value={orc.id} onValueChange={setSelecionadoId}>
              <SelectTrigger className="w-[280px]" aria-label="Versão emitida">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {emitidos.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    Versão {o.versao}
                    <span className="text-muted-foreground"> · emitida {formatData(o.emitido_em)}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-sm text-muted-foreground">Rascunho, versão {orc.versao}</p>
          )}
          <div className="flex items-center gap-2">
            <Switch id="so-totais" checked={soTotais} onCheckedChange={setSoTotais} />
            <Label htmlFor="so-totais" className="cursor-pointer text-[13px] font-normal text-foreground">
              Mostrar só totais por capítulo
            </Label>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => window.print()} disabled={eRascunho || aCarregar}>
            <PrinterIcon />
            Exportar PDF
          </Button>
          <Button onClick={exportarExcel} disabled={eRascunho || aCarregar} loading={aExportar}>
            {!aExportar && <MicrosoftExcelLogoIcon />}
            Exportar Excel
          </Button>
        </div>
      </div>

      {eRascunho && (
        <Aviso
          tom="warn"
          className="no-print"
          icone={<InfoIcon weight="fill" />}
          acoes={
            <Button size="sm" variant="outline" asChild>
              <Link to={`/projetos/${projeto.id}/orcamento`}>Ir para o orçamento</Link>
            </Button>
          }
        >
          Ainda não há versão emitida. Esta pré-visualização é do rascunho e não pode ser exportada.
        </Aviso>
      )}

      {aCarregar ? (
        <Skeleton className="mx-auto h-[1000px] w-[794px] max-w-full" />
      ) : linhas.isError ? (
        <Erro erro={linhas.error} aoTentar={() => void linhas.refetch()} />
      ) : subtotais.isError ? (
        <Erro erro={subtotais.error} aoTentar={() => void subtotais.refetch()} />
      ) : (
        <div className="rounded-xl bg-muted/50 py-8 print:bg-transparent print:p-0">
          <FolhaProposta
            projeto={projeto}
            orc={orc}
            definicoes={definicoes.data ?? null}
            logotipoUrl={logotipo.data ?? null}
            logotipoACarregar={logotipo.isPending && !!definicoes.data?.logotipo_caminho}
            capitulos={capitulos}
            soTotais={soTotais}
            rascunho={eRascunho}
          />
        </div>
      )}

      <HistoricoPropostas projeto={projeto} emitidos={emitidos} />
    </div>
  )
}
