import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { DownloadSimpleIcon, EyeIcon, SparkleIcon, TrashIcon, UploadSimpleIcon } from '@phosphor-icons/react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useProjetoAtual } from '@/modules/projetos'
import { TIPO_FICHEIRO, useNomeUtilizador } from '@/modules/referencias'
import type { Ficheiro, TipoFicheiro } from '@/shared/api'
import { toastErro } from '@/shared/lib/erros'
import { formatData, formatDataHora, formatTamanho } from '@/shared/lib/format'
import { descarregarBlob } from '@/shared/lib/pilar-utils'
import { Confirmacao } from '@/shared/ui/Confirmacao'
import { Erro, TabelaEsqueleto } from '@/shared/ui/Estados'
import { Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Tag } from '@/shared/ui/Tag'
import { ZonaEnvio } from '@/shared/ui/ZonaEnvio'
import { aceitarDe, descarregarFicheiro, TAMANHO_MAX, TODAS_EXTENSOES, useEliminarFicheiro, useFicheiros } from '../api'
import { DialogoEnvio, palpiteTipo, type TipoEnvio } from '../components/DialogoEnvio'
import { IconeFicheiro } from '../components/IconeFicheiro'
import { VisualizadorFicheiro } from '../components/VisualizadorFicheiro'

const TIPOS_ENVIO: TipoEnvio[] = ['planta', 'imagem', 'listagem_promob', 'outro']

function BotaoIcone({ rotulo, onClick, children, perigo }: { rotulo: string; onClick: () => void; children: React.ReactNode; perigo?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={perigo ? 'ghost-danger' : 'ghost'}
          size="icon-sm"
          aria-label={rotulo}
          onClick={(e) => {
            e.stopPropagation()
            onClick()
          }}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{rotulo}</TooltipContent>
    </Tooltip>
  )
}

