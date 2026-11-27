/**
 * `pilar-utils`: utilitários de ficheiros no browser (PRD 2.10).
 * O backend vai entregar este pacote; até lá, esta é uma implementação compatível
 * com a mesma assinatura. As bibliotecas pesadas carregam só quando são precisas.
 */

export interface FolhaDividida {
  numero: number
  ficheiro: Blob
}

/** Divide um PDF num PDF por folha. `aoProgredir(n, total)` a cada folha. */
export async function dividirPdf(ficheiro: Blob, aoProgredir?: (n: number, total: number) => void): Promise<FolhaDividida[]> {
  const { PDFDocument } = await import('pdf-lib')
  const origem = await PDFDocument.load(await ficheiro.arrayBuffer(), { ignoreEncryption: true })
  const total = origem.getPageCount()
  const folhas: FolhaDividida[] = []
  for (let i = 0; i < total; i++) {
    const doc = await PDFDocument.create()
    const [pagina] = await doc.copyPages(origem, [i])
    doc.addPage(pagina)
    const bytes = await doc.save()
    folhas.push({ numero: i + 1, ficheiro: new Blob([bytes as BlobPart], { type: 'application/pdf' }) })
    aoProgredir?.(i + 1, total)
    // Cede o fio principal entre folhas para a interface não congelar.
    await new Promise((r) => setTimeout(r, 0))
  }
  return folhas
}

export type Celula = string | number | boolean | null

/** Lê um Excel (primeiro separador) ou CSV e devolve as linhas como listas de células. */
export async function lerFolhaCalculo(ficheiro: Blob & { name?: string }): Promise<{ separador: string; linhas: Celula[][] }> {
  const XLSX = await import('xlsx')
  const nome = ficheiro.name?.toLowerCase() ?? ''
  let wb: import('xlsx').WorkBook
  if (nome.endsWith('.csv') || nome.endsWith('.txt') || ficheiro.type === 'text/csv') {
    const texto = await ficheiro.text()
    wb = XLSX.read(texto, { type: 'string', raw: false, FS: texto.split('\n')[0].includes(';') ? ';' : ',' })
  } else {
    wb = XLSX.read(await ficheiro.arrayBuffer(), { type: 'array' })
  }
  const separador = wb.SheetNames[0]
  const linhas = XLSX.utils.sheet_to_json<Celula[]>(wb.Sheets[separador], { header: 1, blankrows: false, defval: null, raw: true })
  return { separador, linhas }
}

/** Converte linhas para CSV (separador `;`, como o Excel em pt). */
export function paraCsv(linhas: Celula[][]): Blob {
  const esc = (c: Celula) => {
    const s = c === null ? '' : String(c)
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return new Blob([linhas.map((l) => l.map(esc).join(';')).join('\n')], { type: 'text/csv' })
}

export interface SeparadorExcel {
  nome: string
  linhas: Celula[][]
  /** Larguras das colunas, em caracteres. */
  larguras?: number[]
}

/** Gera um `.xlsx` com vários separadores. Devolve o Blob (para descarregar ou guardar). */
export async function gerarExcel(separadores: SeparadorExcel[]): Promise<Blob> {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()
  const usados = new Set<string>()
  for (const s of separadores) {
    const ws = XLSX.utils.aoa_to_sheet(s.linhas)
    if (s.larguras) ws['!cols'] = s.larguras.map((wch) => ({ wch }))
    // Nomes de separador: máx. 31 caracteres, sem / \ ? * [ ], únicos.
    let nome = s.nome.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Folha'
    let n = 2
    while (usados.has(nome)) nome = `${nome.slice(0, 28)} ${n++}`
    usados.add(nome)
    XLSX.utils.book_append_sheet(wb, ws, nome)
  }
  const dados = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  return new Blob([dados], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

/** Inicia o descarregamento de um Blob no browser. */
export function descarregarBlob(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/* ───────── pdf.js: miniaturas e visualização ───────── */

type PdfJs = typeof import('pdfjs-dist')
let pdfjsPromessa: Promise<PdfJs> | null = null

async function pdfjs(): Promise<PdfJs> {
  if (!pdfjsPromessa) {
    pdfjsPromessa = Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([lib, worker]) => {
      lib.GlobalWorkerOptions.workerSrc = worker.default
      return lib
    })
  }
  return pdfjsPromessa
}

/** Desenha uma página de PDF num canvas com a largura pedida. Devolve o número de páginas. */
export async function desenharPaginaPdf(fonte: Blob, canvas: HTMLCanvasElement, largura: number, pagina = 1): Promise<number> {
  const lib = await pdfjs()
  const tarefa = lib.getDocument({ data: new Uint8Array(await fonte.arrayBuffer()) })
  const doc = await tarefa.promise
  const p = await doc.getPage(Math.min(pagina, doc.numPages))
  const base = p.getViewport({ scale: 1 })
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const viewport = p.getViewport({ scale: (largura / base.width) * dpr })
  canvas.width = Math.floor(viewport.width)
  canvas.height = Math.floor(viewport.height)
  canvas.style.width = `${largura}px`
  canvas.style.height = `${Math.floor(viewport.height / dpr)}px`
  await p.render({ canvas, viewport }).promise
  const n = doc.numPages
  void tarefa.destroy()
  return n
}
