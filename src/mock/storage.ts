import { del as idbDel, get as idbGet, set as idbSet } from 'idb-keyval'
import { ErroBackend, type Balde } from '@/shared/api/contract'
import logoCor from '@/assets/brand/logo-cor.webp'
import { bd, porId } from './db'
import { prng } from './motor/quantificacao'

/**
 * Storage de demonstração. Os ficheiros enviados ficam no IndexedDB do navegador.
 * Os ficheiros da semente (plantas, listagens, imagens) são gerados na hora em que são pedidos.
 */

const memoria = new Map<string, Blob>()
const urls = new Map<string, string>()
const chave = (balde: Balde, caminho: string) => `ficheiro:${balde}/${caminho}`

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function enviar(balde: Balde, caminho: string, ficheiro: Blob, onProgresso?: (f: number) => void) {
  const passos = Math.min(10, Math.max(3, Math.round(ficheiro.size / 400_000)))
  for (let i = 1; i <= passos; i++) {
    await espera(70 + Math.random() * 90)
    onProgresso?.(i / passos)
  }
  const k = chave(balde, caminho)
  memoria.set(k, ficheiro)
  // Reenvio para o mesmo caminho (ex.: logótipo): o URL antigo deixa de valer.
  const antigo = urls.get(k)
  if (antigo) {
    URL.revokeObjectURL(antigo)
    urls.delete(k)
  }
  try {
    await idbSet(k, ficheiro)
  } catch {
    /* sem IndexedDB: fica só em memória */
  }
}

export async function descarregar(balde: Balde, caminho: string): Promise<Blob> {
  const k = chave(balde, caminho)
  const emMemoria = memoria.get(k)
  if (emMemoria) return emMemoria
  try {
    const guardado = await idbGet<Blob>(k)
    if (guardado) {
      memoria.set(k, guardado)
      return guardado
    }
  } catch {
    /* ignora */
  }
  const gerado = await gerarFicheiroDemo(balde, caminho)
  if (gerado) {
    memoria.set(k, gerado)
    return gerado
  }
  throw new ErroBackend('ficheiro_nao_encontrado', 'O ficheiro não foi encontrado no armazenamento.')
}

export async function urlAssinado(balde: Balde, caminho: string): Promise<string> {
  const k = chave(balde, caminho)
  const ja = urls.get(k)
  if (ja) return ja
  const blob = await descarregar(balde, caminho)
  const url = URL.createObjectURL(blob)
  urls.set(k, url)
  return url
}

export async function remover(balde: Balde, caminhos: string[]) {
  for (const c of caminhos) {
    const k = chave(balde, c)
    memoria.delete(k)
    const u = urls.get(k)
    if (u) URL.revokeObjectURL(u)
    urls.delete(k)
    try {
      await idbDel(k)
    } catch {
      /* ignora */
    }
  }
}

/* ───────── Ficheiros gerados para a demonstração ───────── */

async function gerarFicheiroDemo(balde: Balde, caminho: string): Promise<Blob | null> {
  if (balde === 'sistema' && caminho === 'logotipo.png') {
    const r = await fetch(logoCor)
    return r.blob()
  }
  if (balde !== 'projetos') return null
  const [, ficheiroId, nome] = caminho.split('/')
  const fich = porId('ficheiros', ficheiroId)
  if (!fich) return null
  const proj = porId('projetos', fich.projeto_id)
  const folhas = bd.ficheiro_folhas.filter((f) => f.ficheiro_id === ficheiroId).sort((a, b) => a.numero - b.numero)

  if (/^folha-\d+\.pdf$/.test(nome)) {
    const n = Number(nome.match(/\d+/)![0])
    const folha = folhas.find((f) => f.numero === n)
    return gerarPdfPlantas([{ numero: n, tipo: folha?.tipo_folha ?? 'Planta' }], proj?.nome ?? '', proj?.codigo ?? '')
  }
  if (nome === 'original.pdf') {
    return gerarPdfPlantas(
      folhas.map((f) => ({ numero: f.numero, tipo: f.tipo_folha ?? 'Planta' })),
      proj?.nome ?? '',
      proj?.codigo ?? '',
    )
  }
  if (nome.endsWith('.csv') || nome === 'original.txt') return new Blob([csvPromobDemo()], { type: 'text/csv' })
  if (/\.(png|jpe?g)$/.test(nome)) return gerarImagemComMedidas(ficheiroId)
  if (nome === 'original.xlsx') return null
  return null
}

