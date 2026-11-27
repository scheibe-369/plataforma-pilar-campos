import { motion } from 'motion/react'
import { ArrowSquareOutIcon, CalculatorIcon, HandIcon, MicrosoftExcelLogoIcon, WarningIcon } from '@phosphor-icons/react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { descarregarFicheiro, EtiquetaFolha, MiniaturaPdf } from '@/modules/ficheiros'
import { EtiquetaEstadoLinha, ORIGEM_LINHA, unidade } from '@/modules/referencias'
import type { Ficheiro, FicheiroFolha, MapaLinha } from '@/shared/api'
import { formatQtd } from '@/shared/lib/format'
import { Aviso } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { PainelLateral } from '@/shared/ui/PainelLateral'

function ImagemOrigem({ ficheiro }: { ficheiro: Ficheiro }) {
  const q = useQuery({
    queryKey: ['ficheiros', 'url', ficheiro.caminho],
    queryFn: async () => URL.createObjectURL(await descarregarFicheiro(ficheiro.caminho)),
    staleTime: Infinity,
  })
  if (q.isPending) return <Skeleton className="h-[320px] w-full rounded-lg" />
  if (q.isError) return null
  return <img src={q.data} alt={ficheiro.nome} className="w-full rounded-lg border bg-white object-contain" loading="lazy" decoding="async" />
}

/** Cada parte do cálculo numa linha própria ("parede P3: 4,20 × 2,80 = 11,76 m²"). */
function Calculo({ texto }: { texto: string }) {
  const partes = texto.split(/;\s*/).filter(Boolean)
  return (
    <div className="rounded-xl border border-sage-200 bg-sage-50/60">
      <p className="flex items-center gap-2 border-b border-sage-200 px-4 py-2.5 text-[13px] font-medium text-sage-700">
        <CalculatorIcon className="size-4" /> Como foi medido
      </p>
      <ul className="flex flex-col gap-1 px-4 py-3">
        {partes.map((p, i) => (
          <motion.li
            key={i}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04, ease: EASE_OUT }}
            className="text-[13.5px] text-foreground tabular"
          >
            {p}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

/** Painel "de onde saiu esta medida" (PRD T6): a folha da planta e o texto do cálculo. */
export function PainelOrigem({
  linha,
  ficheiro,
  folha,
  aoFechar,
  aoAbrirFicheiro,
}: {
  linha: MapaLinha | null
  ficheiro: Ficheiro | undefined
  folha: FicheiroFolha | undefined
  aoFechar: () => void
  aoAbrirFicheiro: (f: Ficheiro, folha?: FicheiroFolha) => void
}) {
  const origem = linha?.origem_tipo
  return (
    <PainelLateral
      aberto={!!linha}
      aoMudar={(v) => !v && aoFechar()}
      largura="lg"
      titulo="Origem da medida"
      descricao={linha && <span className="text-foreground">{linha.descricao}</span>}
      rodape={
        <>
          {ficheiro && (
            <Button variant="outline" onClick={() => aoAbrirFicheiro(ficheiro, folha)}>
              <ArrowSquareOutIcon /> Abrir {folha ? `a folha ${folha.numero}` : 'o ficheiro'}
            </Button>
          )}
          <Button onClick={aoFechar}>Fechar</Button>
        </>
      }
    >
      {linha && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-3 gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Quantidade</p>
              <p className="mt-0.5 font-display text-lg font-semibold tabular">
                {linha.quantidade === null ? <span className="text-warn">Em falta</span> : `${formatQtd(linha.quantidade)} ${unidade(linha.unidade)}`}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Origem</p>
              <p className="mt-1 font-medium">
                {ORIGEM_LINHA[linha.origem_tipo]}
                {folha && `, folha ${folha.numero}`}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Estado</p>
              <div className="mt-1">
                <EtiquetaEstadoLinha estado={linha.estado} eEstimativa={linha.e_estimativa} />
              </div>
            </div>
          </div>

          {linha.motivo && (
            <Aviso tom="warn" icone={<WarningIcon weight="fill" />} titulo="Por rever">
              {linha.motivo}
            </Aviso>
          )}

          {origem === 'manual' && (
            <div className="flex items-center gap-3 rounded-xl border border-dashed px-4 py-6 text-sm text-muted-foreground">
              <HandIcon className="size-5" /> Introduzida manualmente.
            </div>
          )}

          {origem === 'excel' && (
            <div className="flex items-center gap-3 rounded-xl border border-dashed px-4 py-6 text-sm text-muted-foreground">
              <MicrosoftExcelLogoIcon className="size-5 text-ok" />
              {ficheiro ? (
                <span>
                  Importada do ficheiro <strong className="font-medium text-foreground">{ficheiro.nome}</strong>.
                </span>
              ) : (
                'Importada de um mapa em Excel.'
              )}
            </div>
          )}

          {origem === 'planta' && folha && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="min-w-0 truncate text-muted-foreground">
                  <span className="font-medium text-foreground">Folha {folha.numero}</span>
                  {folha.tipo_folha && ` · ${folha.tipo_folha}`}
                  {ficheiro && ` · ${ficheiro.nome}`}
                </span>
                <EtiquetaFolha folha={folha} />
              </div>
              <div className="overflow-hidden rounded-lg border bg-white">
                <MiniaturaPdf caminho={folha.caminho} largura={620} imediato rotulo={`Folha ${folha.numero}`} className="max-w-full" />
              </div>
            </div>
          )}

          {(origem === 'promob' || origem === 'imagem') && ficheiro && (
            <div className="flex flex-col gap-2">
              <p className="text-[13px] text-muted-foreground">
                Do ficheiro <span className="font-medium text-foreground">{ficheiro.nome}</span>
              </p>
              {origem === 'imagem' && <ImagemOrigem ficheiro={ficheiro} />}
            </div>
          )}

          {linha.calculo ? (
            <Calculo texto={linha.calculo} />
          ) : (
            origem !== 'manual' &&
            origem !== 'excel' && <p className="text-sm text-muted-foreground">Sem texto de cálculo para esta linha.</p>
          )}
        </div>
      )}
    </PainelLateral>
  )
}
