import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeftIcon, MicrosoftExcelLogoIcon, WarningIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { aceitarDe, enviarFicheiro, EXTENSOES, TAMANHO_MAX } from '@/modules/ficheiros'
import { capitulosDeObra, unidade, useCapitulos } from '@/modules/referencias'
import type { LinhaImportada, Projeto } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro } from '@/shared/lib/erros'
import { formatNumero, formatQtd } from '@/shared/lib/format'
import { lerFolhaCalculo, type Celula } from '@/shared/lib/pilar-utils'
import { BarraProgresso } from '@/shared/ui/BarraProgresso'
import { Campo } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Tag } from '@/shared/ui/Tag'
import { ZonaEnvio } from '@/shared/ui/ZonaEnvio'
import { useImportarLinhas } from '../api'
import {
  CAMPOS_IMPORTACAO,
  capituloDeTexto,
  celulaParaNumero,
  celulaParaTexto,
  detetarCabecalho,
  palpiteColunas,
  type CampoImportacao,
} from '../utils'

const NENHUMA = '__nenhuma__'

interface Lido {
  ficheiro: File
  linhas: Celula[][]
  cabecalho: number
}

/**
 * Importar mapa de quantidades em Excel (PRD T6): lê no browser, mostra uma pré-visualização
 * com o mapeamento das colunas (palpite pelos cabeçalhos), guarda o ficheiro como `mapa_excel`
 * e chama `importar_mapa_linhas`. Capítulos desconhecidos vão para "Outros".
 */