function csvPromobDemo(): string {
  return [
    'Item;Descrição;Largura;Altura;Profundidade;Qtd;Un',
    '1;Módulo base de cozinha 600 mm;600;720;560;5;un',
    '2;Módulo superior de cozinha 800 mm;800;720;350;4;un',
    '3;Coluna de forno 600 mm;600;2160;560;1;un',
    '4;Bancada em quartzo compacto 20 mm;3200;20;620;3,2;m',
    '5;Módulo de três gavetas 600 mm;600;720;560;2;un',
    '6;Roupeiro de portas de correr com 2400 mm;2400;2500;600;2;un',
    '7;Módulo interior de roupeiro com gavetas;900;800;550;3;un',
    '8;Móvel de lavatório suspenso 800 mm;800;500;460;2;un',
    '9;Espelho com iluminação LED;800;700;30;2;un',
  ].join('\n')
}

const A3: [number, number] = [1190.55, 841.89]

async function gerarPdfPlantas(folhas: { numero: number; tipo: string }[], projeto: string, codigo: string): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const doc = await PDFDocument.create()
  const fonte = await doc.embedFont(StandardFonts.Helvetica)
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold)
  const tinta = rgb(0.16, 0.18, 0.17)
  const fina = rgb(0.45, 0.48, 0.46)
  const sage = rgb(0.43, 0.56, 0.45)
  const bronze = rgb(0.58, 0.48, 0.31)

  for (const f of folhas.length ? folhas : [{ numero: 1, tipo: 'Planta' }]) {
    const p = doc.addPage(A3)
    const [W, H] = A3
    const r = prng(`${codigo}-${f.numero}`)
    p.drawRectangle({ x: 20, y: 20, width: W - 40, height: H - 40, borderColor: tinta, borderWidth: 1.2 })
    // Carimbo
    const cx = W - 320
    p.drawRectangle({ x: cx, y: 20, width: 300, height: 110, borderColor: tinta, borderWidth: 1 })
    p.drawText('PILAR CAMPOS', { x: cx + 14, y: 106, size: 13, font: negrito, color: tinta })
    p.drawText('ENGENHARIA E CONSTRUÇÃO', { x: cx + 14, y: 94, size: 6.5, font: fonte, color: bronze })
    p.drawText(projeto.slice(0, 46), { x: cx + 14, y: 72, size: 8.5, font: fonte, color: tinta })
    p.drawText(`${f.tipo}`, { x: cx + 14, y: 56, size: 10, font: negrito, color: tinta })
    p.drawText(`Escala 1:100   Folha ${f.numero}   ${codigo}`, { x: cx + 14, y: 36, size: 8, font: fonte, color: fina })

    const ox = 80
    const oy = 170
    const largura = 620 + r() * 220
    const altura = 380 + r() * 160
    if (/Alçado|Corte/i.test(f.tipo)) {
      // Alçado: fachada com vãos
      p.drawRectangle({ x: ox, y: oy, width: largura, height: altura * 0.75, borderColor: tinta, borderWidth: 2.2 })
      p.drawLine({ start: { x: ox - 30, y: oy }, end: { x: ox + largura + 30, y: oy }, thickness: 1.4, color: tinta })
      const vaos = 4 + Math.floor(r() * 3)
      for (let i = 0; i < vaos; i++) {
        const vx = ox + 40 + (i * (largura - 80)) / vaos
        p.drawRectangle({ x: vx, y: oy + altura * 0.38, width: 60, height: 90, borderColor: sage, borderWidth: 1.2 })
        p.drawRectangle({ x: vx, y: oy + 40, width: 60, height: 90, borderColor: sage, borderWidth: 1.2 })
      }
      p.drawLine({ start: { x: ox - 20, y: oy + altura * 0.75 + 40 }, end: { x: ox + largura / 2, y: oy + altura * 0.75 + 120 }, thickness: 1.6, color: tinta })
      p.drawLine({ start: { x: ox + largura / 2, y: oy + altura * 0.75 + 120 }, end: { x: ox + largura + 20, y: oy + altura * 0.75 + 40 }, thickness: 1.6, color: tinta })
    } else {
      // Planta: contorno, divisões e compartimentos
      p.drawRectangle({ x: ox, y: oy, width: largura, height: altura, borderColor: tinta, borderWidth: 3 })
      const cols = 2 + Math.floor(r() * 2)
      const linhas = 2
      const nomes = ['Sala', 'Cozinha', 'Quarto 1', 'Quarto 2', 'WC', 'Hall', 'Suite', 'Arrumos']
      let k = 0
      for (let c = 1; c < cols; c++) {
        const x = ox + (largura * c) / cols
        p.drawLine({ start: { x, y: oy }, end: { x, y: oy + altura }, thickness: 1.8, color: tinta })
      }
      p.drawLine({ start: { x: ox, y: oy + altura / linhas }, end: { x: ox + largura, y: oy + altura / linhas }, thickness: 1.8, color: tinta })
      for (let c = 0; c < cols; c++) {
        for (let l = 0; l < linhas; l++) {
          const nome = nomes[(k++ + f.numero) % nomes.length]
          const x = ox + (largura * c) / cols + 18
          const y = oy + (altura * l) / linhas + altura / linhas / 2
          p.drawText(nome, { x, y, size: 11, font: negrito, color: tinta })
          const area = ((largura / cols) * (altura / linhas)) / 2600
          p.drawText(`${area.toFixed(2).replace('.', ',')} m²`, { x, y: y - 14, size: 8.5, font: fonte, color: fina })
        }
      }
      // Portas (arcos simplificados)
      for (let i = 0; i < 5; i++) {
        const px = ox + 30 + r() * (largura - 80)
        p.drawLine({ start: { x: px, y: oy + altura / 2 }, end: { x: px + 36, y: oy + altura / 2 + 30 }, thickness: 0.8, color: sage })
      }
    }
    // Cotas
    const cota = (x1: number, y1: number, x2: number, y2: number, texto: string, vertical = false) => {
      p.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.6, color: fina })
      p.drawText(texto, {
        x: vertical ? x1 - 34 : (x1 + x2) / 2 - 14,
        y: vertical ? (y1 + y2) / 2 : y1 + 5,
        size: 8,
        font: fonte,
        color: fina,
      })
    }
    cota(ox, oy - 30, ox + largura, oy - 30, `${(largura / 52).toFixed(2).replace('.', ',')}`)
    cota(ox - 30, oy, ox - 30, oy + altura * (/Alçado|Corte/i.test(f.tipo) ? 0.75 : 1), `${(altura / 52).toFixed(2).replace('.', ',')}`, true)
    p.drawText('N', { x: W - 80, y: H - 80, size: 16, font: negrito, color: tinta })
    p.drawLine({ start: { x: W - 74, y: H - 120 }, end: { x: W - 74, y: H - 86 }, thickness: 1.4, color: tinta })
  }
  const bytes = await doc.save()
  return new Blob([bytes as BlobPart], { type: 'application/pdf' })
}

