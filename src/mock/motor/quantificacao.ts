import type { EstadoLinha, MapaLinha, OrigemLinha, Uuid } from '@/shared/api/contract'
import { formatNumero } from '@/shared/lib/format'
import { bd, inserirLinha } from '../db'
import { arred } from './composicoes'

/** Gerador determinístico (mesma folha produz sempre as mesmas medições). */
export function prng(semente: string) {
  let h = 1779033703 ^ semente.length
  for (let i = 0; i < semente.length; i++) {
    h = Math.imul(h ^ semente.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

type Rnd = () => number
const n2 = (v: number) => formatNumero(v, 2)

interface Item {
  cap: string
  codigo: string | null
  descricao: string
  unidade: string
  gerar: (r: Rnd) => { qtd: number; calculo: string }
}

/* ───────── Geradores de medição com texto de cálculo ───────── */

function paredes(prefixo: string, min: number, max: number, alturaBase = 2.8): Item['gerar'] {
  return (r) => {
    const n = 2 + Math.floor(r() * 4)
    let total = 0
    const partes: string[] = []
    for (let i = 0; i < n; i++) {
      const c = arred(min + r() * (max - min), 2)
      const a = arred(alturaBase + (r() < 0.3 ? 0.2 : 0), 2)
      const s = arred(c * a, 2)
      total += s
      partes.push(`${prefixo}${i + 1}: ${n2(c)} × ${n2(a)} = ${n2(s)} m²`)
    }
    return { qtd: arred(total, 2), calculo: partes.join('; ') }
  }
}

function areas(nomes: string[], min: number, max: number): Item['gerar'] {
  return (r) => {
    let total = 0
    const partes = nomes.slice(0, 2 + Math.floor(r() * (nomes.length - 1))).map((nome) => {
      const a = arred(min + r() * (max - min), 2)
      const b = arred(min * 0.7 + r() * (max - min) * 0.6, 2)
      const s = arred(a * b, 2)
      total += s
      return `${nome}: ${n2(a)} × ${n2(b)} = ${n2(s)} m²`
    })
    return { qtd: arred(total, 2), calculo: partes.join('; ') }
  }
}

function perimetro(rotulo: string, min: number, max: number): Item['gerar'] {
  return (r) => {
    const a = arred(min + r() * (max - min), 2)
    const b = arred(min * 0.6 + r() * (max - min) * 0.7, 2)
    const p = arred(2 * (a + b), 2)
    return { qtd: p, calculo: `${rotulo}: 2 × (${n2(a)} + ${n2(b)}) = ${n2(p)} m` }
  }
}

function contagem(rotulo: string, min: number, max: number): Item['gerar'] {
  return (r) => {
    const q = min + Math.floor(r() * (max - min + 1))
    return { qtd: q, calculo: `${q} ${rotulo} contados na folha` }
  }
}

function volumes(rotulo: string, min: number, max: number, dim: [number, number, number]): Item['gerar'] {
  return (r) => {
    const q = min + Math.floor(r() * (max - min + 1))
    const [a, b, c] = dim.map((d) => arred(d * (0.9 + r() * 0.3), 2))
    const v = arred(q * a * b * c, 3)
    return { qtd: v, calculo: `${rotulo} (${q}): ${q} × (${n2(a)} × ${n2(b)} × ${n2(c)}) = ${formatNumero(v, 3)} m³` }
  }
}

function lineares(rotulo: string, min: number, max: number): Item['gerar'] {
  return (r) => {
    const n = 2 + Math.floor(r() * 3)
    let t = 0
    const partes: string[] = []
    for (let i = 0; i < n; i++) {
      const c = arred(min + r() * (max - min), 2)
      t += c
      partes.push(n2(c))
    }
    return { qtd: arred(t, 2), calculo: `${rotulo}: ${partes.join(' + ')} = ${n2(arred(t, 2))} m` }
  }
}

const vg: Item['gerar'] = () => ({ qtd: 1, calculo: 'Valor global' })

/* ───────── Itens por tipo de folha (obra) ───────── */

export const TIPOS_FOLHA_OBRA = [
  'Planta de implantação',
  'Planta de fundações',
  'Planta de estrutura',
  'Planta de arquitetura, piso 0',
  'Planta de arquitetura, piso 1',
  'Alçados',
  'Cortes',
  'Planta de cobertura',
  'Esquema de águas e esgotos',
  'Esquema elétrico',
  'Mapa de vãos',
  'Pormenores construtivos',
]

const ITENS_OBRA: Record<string, Item[]> = {
  'Planta de implantação': [
    { cap: '01', codigo: 'EST.001', descricao: 'Montagem e desmontagem de estaleiro', unidade: 'vg', gerar: vg },
    { cap: '01', codigo: 'EST.002', descricao: 'Vedação de obra em chapa zincada com 2 m de altura', unidade: 'm', gerar: perimetro('Perímetro do lote', 18, 32) },
    { cap: '12', codigo: 'EXT.001', descricao: 'Pavimento exterior em blocos de betão (pavê)', unidade: 'm2', gerar: areas(['Acesso automóvel', 'Logradouro', 'Passeio lateral'], 4, 11) },
    { cap: '12', codigo: 'EXT.002', descricao: 'Lancil de betão assente em fundação', unidade: 'm', gerar: lineares('Lancis', 6, 18) },
    { cap: '12', codigo: null, descricao: 'Muro de vedação em blocos de 20 cm, rebocado e pintado', unidade: 'm2', gerar: paredes('Troço M', 6, 14, 2.2) },
  ],
  'Planta de fundações': [
    { cap: '02', codigo: 'MT.001', descricao: 'Escavação em abertura de caboucos', unidade: 'm3', gerar: volumes('Caboucos das sapatas S1 a S', 8, 14, [1.4, 1.4, 1.0]) },
    { cap: '02', codigo: 'MT.003', descricao: 'Transporte de terras sobrantes a vazadouro', unidade: 'm3', gerar: volumes('Terras sobrantes', 6, 10, [1.3, 1.3, 0.8]) },
    { cap: '03', codigo: 'BA.001', descricao: 'Betão de limpeza C12/15 com 10 cm', unidade: 'm3', gerar: volumes('Sapatas', 8, 14, [1.4, 1.4, 0.1]) },
    { cap: '03', codigo: 'BA.002', descricao: 'Betão armado C25/30 em sapatas', unidade: 'm3', gerar: volumes('Sapatas S1 a S', 8, 14, [1.2, 1.2, 0.5]) },
  ],
  'Planta de estrutura': [
    { cap: '03', codigo: 'BA.003', descricao: 'Betão armado C25/30 em pilares', unidade: 'm3', gerar: volumes('Pilares P1 a P', 10, 18, [0.25, 0.3, 3.0]) },
    { cap: '03', codigo: 'BA.004', descricao: 'Betão armado C25/30 em vigas', unidade: 'm3', gerar: volumes('Vigas V1 a V', 9, 16, [0.2, 0.45, 4.6]) },
    { cap: '03', codigo: 'BA.005', descricao: 'Laje aligeirada de vigotas e abobadilhas com 20 cm', unidade: 'm2', gerar: areas(['Laje L1', 'Laje L2', 'Laje L3'], 6, 12) },
  ],
  'Planta de arquitetura, piso 0': [
    { cap: '04', codigo: 'ALV.001', descricao: 'Alvenaria de blocos de cimento 15×20×40', unidade: 'm2', gerar: paredes('Parede P', 3.2, 8.5) },
    { cap: '04', codigo: 'ALV.003', descricao: 'Alvenaria de blocos de cimento 10×20×40 em divisórias', unidade: 'm2', gerar: paredes('Divisória D', 2.1, 4.8) },
    { cap: '05', codigo: 'REV.001', descricao: 'Reboco interior areado fino em paredes', unidade: 'm2', gerar: paredes('Parede P', 6, 14) },
    { cap: '06', codigo: 'PAV.001', descricao: 'Betonilha de regularização com 5 cm', unidade: 'm2', gerar: areas(['Sala', 'Cozinha', 'Quarto 1', 'Hall'], 3, 6.5) },
    { cap: '06', codigo: 'PAV.002', descricao: 'Pavimento em mosaico porcelânico 60×60', unidade: 'm2', gerar: areas(['Sala', 'Cozinha', 'Hall'], 3.2, 6.8) },
    { cap: '06', codigo: 'PAV.004', descricao: 'Rodapé cerâmico de 8 cm', unidade: 'm', gerar: perimetro('Perímetro da sala e hall', 6, 11) },
    { cap: '09', codigo: 'ELE.001', descricao: 'Ponto de luz com interruptor simples', unidade: 'un', gerar: contagem('pontos de luz', 9, 18) },
    { cap: '09', codigo: 'ELE.002', descricao: 'Tomada schuko com circuito', unidade: 'un', gerar: contagem('tomadas', 12, 26) },
    { cap: '11', codigo: 'PIN.001', descricao: 'Pintura interior de paredes com tinta plástica, duas demãos', unidade: 'm2', gerar: paredes('Parede P', 6, 14) },
    { cap: '99', codigo: null, descricao: 'Sinalética de segurança e emergência', unidade: 'vg', gerar: vg },
  ],
  'Planta de arquitetura, piso 1': [
    { cap: '04', codigo: 'ALV.001', descricao: 'Alvenaria de blocos de cimento 15×20×40', unidade: 'm2', gerar: paredes('Parede P', 3.2, 8.2) },
    { cap: '06', codigo: 'PAV.005', descricao: 'Pavimento flutuante laminado AC4', unidade: 'm2', gerar: areas(['Quarto 2', 'Quarto 3', 'Suite'], 3.2, 5.6) },
    { cap: '09', codigo: 'ELE.001', descricao: 'Ponto de luz com interruptor simples', unidade: 'un', gerar: contagem('pontos de luz', 7, 14) },
    { cap: '09', codigo: 'ELE.002', descricao: 'Tomada schuko com circuito', unidade: 'un', gerar: contagem('tomadas', 10, 20) },
    { cap: '11', codigo: 'PIN.003', descricao: 'Pintura de tetos com tinta plástica mate', unidade: 'm2', gerar: areas(['Quarto 2', 'Quarto 3', 'Suite', 'Corredor'], 3, 5.4) },
  ],
  Alçados: [
    { cap: '05', codigo: 'REV.002', descricao: 'Reboco exterior com hidrófugo', unidade: 'm2', gerar: paredes('Alçado A', 8, 16, 5.8) },
    { cap: '11', codigo: 'PIN.002', descricao: 'Pintura exterior com tinta acrílica, duas demãos', unidade: 'm2', gerar: paredes('Alçado A', 8, 16, 5.8) },
    { cap: '08', codigo: 'CX.004', descricao: 'Peitoril em pedra', unidade: 'm', gerar: lineares('Peitoris J1 a J6', 1.2, 2.4) },
    { cap: '08', codigo: null, descricao: 'Grelha de ventilação em alumínio', unidade: 'un', gerar: contagem('grelhas', 4, 8) },
    { cap: '05', codigo: null, descricao: 'Revestimento de fachada em pedra natural', unidade: 'm2', gerar: areas(['Embasamento', 'Pano de entrada'], 2.2, 5) },
  ],
  Cortes: [
    { cap: '05', codigo: 'REV.004', descricao: 'Teto falso em gesso cartonado', unidade: 'm2', gerar: areas(['Sala', 'Hall', 'Corredor'], 2.4, 6) },
    { cap: '04', codigo: 'ALV.002', descricao: 'Alvenaria de blocos de cimento 20×20×40', unidade: 'm2', gerar: paredes('Parede exterior PE', 4, 9.5, 3.0) },
  ],
  'Planta de cobertura': [
    { cap: '07', codigo: 'COB.001', descricao: 'Impermeabilização com membrana betuminosa dupla', unidade: 'm2', gerar: areas(['Cobertura C1', 'Cobertura C2'], 7, 12) },
    { cap: '07', codigo: 'COB.002', descricao: 'Isolamento térmico com XPS de 40 mm', unidade: 'm2', gerar: areas(['Cobertura C1', 'Cobertura C2'], 7, 12) },
    { cap: '07', codigo: 'COB.003', descricao: 'Caleira em chapa lacada', unidade: 'm', gerar: lineares('Caleiras', 6, 12) },
  ],
  'Esquema de águas e esgotos': [
    { cap: '10', codigo: 'HID.001', descricao: 'Rede de abastecimento em PPR Ø20', unidade: 'm', gerar: lineares('Troços de água', 4, 11) },
    { cap: '10', codigo: 'HID.002', descricao: 'Rede de esgotos em PVC Ø110', unidade: 'm', gerar: lineares('Coletor', 5, 13) },
    { cap: '10', codigo: 'HID.003', descricao: 'Rede de esgotos em PVC Ø50', unidade: 'm', gerar: lineares('Ramais', 2, 6) },
    { cap: '10', codigo: 'HID.004', descricao: 'Sanita suspensa com autoclismo de embutir', unidade: 'un', gerar: contagem('sanitas', 2, 4) },
    { cap: '10', codigo: 'HID.005', descricao: 'Lavatório com misturadora e sifão', unidade: 'un', gerar: contagem('lavatórios', 2, 4) },
    { cap: '10', codigo: 'HID.006', descricao: 'Base de duche com misturadora termostática', unidade: 'un', gerar: contagem('bases de duche', 1, 3) },
    { cap: '05', codigo: 'REV.003', descricao: 'Revestimento de paredes em azulejo 25×40', unidade: 'm2', gerar: paredes('Casa de banho WC', 2.2, 3.6, 2.4) },
    { cap: '10', codigo: null, descricao: 'Ralo de pavimento em aço inox', unidade: 'un', gerar: contagem('ralos', 2, 5) },
  ],
  'Esquema elétrico': [
    { cap: '09', codigo: 'ELE.003', descricao: 'Quadro elétrico de 24 módulos equipado', unidade: 'un', gerar: contagem('quadros', 1, 2) },
    { cap: '09', codigo: 'ELE.004', descricao: 'Luminária LED de embutir 18 W', unidade: 'un', gerar: contagem('luminárias', 10, 22) },
    { cap: '09', codigo: 'ELE.005', descricao: 'Alimentação ao quadro em cabo XV 5G6', unidade: 'm', gerar: lineares('Alimentação', 8, 22) },
  ],
  'Mapa de vãos': [
    { cap: '08', codigo: 'CX.001', descricao: 'Porta interior em MDF lacado 80×210', unidade: 'un', gerar: contagem('portas interiores', 6, 12) },
    { cap: '08', codigo: 'CX.002', descricao: 'Janela de alumínio de correr com vidro duplo', unidade: 'm2', gerar: areas(['J1', 'J2', 'J3', 'J4'], 1.2, 2.2) },
    { cap: '08', codigo: 'CX.003', descricao: 'Porta de entrada blindada', unidade: 'un', gerar: contagem('portas de entrada', 1, 1) },
    { cap: '11', codigo: 'PIN.004', descricao: 'Esmalte em portas e caixilhos', unidade: 'm2', gerar: areas(['Portas', 'Aros'], 2, 4) },
  ],
  'Pormenores construtivos': [],
}

/* ───────── Itens de mobiliário ───────── */

const ITENS_MOBILIARIO: Item[] = [
  { cap: 'M1', codigo: 'MOB.001', descricao: 'Módulo base de cozinha 600 mm', unidade: 'un', gerar: contagem('módulos base', 3, 7) },
  { cap: 'M1', codigo: 'MOB.002', descricao: 'Módulo superior de cozinha 800 mm', unidade: 'un', gerar: contagem('módulos superiores', 3, 6) },
  { cap: 'M1', codigo: 'MOB.003', descricao: 'Coluna de forno 600 mm', unidade: 'un', gerar: contagem('colunas', 1, 2) },
  { cap: 'M1', codigo: 'MOB.004', descricao: 'Bancada em quartzo compacto 20 mm', unidade: 'm', gerar: lineares('Bancadas', 1.8, 3.4) },
  { cap: 'M1', codigo: 'MOB.005', descricao: 'Módulo de três gavetas 600 mm', unidade: 'un', gerar: contagem('módulos de gavetas', 1, 3) },
  { cap: 'M2', codigo: 'MOB.010', descricao: 'Roupeiro de portas de correr com 2400 mm', unidade: 'un', gerar: contagem('roupeiros', 2, 4) },
  { cap: 'M2', codigo: 'MOB.011', descricao: 'Módulo interior de roupeiro com gavetas', unidade: 'un', gerar: contagem('módulos interiores', 2, 5) },
  { cap: 'M2', codigo: 'MOB.012', descricao: 'Closet aberto por metro linear', unidade: 'm', gerar: lineares('Closet', 1.6, 3.2) },
  { cap: 'M3', codigo: 'MOB.020', descricao: 'Móvel de lavatório suspenso 800 mm em MDF hidrófugo', unidade: 'un', gerar: contagem('móveis de lavatório', 2, 4) },
  { cap: 'M3', codigo: 'MOB.021', descricao: 'Espelho com iluminação LED', unidade: 'un', gerar: contagem('espelhos', 2, 4) },
  { cap: 'M4', codigo: 'MOB.030', descricao: 'Móvel de TV suspenso com 2000 mm', unidade: 'un', gerar: contagem('móveis de TV', 1, 2) },
  { cap: 'M4', codigo: 'MOB.032', descricao: 'Estante modular por metro linear', unidade: 'm', gerar: lineares('Estantes', 1.4, 3) },
  { cap: 'M4', codigo: null, descricao: 'Painel de cabeceira estofado', unidade: 'un', gerar: contagem('cabeceiras', 2, 3) },
  { cap: 'M5', codigo: 'MOB.040', descricao: 'Transporte e montagem em obra', unidade: 'vg', gerar: vg },
  { cap: 'M5', codigo: 'MOB.042', descricao: 'Iluminação em fita LED embutida', unidade: 'm', gerar: lineares('Fita LED sob móveis', 1.8, 4) },
]

const ITENS_LOUNGE: Item[] = [
  { cap: 'M4', codigo: 'MOB.033', descricao: 'Balcão de receção lacado', unidade: 'm', gerar: lineares('Balcão', 2.4, 4.2) },
  { cap: 'M4', codigo: 'MOB.032', descricao: 'Estante modular por metro linear', unidade: 'm', gerar: lineares('Estante de garrafeira', 2, 4.5) },
  { cap: 'M4', codigo: 'MOB.030', descricao: 'Móvel de TV suspenso com 2000 mm', unidade: 'un', gerar: contagem('móveis de apoio', 1, 2) },
  { cap: 'M5', codigo: 'MOB.041', descricao: 'Revestimento de parede em painel ripado', unidade: 'm2', gerar: paredes('Parede ripada R', 3, 6.5, 2.9) },
  { cap: 'M5', codigo: 'MOB.042', descricao: 'Iluminação em fita LED embutida', unidade: 'm', gerar: lineares('Fita LED', 4, 9) },
  { cap: 'M4', codigo: null, descricao: 'Banco corrido estofado em pele sintética', unidade: 'm', gerar: lineares('Banco corrido', 3, 6) },
]

/* ───────── Geração de linhas ───────── */

const MOTIVOS = [
  'Cota ilegível',
  'Escala não indicada',
  'Altura do pé-direito não indicada',
  'Medida parcialmente tapada por anotação',
]

function capituloPorCodigo(codigo: string) {
  return bd.capitulos.find((c) => c.codigo === codigo)
}

function proximaOrdem(projetoId: Uuid, capituloId: Uuid): number {
  const ordens = bd.mapa_linhas.filter((l) => l.projeto_id === projetoId && l.capitulo_id === capituloId).map((l) => l.ordem)
  return ordens.length ? Math.max(...ordens) + 1 : 1
}

interface Contexto {
  projetoId: Uuid
  ficheiroId: Uuid | null
  folhaId: Uuid | null
  origem: OrigemLinha
  estado: EstadoLinha
  semente: string
  numeroFolha?: number
  sufixoCalculo?: string
  /** Probabilidade de uma linha sair sem quantidade (cota ilegível). */
  pSemQtd?: number
}

function gerarLinhas(itens: Item[], ctx: Contexto): MapaLinha[] {
  const r = prng(ctx.semente)
  const criadas: MapaLinha[] = []
  for (const it of itens) {
    const cap = capituloPorCodigo(it.cap)
    if (!cap) continue
    const { qtd, calculo } = it.gerar(r)
    const semQtd = ctx.estado !== 'estimativa' && r() < (ctx.pSemQtd ?? 0.08)
    criadas.push(
      inserirLinha('mapa_linhas', {
        projeto_id: ctx.projetoId,
        capitulo_id: cap.id,
        ordem: proximaOrdem(ctx.projetoId, cap.id),
        codigo: it.codigo,
        descricao: it.descricao,
        unidade: it.unidade,
        quantidade: semQtd ? null : qtd,
        origem_tipo: ctx.origem,
        ficheiro_id: ctx.ficheiroId,
        folha_id: ctx.folhaId,
        calculo: semQtd ? null : `${calculo}${ctx.sufixoCalculo ?? ''}`,
        estado: ctx.estado,
        e_estimativa: ctx.estado === 'estimativa',
        motivo: semQtd ? `${MOTIVOS[Math.floor(r() * MOTIVOS.length)]}${ctx.numeroFolha ? ` na folha ${ctx.numeroFolha}` : ''}` : null,
        composicao_id: it.codigo ? (bd.composicoes.find((c) => c.codigo === it.codigo)?.id ?? null) : null,
      }),
    )
  }
  return criadas
}

export function tipoDaFolha(numero: number): string {
  return TIPOS_FOLHA_OBRA[(numero - 1) % TIPOS_FOLHA_OBRA.length]
}

export function quantificarFolha(projetoId: Uuid, ficheiroId: Uuid, folhaId: Uuid, numero: number): MapaLinha[] {
  const tipo = tipoDaFolha(numero)
  return gerarLinhas(ITENS_OBRA[tipo] ?? [], {
    projetoId,
    ficheiroId,
    folhaId,
    origem: 'planta',
    estado: 'por_confirmar',
    semente: `${folhaId}`,
    numeroFolha: numero,
  })
}

export function quantificarPromob(projetoId: Uuid, ficheiroId: Uuid | null, semente: string, lounge = false): MapaLinha[] {
  return gerarLinhas(lounge ? ITENS_LOUNGE : ITENS_MOBILIARIO, {
    projetoId,
    ficheiroId,
    folhaId: null,
    origem: 'promob',
    estado: 'por_confirmar',
    semente,
    sufixoCalculo: ' (listagem do Promob)',
    pSemQtd: 0.04,
  })
}

export function quantificarImagem(projetoId: Uuid, ficheiroId: Uuid | null, semente: string, lounge = true): MapaLinha[] {
  return gerarLinhas(lounge ? ITENS_LOUNGE : ITENS_MOBILIARIO.slice(0, 8), {
    projetoId,
    ficheiroId,
    folhaId: null,
    origem: 'imagem',
    estado: 'estimativa',
    semente,
    sufixoCalculo: '. Medida estimada a partir da imagem, confirmar em obra.',
  })
}

/** Lê uma listagem do Promob em CSV (colunas de descrição, quantidade e unidade). */
export function quantificarPromobCsv(projetoId: Uuid, ficheiroId: Uuid, csv: string): MapaLinha[] {
  const linhas = csv.split(/\r?\n/).filter((l) => l.trim())
  if (linhas.length < 2) return []
  const sep = linhas[0].includes(';') ? ';' : ','
  const cab = linhas[0].split(sep).map((c) => c.trim().toLowerCase())
  const iDesc = cab.findIndex((c) => c.includes('descri') || c.includes('item') || c.includes('nome'))
  const iQtd = cab.findIndex((c) => c.includes('qtd') || c.includes('quant'))
  const iUn = cab.findIndex((c) => c === 'un' || c.includes('unid'))
  if (iDesc < 0 || iQtd < 0) return []
  const capOutros = capituloPorCodigo('99')!
  const capsMob = bd.capitulos.filter((c) => c.ambito === 'mobiliario' && c.grupo === 'unidade_obra')
  const criadas: MapaLinha[] = []
  linhas.slice(1).forEach((l, i) => {
    const col = l.split(sep)
    const descricao = (col[iDesc] ?? '').trim()
    if (!descricao) return
    const qtd = Number((col[iQtd] ?? '').replace(',', '.'))
    const unidade = (iUn >= 0 ? col[iUn]?.trim() : '') || 'un'
    const comp = bd.composicoes.find(
      (c) => capsMob.some((m) => m.id === c.capitulo_id) && descricao.toLowerCase().includes(c.descricao.toLowerCase().split(' ').slice(0, 2).join(' ')),
    )
    const capId = comp?.capitulo_id ?? capOutros.id
    criadas.push(
      inserirLinha('mapa_linhas', {
        projeto_id: projetoId,
        capitulo_id: capId,
        ordem: proximaOrdem(projetoId, capId),
        codigo: comp?.codigo ?? null,
        descricao,
        unidade,
        quantidade: Number.isFinite(qtd) && qtd > 0 ? qtd : null,
        origem_tipo: 'promob',
        ficheiro_id: ficheiroId,
        folha_id: null,
        calculo: `Linha ${i + 2} da listagem do Promob`,
        estado: 'por_confirmar',
        e_estimativa: false,
        motivo: Number.isFinite(qtd) && qtd > 0 ? null : 'Quantidade em falta na listagem',
        composicao_id: comp?.id ?? null,
      }),
    )
  })
  return criadas
}
