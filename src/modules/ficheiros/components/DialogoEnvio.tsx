import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CheckCircleIcon,
  FileIcon,
  FilePdfIcon,
  ImageIcon,
  InfoIcon,
  ListChecksIcon,
  SparkleIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Projeto, TipoFicheiro } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro } from '@/shared/lib/erros'
import { formatTamanho } from '@/shared/lib/format'
import { BarraProgresso } from '@/shared/ui/BarraProgresso'
import { mola } from '@/shared/ui/motion'
import { ZonaEnvio } from '@/shared/ui/ZonaEnvio'
import { aceitarDe, enviarFicheiro, EXTENSOES, extensao, TAMANHO_MAX, type ProgressoEnvio } from '../api'
import { IconeFicheiro } from './IconeFicheiro'

export type TipoEnvio = Exclude<TipoFicheiro, 'mapa_excel'>

const TIPOS: { valor: TipoEnvio; rotulo: string; formatos: string; Icone: typeof FileIcon }[] = [
  { valor: 'planta', rotulo: 'Planta', formatos: 'PDF, dividido em folhas', Icone: FilePdfIcon },
  { valor: 'imagem', rotulo: 'Imagem com medidas', formatos: 'PNG ou JPG', Icone: ImageIcon },
  { valor: 'listagem_promob', rotulo: 'Listagem do Promob', formatos: 'Excel, CSV ou texto', Icone: ListChecksIcon },
  { valor: 'outro', rotulo: 'Outro', formatos: 'PDF, imagem, Excel ou CSV', Icone: FileIcon },
]

/** Palpite do tipo pelo formato e pelo tipo de projeto (o utilizador confirma no diálogo). */
export function palpiteTipo(nome: string, projeto: Projeto): TipoEnvio {
  const ext = extensao(nome)
  if (ext === 'pdf') return projeto.tipo === 'obra' ? 'planta' : 'outro'
  if (['png', 'jpg', 'jpeg'].includes(ext)) return 'imagem'
  if (['xlsx', 'csv', 'txt'].includes(ext)) return projeto.tipo === 'mobiliario' ? 'listagem_promob' : 'outro'
  return 'outro'
}

interface Item {
  chave: string
  ficheiro: File
  estado: 'pronto' | 'a_enviar' | 'enviado' | 'erro'
  progresso: ProgressoEnvio | null
  erro: string | null
}

function novoItem(f: File): Item {
  return { chave: `${f.name}-${f.size}-${f.lastModified}-${Math.random()}`, ficheiro: f, estado: 'pronto', progresso: null, erro: null }
}

function formatoValido(f: File, tipo: TipoEnvio) {
  return EXTENSOES[tipo].includes(extensao(f.name))
}