/** T5 · Ficheiros: enviar e consultar plantas, imagens, listagens e mapas. */
export function FicheirosPage() {
  const projeto = useProjetoAtual()
  const [params, setParams] = useSearchParams()
  const consulta = useFicheiros(projeto.id)
  const eliminar = useEliminarFicheiro()
  const nome = useNomeUtilizador()

  const tipoPadrao: TipoEnvio = projeto.tipo === 'obra' ? 'planta' : 'listagem_promob'
  const [envio, setEnvio] = useState<{ aberto: boolean; tipo: TipoEnvio; ficheiros: File[] }>({ aberto: false, tipo: tipoPadrao, ficheiros: [] })
  const [aVer, setAVer] = useState<Ficheiro | null>(null)
  const [aEliminar, setAEliminar] = useState<Ficheiro | null>(null)

  // `?enviar=<tipo>` abre o envio com o tipo já escolhido (vem do Novo projeto e do Resumo).
  useEffect(() => {
    const t = params.get('enviar') as TipoFicheiro | null
    if (!t) return
    setEnvio({ aberto: true, tipo: TIPOS_ENVIO.includes(t as TipoEnvio) ? (t as TipoEnvio) : tipoPadrao, ficheiros: [] })
    const p = new URLSearchParams(params)
    p.delete('enviar')
    setParams(p, { replace: true })
  }, [params, setParams, tipoPadrao])

  // Mantém o painel com os dados mais recentes (estado das folhas muda com a quantificação).
  const aVerAtual = useMemo(() => (aVer ? (consulta.data?.find((f) => f.id === aVer.id) ?? aVer) : null), [aVer, consulta.data])

  function abrirEnvio(ficheiros: File[] = []) {
    const tipo = ficheiros.length ? palpiteTipo(ficheiros[0].name, projeto) : tipoPadrao
    setEnvio({ aberto: true, tipo, ficheiros })
  }

  async function descarregar(f: Ficheiro) {
    try {
      descarregarBlob(await descarregarFicheiro(f.caminho), f.nome)
    } catch (e) {
      toastErro(e)
    }
  }

  const lista = consulta.data ?? []
  const temPlantasOuListagens = lista.some((f) => f.tipo !== 'outro' && f.tipo !== 'mapa_excel')

  return (
    <div className="flex flex-col gap-5">
      {consulta.isSuccess && lista.length > 0 && (
        <ZonaEnvio
          compacta
          multiplo
          aceitar={aceitarDe(TODAS_EXTENSOES)}
          extensoes={TODAS_EXTENSOES}
          tamanhoMax={TAMANHO_MAX}
          aoEscolher={abrirEnvio}
          aoRecusar={(m) => toast.error(m)}
          titulo="Arraste ficheiros para enviar"
          descricao="PDF, PNG, JPG, XLSX ou CSV, até 50 MB. A seguir escolhe o tipo."
        />
      )}

      <Cartao>
        <CartaoCabecalho
          titulo="Ficheiros do projeto"
          descricao="Plantas, imagens com medidas, listagens do Promob e mapas importados."
          acoes={
            <>
              {temPlantasOuListagens && (
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/projetos/${projeto.id}/quantificacao?quantificar=1`}>
                    <SparkleIcon /> Quantificar com IA
                  </Link>
                </Button>
              )}
              <Button size="sm" onClick={() => abrirEnvio()}>
                <UploadSimpleIcon /> Enviar ficheiros
              </Button>
            </>
          }
        />
        {consulta.isPending ? (
          <TabelaEsqueleto colunas={6} linhas={4} />
        ) : consulta.isError ? (
          <Erro erro={consulta.error} aoTentar={() => void consulta.refetch()} />
        ) : lista.length === 0 ? (
          <div className="p-5">
            <ZonaEnvio
              multiplo
              aceitar={aceitarDe(TODAS_EXTENSOES)}
              extensoes={TODAS_EXTENSOES}
              tamanhoMax={TAMANHO_MAX}
              aoEscolher={abrirEnvio}
              aoRecusar={(m) => toast.error(m)}
              titulo="Envie as plantas ou a listagem para começar."
              descricao={
                projeto.tipo === 'obra'
                  ? 'Arraste o PDF das plantas. A plataforma divide-o em folhas e a IA propõe o mapa de quantidades.'
                  : 'Arraste a listagem do Promob ou uma imagem com medidas para uma estimativa rápida.'
              }
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Nome</TableHead>
                <TableHead className="w-[170px]">Tipo</TableHead>
                <TableHead className="w-[90px] text-right">N.º de folhas</TableHead>
                <TableHead className="w-[160px]">Enviado por</TableHead>
                <TableHead className="w-[110px]">Data</TableHead>
                <TableHead className="w-[132px] pr-5 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.map((f, i) => (
                <motion.tr
                  key={f.id}
                  initial={i < 20 ? { opacity: 0, y: 6 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 20) * 0.03, duration: 0.3, ease: EASE_OUT }}
                  onClick={() => setAVer(f)}
                  className="group cursor-pointer border-b border-border/70 transition-colors hover:bg-sage-50/70"
                >
                  <TableCell className="pl-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <IconeFicheiro nome={f.nome} />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground" title={f.nome}>
                          {f.nome}
                        </p>
                        <p className="text-xs text-muted-foreground tabular">{formatTamanho(f.tamanho)}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Tag tom={f.tipo === 'planta' ? 'sage' : f.tipo === 'imagem' ? 'bronze' : f.tipo === 'outro' ? 'outline' : 'neutral'}>{TIPO_FICHEIRO[f.tipo]}</Tag>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular">{f.n_folhas ?? ''}</TableCell>
                  <TableCell className="truncate text-muted-foreground">{nome(f.criado_por)}</TableCell>
                  <TableCell className="text-[13px] whitespace-nowrap text-muted-foreground tabular" title={formatDataHora(f.criado_em)}>
                    {formatData(f.criado_em)}
                  </TableCell>
                  <TableCell className="pr-4">
                    <div className="flex items-center justify-end gap-0.5">
                      <BotaoIcone rotulo="Ver" onClick={() => setAVer(f)}>
                        <EyeIcon />
                      </BotaoIcone>
                      <BotaoIcone rotulo="Descarregar" onClick={() => void descarregar(f)}>
                        <DownloadSimpleIcon />
                      </BotaoIcone>
                      <BotaoIcone rotulo="Eliminar" perigo onClick={() => setAEliminar(f)}>
                        <TrashIcon />
                      </BotaoIcone>
                    </div>
                  </TableCell>
                </motion.tr>
              ))}
            </TableBody>
          </Table>
        )}
      </Cartao>

      <DialogoEnvio
        aberto={envio.aberto}
        aoMudar={(v) => setEnvio((e) => ({ ...e, aberto: v }))}
        projeto={projeto}
        tipoInicial={envio.tipo}
        ficheirosIniciais={envio.ficheiros}
      />

      <VisualizadorFicheiro ficheiro={aVerAtual} aoFechar={() => setAVer(null)} />

      <Confirmacao
        aberto={!!aEliminar}
        aoMudar={(v) => !v && setAEliminar(null)}
        titulo="Eliminar ficheiro?"
        descricao={
          <>
            O ficheiro <strong className="text-foreground">{aEliminar?.nome}</strong>
            {aEliminar?.n_folhas ? ` e as ${aEliminar.n_folhas} folhas` : ''} são eliminados. Não é possível desfazer. Se houver linhas do mapa com origem neste
            ficheiro, a eliminação é recusada.
          </>
        }
        rotuloConfirmar="Eliminar ficheiro"
        perigo
        aoConfirmar={async () => {
          if (!aEliminar) return
          await eliminar.mutateAsync(aEliminar.id)
          toast.success('Ficheiro eliminado', { description: aEliminar.nome })
          if (aVer?.id === aEliminar.id) setAVer(null)
        }}
      />
    </div>
  )
}