export function DialogoImportarExcel({ aberto, aoMudar, projeto }: { aberto: boolean; aoMudar: (v: boolean) => void; projeto: Projeto }) {
  const { data: caps } = useCapitulos()
  const capsObra = useMemo(() => capitulosDeObra(caps, projeto.tipo), [caps, projeto.tipo])
  const outros = capsObra.find((c) => c.codigo === '99')
  const importar = useImportarLinhas()
  const [lido, setLido] = useState<Lido | null>(null)
  const [aLer, setALer] = useState(false)
  const [colunas, setColunas] = useState<Record<CampoImportacao, number | null>>({ capitulo: null, codigo: null, descricao: null, unidade: null, quantidade: null })
  const [capPadrao, setCapPadrao] = useState<string>('')
  const [fase, setFase] = useState<'escolher' | 'mapear' | 'a_importar'>('escolher')
  const [progresso, setProgresso] = useState({ atual: 0, total: 0, mensagem: '' })
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    if (aberto) {
      setLido(null)
      setFase('escolher')
      setErro(null)
    }
  }, [aberto])

  useEffect(() => {
    if (!capPadrao && outros) setCapPadrao(outros.codigo)
  }, [outros, capPadrao])

  async function ler(f: File) {
    setALer(true)
    setErro(null)
    try {
      const { linhas } = await lerFolhaCalculo(f)
      if (!linhas.length) throw new Error('O ficheiro não tem linhas.')
      const cab = detetarCabecalho(linhas)
      setLido({ ficheiro: f, linhas, cabecalho: cab })
      setColunas(palpiteColunas(linhas[cab] ?? []))
      setFase('mapear')
    } catch (e) {
      setErro(mensagemDeErro(e, 'Não foi possível ler o ficheiro. Confirme que é um Excel ou CSV válido.'))
    } finally {
      setALer(false)
    }
  }

  const cabecalho = lido ? (lido.linhas[lido.cabecalho] ?? []) : []
  const nColunas = lido ? Math.max(0, ...lido.linhas.map((l) => l.length)) : 0
  const nomeColuna = (i: number) => {
    const t = celulaParaTexto(cabecalho[i] ?? null)
    return `Coluna ${String.fromCharCode(65 + (i % 26))}${t ? `: ${t}` : ''}`
  }

  /** Linhas prontas a enviar, com a marca de capítulo desconhecido para a pré-visualização. */
  const preparadas = useMemo(() => {
    if (!lido || colunas.descricao === null) return []
    const val = (l: Celula[], c: CampoImportacao) => (colunas[c] === null ? null : (l[colunas[c]!] ?? null))
    return lido.linhas
      .slice(lido.cabecalho + 1)
      .map((l) => {
        const descricao = celulaParaTexto(val(l, 'descricao'))
        const textoCap = colunas.capitulo === null ? capPadrao : celulaParaTexto(val(l, 'capitulo'))
        const cap = capituloDeTexto(textoCap, capsObra)
        return {
          linha: {
            capitulo: textoCap,
            codigo: celulaParaTexto(val(l, 'codigo')) || null,
            descricao,
            unidade: celulaParaTexto(val(l, 'unidade')) || 'un',
            quantidade: celulaParaNumero(val(l, 'quantidade')),
          } satisfies LinhaImportada,
          capitulo: cap && cap.codigo !== '99' ? cap : null,
        }
      })
      .filter((p) => p.linha.descricao)
  }, [lido, colunas, capPadrao, capsObra])

  const ignoradas = lido ? lido.linhas.length - lido.cabecalho - 1 - preparadas.length : 0
  const emOutros = preparadas.filter((p) => !p.capitulo).length
  const semQtd = preparadas.filter((p) => p.linha.quantidade === null).length

  async function confirmarImportacao() {
    if (!lido || !preparadas.length) return
    setFase('a_importar')
    setErro(null)
    try {
      const f = await enviarFicheiro(projeto.id, lido.ficheiro, 'mapa_excel', (p) => setProgresso({ atual: p.atual, total: p.total, mensagem: p.mensagem }))
      setProgresso({ atual: 1, total: 1, mensagem: 'A importar as linhas' })
      const r = await importar.mutateAsync({ projeto_id: projeto.id, ficheiro_id: f.id, linhas: preparadas.map((p) => p.linha) })
      toast.success(r.inseridas === 1 ? '1 linha importada' : `${formatNumero(r.inseridas, 0)} linhas importadas`, {
        description: `Ficam por confirmar.${r.em_outros ? ` ${r.em_outros} ${r.em_outros === 1 ? 'foi' : 'foram'} para Outros.` : ''}`,
      })
      aoMudar(false)
    } catch (e) {
      setErro(mensagemDeErro(e))
      setFase('mapear')
    }
  }

  const aImportar = fase === 'a_importar'

  return (
    <Dialog open={aberto} onOpenChange={(v) => !aImportar && aoMudar(v)}>
      <DialogContent className="sm:max-w-[920px]" showCloseButton={!aImportar} onInteractOutside={(e) => aImportar && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Importar mapa de quantidades</DialogTitle>
          <DialogDescription>
            {fase === 'escolher'
              ? 'Escolha o Excel ou CSV. Indica a seguir que coluna é o quê.'
              : 'Confirme que coluna é o quê. As linhas entram por confirmar, acrescentadas às que já existem.'}
          </DialogDescription>
        </DialogHeader>

        <AnimatePresence mode="wait" initial={false}>
          {fase === 'escolher' ? (
            <motion.div key="escolher" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.22, ease: EASE_OUT }}>
              <ZonaEnvio
                aceitar={aceitarDe(EXTENSOES.mapa_excel)}
                extensoes={EXTENSOES.mapa_excel}
                tamanhoMax={TAMANHO_MAX}
                aoEscolher={(fs) => void ler(fs[0])}
                aoRecusar={(m) => setErro(m)}
                desativado={aLer}
                titulo={aLer ? 'A ler o ficheiro' : 'Arraste o mapa em Excel ou CSV'}
                descricao="Com uma linha de cabeçalho e uma linha por artigo."
              />
              {erro && (
                <p role="alert" className="mt-3 rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
                  {erro}
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="mapear"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="flex min-w-0 flex-col gap-4"
            >
              <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2">
                <MicrosoftExcelLogoIcon className="size-5 text-ok" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{lido?.ficheiro.name}</span>
                {!aImportar && (
                  <Button variant="ghost" size="sm" onClick={() => setFase('escolher')}>
                    <ArrowLeftIcon /> Outro ficheiro
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-5 gap-3 max-md:grid-cols-2">
                {CAMPOS_IMPORTACAO.map(({ campo, rotulo, obrigatorio }) => (
                  <Campo key={campo} rotulo={rotulo} obrigatorio={obrigatorio} erro={obrigatorio && colunas[campo] === null ? 'Escolha a coluna.' : null}>
                    <Select
                      value={colunas[campo] === null ? NENHUMA : String(colunas[campo])}
                      onValueChange={(v) => setColunas((c) => ({ ...c, [campo]: v === NENHUMA ? null : Number(v) }))}
                      disabled={aImportar}
                    >
                      <SelectTrigger className="w-full" aria-label={`Coluna de ${rotulo.toLowerCase()}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NENHUMA}>{obrigatorio ? 'Escolher coluna' : 'Não existe'}</SelectItem>
                        {Array.from({ length: nColunas }).map((_, i) => (
                          <SelectItem key={i} value={String(i)}>
                            {nomeColuna(i)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Campo>
                ))}
              </div>

              {colunas.capitulo === null && (
                <Campo rotulo="Capítulo para todas as linhas" ajuda="O ficheiro não tem coluna de capítulo." className="max-w-sm">
                  <Select value={capPadrao} onValueChange={setCapPadrao} disabled={aImportar}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {capsObra.map((c) => (
                        <SelectItem key={c.id} value={c.codigo}>
                          {c.codigo} · {c.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Campo>
              )}

              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <Tag tom="sage" tamanho="md">
                  {preparadas.length === 1 ? '1 linha a importar' : `${formatNumero(preparadas.length, 0)} linhas a importar`}
                </Tag>
                {emOutros > 0 && (
                  <Tag tom="warn" tamanho="md" icone={<WarningIcon weight="fill" />}>
                    {emOutros === 1 ? '1 vai para Outros' : `${emOutros} vão para Outros`}
                  </Tag>
                )}
                {semQtd > 0 && (
                  <Tag tom="neutral" tamanho="md">
                    {semQtd === 1 ? '1 sem quantidade' : `${semQtd} sem quantidade`}
                  </Tag>
                )}
                {ignoradas > 0 && (
                  <span className="text-muted-foreground">
                    {ignoradas === 1 ? '1 linha sem descrição é ignorada' : `${ignoradas} linhas sem descrição são ignoradas`}
                  </span>
                )}
              </div>

              <div className="scrollbar-thin max-h-[300px] overflow-auto rounded-lg border">
                <table className="w-full text-[13px]">
                  <thead className="sticky top-0 bg-muted/90 backdrop-blur-sm">
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="px-3 py-2 font-medium">Capítulo</th>
                      <th className="px-3 py-2 font-medium">Código</th>
                      <th className="px-3 py-2 font-medium">Descrição</th>
                      <th className="px-3 py-2 font-medium">Un.</th>
                      <th className="px-3 py-2 text-right font-medium">Quantidade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {colunas.descricao === null ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                          Escolha a coluna da descrição para ver a pré-visualização.
                        </td>
                      </tr>
                    ) : preparadas.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                          Não há linhas com descrição nesta coluna.
                        </td>
                      </tr>
                    ) : (
                      preparadas.slice(0, 40).map((p, i) => (
                        <tr key={i} className={cn('border-t', !p.capitulo && 'bg-warn-bg/40')}>
                          <td className="max-w-[200px] px-3 py-1.5">
                            {p.capitulo ? (
                              <span className="truncate">
                                {p.capitulo.codigo} · {p.capitulo.nome}
                              </span>
                            ) : (
                              <span className="flex min-w-0 items-center gap-1.5" title="Capítulo desconhecido: vai para Outros">
                                <Tag tom="warn">Outros</Tag>
                                {p.linha.capitulo && <span className="truncate text-muted-foreground line-through decoration-muted-foreground/50">{p.linha.capitulo}</span>}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-1.5 whitespace-nowrap text-muted-foreground">{p.linha.codigo}</td>
                          <td className="max-w-[320px] truncate px-3 py-1.5" title={p.linha.descricao}>
                            {p.linha.descricao}
                          </td>
                          <td className="px-3 py-1.5">{unidade(p.linha.unidade)}</td>
                          <td className="px-3 py-1.5 text-right tabular">
                            {p.linha.quantidade === null ? <span className="text-warn">Em falta</span> : formatQtd(p.linha.quantidade)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {preparadas.length > 40 && <p className="-mt-2 text-xs text-muted-foreground">A mostrar 40 de {formatNumero(preparadas.length, 0)} linhas.</p>}

              {aImportar && <BarraProgresso atual={progresso.atual} total={progresso.total} rotulo={progresso.mensagem} />}
              {erro && (
                <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
                  {erro}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <DialogFooter>
          <Button variant="ghost" disabled={aImportar} onClick={() => aoMudar(false)}>
            Cancelar
          </Button>
          {fase !== 'escolher' && (
            <Button onClick={confirmarImportacao} disabled={!preparadas.length || colunas.descricao === null} loading={aImportar}>
              {aImportar ? progresso.mensagem || 'A importar' : preparadas.length === 1 ? 'Importar 1 linha' : `Importar ${formatNumero(preparadas.length, 0)} linhas`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