export function DialogoEnvio({
  aberto,
  aoMudar,
  projeto,
  tipoInicial,
  ficheirosIniciais,
}: {
  aberto: boolean
  aoMudar: (v: boolean) => void
  projeto: Projeto
  tipoInicial: TipoEnvio
  ficheirosIniciais: File[]
}) {
  const [tipo, setTipo] = useState<TipoEnvio>(tipoInicial)
  const [itens, setItens] = useState<Item[]>([])
  const [fase, setFase] = useState<'escolher' | 'a_enviar' | 'concluido'>('escolher')

  useEffect(() => {
    if (aberto) {
      setTipo(tipoInicial)
      setItens(ficheirosIniciais.map(novoItem))
      setFase('escolher')
    }
  }, [aberto, tipoInicial, ficheirosIniciais])

  const validos = itens.filter((i) => formatoValido(i.ficheiro, tipo))
  const invalidos = itens.length - validos.length
  const temExcelEmOutro = tipo === 'outro' && itens.some((i) => ['xlsx', 'csv'].includes(extensao(i.ficheiro.name)))
  const enviados = itens.filter((i) => i.estado === 'enviado').length
  const comErro = itens.filter((i) => i.estado === 'erro').length

  function atualizar(chave: string, alt: Partial<Item>) {
    setItens((l) => l.map((i) => (i.chave === chave ? { ...i, ...alt } : i)))
  }

  async function enviar() {
    if (!validos.length) return
    setFase('a_enviar')
    let ok = 0
    for (const item of validos) {
      atualizar(item.chave, { estado: 'a_enviar', erro: null })
      try {
        await enviarFicheiro(projeto.id, item.ficheiro, tipo, (p) => atualizar(item.chave, { progresso: p }))
        atualizar(item.chave, { estado: 'enviado' })
        ok++
      } catch (e) {
        atualizar(item.chave, { estado: 'erro', erro: mensagemDeErro(e, 'Não foi possível enviar este ficheiro.') })
      }
    }
    // Os inválidos saem da lista: não foram enviados.
    setItens((l) => l.filter((i) => formatoValido(i.ficheiro, tipo)))
    setFase('concluido')
    if (ok) toast.success(ok === 1 ? 'Ficheiro enviado' : `${ok} ficheiros enviados`, { description: TIPOS.find((t) => t.valor === tipo)?.rotulo })
  }

  const podeFechar = fase !== 'a_enviar'
  const sugereQuantificar = fase === 'concluido' && enviados > 0 && tipo !== 'outro'

  return (
    <Dialog open={aberto} onOpenChange={(v) => podeFechar && aoMudar(v)}>
      <DialogContent className="sm:max-w-[680px]" showCloseButton={podeFechar} onInteractOutside={(e) => !podeFechar && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Enviar ficheiros</DialogTitle>
          <DialogDescription>Escolha o tipo e os ficheiros. Cada ficheiro fica registado neste projeto.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div role="radiogroup" aria-label="Tipo de ficheiro" className="grid grid-cols-4 gap-2 max-sm:grid-cols-2">
            {TIPOS.map((t) => {
              const ativo = t.valor === tipo
              return (
                <button
                  key={t.valor}
                  type="button"
                  role="radio"
                  aria-checked={ativo}
                  disabled={fase !== 'escolher'}
                  onClick={() => setTipo(t.valor)}
                  className={cn(
                    'relative flex flex-col items-start gap-1.5 rounded-xl border px-3 py-3 text-left transition-[border-color,background-color,box-shadow] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-sage-500/40 disabled:opacity-60',
                    ativo ? 'border-sage-500 bg-sage-50/70 shadow-[0_0_0_3px] shadow-sage-500/15' : 'bg-card hover:border-sage-500/40 hover:bg-sage-50/40',
                  )}
                >
                  <t.Icone className={cn('size-5', ativo ? 'text-sage-700' : 'text-muted-foreground')} />
                  <span className="text-[13px] leading-tight font-medium text-foreground">{t.rotulo}</span>
                  <span className="text-[11.5px] leading-snug text-muted-foreground">{t.formatos}</span>
                  {ativo && (
                    <motion.span layoutId="tipo-envio" transition={mola} className="absolute top-2 right-2 text-sage-700">
                      <CheckCircleIcon weight="fill" className="size-4" />
                    </motion.span>
                  )}
                </button>
              )
            })}
          </div>

          {fase === 'escolher' && (
            <ZonaEnvio
              compacta
              multiplo
              aceitar={aceitarDe(EXTENSOES[tipo])}
              extensoes={EXTENSOES[tipo]}
              tamanhoMax={TAMANHO_MAX}
              aoEscolher={(fs) => setItens((l) => [...l, ...fs.map(novoItem)])}
              aoRecusar={(m) => toast.error(m)}
              titulo="Arraste os ficheiros para aqui"
              descricao={`Máximo de ${formatTamanho(TAMANHO_MAX)} por ficheiro.`}
            />
          )}

          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <InfoIcon className="mt-px size-3.5 shrink-0" />
            <span>
              O mapa de quantidades em Excel não se envia aqui: importa-se em{' '}
              <Link to={`/projetos/${projeto.id}/quantificacao?importar=1`} onClick={() => aoMudar(false)} className="font-medium text-primary underline-offset-4 hover:underline">
                Quantificação
              </Link>
              , que guarda o ficheiro automaticamente.
            </span>
          </p>
          {temExcelEmOutro && (
            <p className="rounded-lg border border-warn-border bg-warn-bg px-3 py-2 text-[13px] text-[#5c4500]">
              Se este Excel é o mapa de quantidades, use Importar Excel em Quantificação em vez de o enviar como Outro.
            </p>
          )}

          <AnimatePresence initial={false}>
            {itens.length > 0 && (
              <motion.ul
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="scrollbar-thin flex max-h-[260px] flex-col gap-2 overflow-y-auto"
                aria-label="Ficheiros escolhidos"
              >
                <AnimatePresence initial={false}>
                  {itens.map((i) => {
                    const valido = formatoValido(i.ficheiro, tipo)
                    return (
                      <motion.li
                        key={i.chave}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -12 }}
                        className={cn(
                          'flex items-center gap-3 rounded-lg border px-3 py-2.5',
                          !valido && 'border-danger-border bg-danger-bg/40',
                          i.estado === 'erro' && 'border-danger-border bg-danger-bg/40',
                        )}
                      >
                        <IconeFicheiro nome={i.ficheiro.name} className="size-8" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="truncate text-sm font-medium text-foreground">{i.ficheiro.name}</p>
                            <span className="shrink-0 text-xs text-muted-foreground tabular">{formatTamanho(i.ficheiro.size)}</span>
                          </div>
                          {!valido ? (
                            <p className="text-xs text-danger">Formato não aceite para {TIPOS.find((t) => t.valor === tipo)?.rotulo}. Use {EXTENSOES[tipo].map((e) => e.toUpperCase()).join(', ')}.</p>
                          ) : i.estado === 'a_enviar' ? (
                            <>
                              <p className="text-xs text-muted-foreground">{i.progresso?.mensagem ?? 'A preparar'}</p>
                              <BarraProgresso
                                className="mt-1.5"
                                atual={i.progresso?.atual ?? 0}
                                total={i.progresso?.total ?? 0}
                                rotulo={`Envio de ${i.ficheiro.name}`}
                              />
                            </>
                          ) : i.estado === 'enviado' ? (
                            <p className="flex items-center gap-1 text-xs text-ok">
                              <CheckCircleIcon weight="fill" className="size-3.5" /> Enviado
                            </p>
                          ) : i.estado === 'erro' ? (
                            <p className="flex items-center gap-1 text-xs text-danger">
                              <WarningCircleIcon weight="fill" className="size-3.5" /> {i.erro}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground">Pronto a enviar</p>
                          )}
                        </div>
                        {fase === 'escolher' && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Retirar ${i.ficheiro.name}`}
                            onClick={() => setItens((l) => l.filter((x) => x.chave !== i.chave))}
                          >
                            <XIcon />
                          </Button>
                        )}
                      </motion.li>
                    )
                  })}
                </AnimatePresence>
              </motion.ul>
            )}
          </AnimatePresence>
        </div>

        <DialogFooter className="items-center">
          {fase === 'concluido' ? (
            <>
              <span className="mr-auto text-[13px] text-muted-foreground">
                {enviados === 1 ? '1 ficheiro enviado' : `${enviados} ficheiros enviados`}
                {comErro > 0 && `, ${comErro} com erro`}
              </span>
              <Button variant="outline" onClick={() => aoMudar(false)}>
                Fechar
              </Button>
              {sugereQuantificar && (
                <Button asChild>
                  <Link to={`/projetos/${projeto.id}/quantificacao?quantificar=1`} onClick={() => aoMudar(false)}>
                    <SparkleIcon />
                    Quantificar com IA
                  </Link>
                </Button>
              )}
            </>
          ) : (
            <>
              {invalidos > 0 && fase === 'escolher' && (
                <span className="mr-auto text-[13px] text-danger">{invalidos === 1 ? '1 ficheiro não será enviado' : `${invalidos} ficheiros não serão enviados`}</span>
              )}
              <Button variant="ghost" disabled={fase === 'a_enviar'} onClick={() => aoMudar(false)}>
                Cancelar
              </Button>
              <Button onClick={enviar} disabled={!validos.length} loading={fase === 'a_enviar'}>
                {fase === 'a_enviar' ? 'A enviar' : validos.length > 1 ? `Enviar ${validos.length} ficheiros` : 'Enviar'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