async function gerarImagemComMedidas(semente: string): Promise<Blob> {
  const W = 1200
  const H = 800
  const canvas: HTMLCanvasElement | OffscreenCanvas =
    typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H })
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  const r = prng(semente)
  ctx.fillStyle = '#f7f6f2'
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#2c302d'
  ctx.lineWidth = 4
  ctx.strokeRect(140, 140, 920, 480)
  ctx.lineWidth = 2
  const modulos = 5 + Math.floor(r() * 3)
  for (let i = 1; i < modulos; i++) {
    const x = 140 + (920 * i) / modulos
    ctx.beginPath()
    ctx.moveTo(x, 380)
    ctx.lineTo(x, 620)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(140, 380)
  ctx.lineTo(1060, 380)
  ctx.stroke()
  ctx.strokeStyle = '#947b4e'
  ctx.fillStyle = '#6f5a35'
  ctx.font = '28px sans-serif'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(140, 100)
  ctx.lineTo(1060, 100)
  ctx.stroke()
  ctx.fillText(`${(3 + r() * 2).toFixed(2).replace('.', ',')} m`, 560, 88)
  ctx.beginPath()
  ctx.moveTo(1100, 140)
  ctx.lineTo(1100, 620)
  ctx.stroke()
  ctx.save()
  ctx.translate(1140, 420)
  ctx.rotate(-Math.PI / 2)
  ctx.fillText(`${(2.5 + r()).toFixed(2).replace('.', ',')} m`, 0, 0)
  ctx.restore()
  ctx.fillStyle = '#5f6862'
  ctx.font = '22px sans-serif'
  ctx.fillText('Esboço enviado pelo cliente (medidas aproximadas)', 140, 700)
  if (canvas instanceof HTMLCanvasElement) {
    return new Promise((res) => canvas.toBlob((b) => res(b!), 'image/png'))
  }
  return (canvas as OffscreenCanvas).convertToBlob({ type: 'image/png' })
}
