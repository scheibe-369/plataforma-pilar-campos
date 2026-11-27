import type { AmbitoCapitulo, GrupoCapitulo, TipoArtigo } from '@/shared/api/contract'

/**
 * Catálogo de demonstração. Nomes de fornecedores, pessoas e empresas são fictícios.
 * Preços em Kwanza, plausíveis para Luanda em 2026, só para demonstração.
 */

export const CAPITULOS: [codigo: string, nome: string, ambito: AmbitoCapitulo, grupo: GrupoCapitulo][] = [
  ['01', 'Estaleiro e trabalhos preparatórios', 'obra', 'unidade_obra'],
  ['02', 'Movimento de terras', 'obra', 'unidade_obra'],
  ['03', 'Betão armado', 'obra', 'unidade_obra'],
  ['04', 'Alvenarias', 'obra', 'unidade_obra'],
  ['05', 'Revestimentos de paredes e tetos', 'obra', 'unidade_obra'],
  ['06', 'Pavimentos', 'obra', 'unidade_obra'],
  ['07', 'Coberturas e impermeabilizações', 'obra', 'unidade_obra'],
  ['08', 'Carpintarias e caixilharias', 'obra', 'unidade_obra'],
  ['09', 'Instalações elétricas', 'obra', 'unidade_obra'],
  ['10', 'Águas e esgotos', 'obra', 'unidade_obra'],
  ['11', 'Pinturas', 'obra', 'unidade_obra'],
  ['12', 'Arranjos exteriores', 'obra', 'unidade_obra'],
  ['M1', 'Cozinhas', 'mobiliario', 'unidade_obra'],
  ['M2', 'Roupeiros e closets', 'mobiliario', 'unidade_obra'],
  ['M3', 'Móveis de casa de banho', 'mobiliario', 'unidade_obra'],
  ['M4', 'Mobiliário de sala e escritório', 'mobiliario', 'unidade_obra'],
  ['M5', 'Montagem e acabamentos', 'mobiliario', 'unidade_obra'],
  ['99', 'Outros', 'ambos', 'unidade_obra'],
  ['MAT-01', 'Ligantes e agregados', 'ambos', 'material'],
  ['MAT-02', 'Aço e ferro', 'ambos', 'material'],
  ['MAT-03', 'Blocos e cerâmicos', 'ambos', 'material'],
  ['MAT-04', 'Madeiras e derivados', 'ambos', 'material'],
  ['MAT-05', 'Tintas e vernizes', 'ambos', 'material'],
  ['MAT-06', 'Material elétrico', 'ambos', 'material'],
  ['MAT-07', 'Material hidráulico', 'ambos', 'material'],
  ['MAT-08', 'Ferragens e acessórios', 'ambos', 'material'],
  ['MAT-09', 'Impermeabilização e isolamento', 'ambos', 'material'],
  ['MAT-10', 'Caixilharia e vidro', 'ambos', 'material'],
  ['MO-01', 'Mão de obra', 'ambos', 'mao_de_obra'],
  ['SRV-01', 'Serviços e equipamentos', 'ambos', 'servico'],
]

export const FORNECEDORES: [chave: string, nome: string, email: string, telefone: string, prazo: number | null][] = [
  ['F1', 'Ferragens do Kinaxixi, Lda.', 'vendas@ferragenskinaxixi.demo', '+244 923 410 552', 5],
  ['F2', 'Madeiras do Planalto, Lda.', 'comercial@madeirasplanalto.demo', '+244 912 870 214', 14],
  ['F3', 'Tintas Mussulo Comercial', 'encomendas@tintasmussulo.demo', '+244 926 115 908', 4],
  ['F4', 'Agregados do Bengo, S.A.', 'geral@agregadosbengo.demo', '+244 931 204 667', 3],
  ['F5', 'Distribuidora de Cimentos Catumbela', 'pedidos@cimentoscatumbela.demo', '+244 924 551 380', 6],
  ['F6', 'ElectroLuanda Comercial', 'vendas@electroluanda.demo', '+244 912 338 745', 7],
  ['F7', 'Hidro Kwanza Materiais, Lda.', 'comercial@hidrokwanza.demo', '+244 923 772 019', 7],
  ['F8', 'Cerâmicas da Samba', 'loja@ceramicassamba.demo', '+244 929 640 183', 10],
  ['F9', 'Aços e Varões Viana, Lda.', 'vendas@acosviana.demo', '+244 935 018 442', 5],
  ['F10', 'Vidros e Alumínios Maianga', 'orcamentos@vidrosmaianga.demo', '+244 922 905 371', 21],
  ['F11', 'Placas e Laminados Talatona', 'comercial@placastalatona.demo', '+244 927 418 560', 12],
  ['F12', 'Iluminação Ilha do Cabo', 'geral@iluminacaoilha.demo', '+244 914 662 097', null],
  ['F13', 'Quartzos e Pedras do Namibe', 'vendas@pedrasnamibe.demo', '+244 933 581 726', null],
  ['F14', 'Aluguer de Equipamentos Cacuaco', 'reservas@equipcacuaco.demo', '+244 918 204 915', 2],
]

/** [codigo, descricao, unidade, tipo, capitulo, preço base, unidade de compra, fator, fornecedor] */
export type ArtigoSemente = [string, string, string, TipoArtigo, string, number, string | null, number | null, string | null]

const VARAO: ArtigoSemente[] = (
  [
    [6, 1235, 2.664],
    [8, 1210, 4.74],
    [10, 1190, 7.404],
    [12, 1175, 10.656],
    [16, 1160, 18.936],
    [20, 1150, 29.592],
    [25, 1150, 46.236],
  ] as const
).map(([d, p, f]) => [`ACO.${String(d).padStart(3, '0')}`, `Varão A500 NR Ø${d} mm`, 'kg', 'material', 'MAT-02', p, 'vara 12 m', f, 'F9'])

const MELAMINICO: ArtigoSemente[] = (['Branco', 'Carvalho natural', 'Nogueira', 'Cinza antracite', 'Areia'] as const).flatMap((cor, i) => [
  [`MAD.ML16.${i + 1}`, `Aglomerado melamínico ${cor.toLowerCase()} 16 mm`, 'm2', 'material', 'MAT-04', 7900 + i * 240, 'placa 2,75×1,83 m', 5.03, 'F11'],
  [`MAD.ML19.${i + 1}`, `Aglomerado melamínico ${cor.toLowerCase()} 19 mm`, 'm2', 'material', 'MAT-04', 9200 + i * 230, 'placa 2,75×1,83 m', 5.03, 'F11'],
]) as ArtigoSemente[]

export const ARTIGOS: ArtigoSemente[] = [
  // Mão de obra
  ['MO.001', 'Encarregado de obra', 'h', 'mao_de_obra', 'MO-01', 2600, null, null, null],
  ['MO.002', 'Pedreiro de 1.ª', 'h', 'mao_de_obra', 'MO-01', 1850, null, null, null],
  ['MO.003', 'Pedreiro de 2.ª', 'h', 'mao_de_obra', 'MO-01', 1550, null, null, null],
  ['MO.004', 'Servente', 'h', 'mao_de_obra', 'MO-01', 1050, null, null, null],
  ['MO.005', 'Armador de ferro', 'h', 'mao_de_obra', 'MO-01', 1800, null, null, null],
  ['MO.006', 'Carpinteiro de cofragem', 'h', 'mao_de_obra', 'MO-01', 1800, null, null, null],
  ['MO.007', 'Carpinteiro de limpos', 'h', 'mao_de_obra', 'MO-01', 2000, null, null, null],
  ['MO.008', 'Eletricista', 'h', 'mao_de_obra', 'MO-01', 2200, null, null, null],
  ['MO.009', 'Ajudante de eletricista', 'h', 'mao_de_obra', 'MO-01', 1250, null, null, null],
  ['MO.010', 'Canalizador', 'h', 'mao_de_obra', 'MO-01', 2100, null, null, null],
  ['MO.011', 'Ajudante de canalizador', 'h', 'mao_de_obra', 'MO-01', 1200, null, null, null],
  ['MO.012', 'Pintor', 'h', 'mao_de_obra', 'MO-01', 1700, null, null, null],
  ['MO.013', 'Ladrilhador', 'h', 'mao_de_obra', 'MO-01', 1900, null, null, null],
  ['MO.014', 'Serralheiro', 'h', 'mao_de_obra', 'MO-01', 2050, null, null, null],
  ['MO.015', 'Marceneiro', 'h', 'mao_de_obra', 'MO-01', 2300, null, null, null],
  ['MO.016', 'Montador de mobiliário', 'h', 'mao_de_obra', 'MO-01', 1750, null, null, null],
  ['MO.017', 'Aplicador de impermeabilizações', 'h', 'mao_de_obra', 'MO-01', 1900, null, null, null],
  // Equipamentos e serviços
  ['EQ.001', 'Betoneira 350 l', 'h', 'equipamento', 'SRV-01', 1400, null, null, 'F14'],
  ['EQ.002', 'Retroescavadora com operador', 'h', 'equipamento', 'SRV-01', 28500, null, null, 'F14'],
  ['EQ.003', 'Camião basculante 10 m³ com motorista', 'h', 'equipamento', 'SRV-01', 24000, null, null, 'F14'],
  ['EQ.004', 'Vibrador de agulha', 'h', 'equipamento', 'SRV-01', 900, null, null, 'F14'],
  ['EQ.005', 'Compactador de placa', 'h', 'equipamento', 'SRV-01', 1600, null, null, 'F14'],
  ['EQ.006', 'Mini-escavadora com operador', 'h', 'equipamento', 'SRV-01', 19500, null, null, 'F14'],
  ['SV.001', 'Transporte de entulho a vazadouro', 'm3', 'servico', 'SRV-01', 6800, null, null, 'F14'],
  ['SV.002', 'Ensaio de compressão de betão', 'un', 'servico', 'SRV-01', 38000, null, null, null],
  ['SV.003', 'Contentor de estaleiro, aluguer mensal', 'mes', 'servico', 'SRV-01', 145000, null, null, 'F14'],
  ['SV.004', 'Transporte de mobiliário em camião', 'vg', 'servico', 'SRV-01', 85000, null, null, 'F14'],
  // Ligantes e agregados
  ['LIG.001', 'Cimento Portland CEM II 42,5R', 'kg', 'material', 'MAT-01', 142, 'saco 50 kg', 50, 'F5'],
  ['LIG.002', 'Cimento-cola flexível C2TE', 'kg', 'material', 'MAT-01', 310, 'saco 25 kg', 25, 'F8'],
  ['LIG.003', 'Betume de juntas', 'kg', 'material', 'MAT-01', 650, 'saco 5 kg', 5, 'F8'],
  ['LIG.004', 'Areia lavada do rio', 'm3', 'material', 'MAT-01', 18500, null, null, 'F4'],
  ['LIG.005', 'Areia fina para reboco', 'm3', 'material', 'MAT-01', 21000, null, null, 'F4'],
  ['LIG.006', 'Brita 1', 'm3', 'material', 'MAT-01', 26000, null, null, 'F4'],
  ['LIG.007', 'Brita 2', 'm3', 'material', 'MAT-01', 24500, null, null, 'F4'],
  ['LIG.008', 'Cal hidratada', 'kg', 'material', 'MAT-01', 260, 'saco 20 kg', 20, 'F5'],
  ['LIG.009', 'Hidrófugo para argamassas', 'kg', 'material', 'MAT-01', 2900, 'balde 5 kg', 5, 'F3'],
  ['LIG.010', 'Gesso de projeção', 'kg', 'material', 'MAT-01', 380, 'saco 25 kg', 25, 'F5'],
  // Aço e ferro
  ...VARAO,
  ['ACO.100', 'Arame recozido', 'kg', 'material', 'MAT-02', 1450, 'rolo 25 kg', 25, 'F9'],
  ['ACO.101', 'Malha eletrossoldada AQ38', 'm2', 'material', 'MAT-02', 2900, 'painel 5×2 m', 10, 'F9'],
  ['ACO.102', 'Chapa zincada ondulada 0,5 mm', 'm2', 'material', 'MAT-02', 4800, null, null, 'F9'],
  ['ACO.103', 'Perfil metálico para gesso cartonado', 'm', 'material', 'MAT-02', 780, 'vara 3 m', 3, 'F11'],
  // Blocos e cerâmicos
  ['BLC.010', 'Bloco de cimento 10×20×40', 'un', 'material', 'MAT-03', 310, null, null, 'F5'],
  ['BLC.015', 'Bloco de cimento 15×20×40', 'un', 'material', 'MAT-03', 390, null, null, 'F5'],
  ['BLC.020', 'Bloco de cimento 20×20×40', 'un', 'material', 'MAT-03', 470, null, null, 'F5'],
  ['BLC.111', 'Tijolo cerâmico furado 30×20×11', 'un', 'material', 'MAT-03', 260, null, null, 'F8'],
  ['BLC.115', 'Tijolo cerâmico furado 30×20×15', 'un', 'material', 'MAT-03', 330, null, null, 'F8'],
  ['BLC.200', 'Vigota pré-esforçada', 'm', 'material', 'MAT-03', 2650, null, null, 'F5'],
  ['BLC.201', 'Abobadilha de betão 40×20×12', 'un', 'material', 'MAT-03', 420, null, null, 'F5'],
  ['CER.3030', 'Mosaico cerâmico 30×30', 'm2', 'material', 'MAT-03', 7800, null, null, 'F8'],
  ['CER.4545', 'Mosaico cerâmico 45×45', 'm2', 'material', 'MAT-03', 9200, null, null, 'F8'],
  ['CER.6060', 'Mosaico porcelânico 60×60', 'm2', 'material', 'MAT-03', 13500, null, null, 'F8'],
  ['CER.6012', 'Porcelânico retificado 60×120', 'm2', 'material', 'MAT-03', 21800, null, null, 'F8'],
  ['CER.2020', 'Azulejo branco 20×20', 'm2', 'material', 'MAT-03', 6400, null, null, 'F8'],
  ['CER.2540', 'Azulejo 25×40', 'm2', 'material', 'MAT-03', 8100, null, null, 'F8'],
  ['CER.3060', 'Azulejo retificado 30×60', 'm2', 'material', 'MAT-03', 11900, null, null, 'F8'],
  ['CER.ROD', 'Rodapé cerâmico 8 cm', 'm', 'material', 'MAT-03', 1650, null, null, 'F8'],
  ['CER.LAM', 'Pavimento laminado AC4 8 mm', 'm2', 'material', 'MAT-03', 9600, null, null, 'F11'],
  ['PAV.PAV', 'Bloco de betão para pavê 6 cm', 'm2', 'material', 'MAT-03', 6900, null, null, 'F4'],
  ['PAV.LAN', 'Lancil de betão 100×25×12', 'm', 'material', 'MAT-03', 3400, null, null, 'F4'],
  // Madeiras e derivados
  ['MAD.MDF10', 'MDF cru 10 mm', 'm2', 'material', 'MAT-04', 5300, 'placa 2,75×1,83 m', 5.03, 'F11'],
  ['MAD.MDF16', 'MDF cru 16 mm', 'm2', 'material', 'MAT-04', 7600, 'placa 2,75×1,83 m', 5.03, 'F11'],
  ['MAD.MDF18', 'MDF cru 18 mm', 'm2', 'material', 'MAT-04', 8300, 'placa 2,75×1,83 m', 5.03, 'F11'],
  ['MAD.MDF19', 'MDF cru 19 mm', 'm2', 'material', 'MAT-04', 8700, 'placa 2,75×1,83 m', 5.03, 'F11'],
  ['MAD.MDF25', 'MDF cru 25 mm', 'm2', 'material', 'MAT-04', 11400, 'placa 2,75×1,83 m', 5.03, 'F11'],
  ['MAD.HID16', 'MDF hidrófugo 16 mm', 'm2', 'material', 'MAT-04', 10200, 'placa 2,75×1,83 m', 5.03, 'F11'],
  ['MAD.HID19', 'MDF hidrófugo 19 mm', 'm2', 'material', 'MAT-04', 11300, 'placa 2,75×1,83 m', 5.03, 'F11'],
  ['MAD.LAC19', 'MDF lacado branco mate 19 mm', 'm2', 'material', 'MAT-04', 19800, 'placa 2,75×1,83 m', 5.03, 'F2'],
  ...MELAMINICO,
  ['MAD.CTP12', 'Contraplacado marítimo 12 mm', 'm2', 'material', 'MAT-04', 9900, 'placa 2,44×1,22 m', 2.98, 'F2'],
  ['MAD.CTP18', 'Contraplacado marítimo 18 mm', 'm2', 'material', 'MAT-04', 13800, 'placa 2,44×1,22 m', 2.98, 'F2'],
  ['MAD.PIN', 'Barrote de pinho 7×7', 'm', 'material', 'MAT-04', 1150, null, null, 'F2'],
  ['MAD.COF', 'Painel de cofragem fenólico 18 mm', 'm2', 'material', 'MAT-04', 12400, null, null, 'F2'],
  ['MAD.RIP', 'Painel ripado em carvalho', 'm2', 'material', 'MAT-04', 32000, null, null, 'F2'],
  ['MAD.ORL22', 'Orla em PVC 22 mm', 'm', 'material', 'MAT-04', 160, 'rolo 100 m', 100, 'F11'],
  ['MAD.ORL45', 'Orla em PVC 45 mm', 'm', 'material', 'MAT-04', 240, 'rolo 100 m', 100, 'F11'],
  ['MAD.PORT', 'Porta interior em kit, MDF lacado 80×210', 'un', 'material', 'MAT-04', 92000, null, null, 'F2'],
  ['MAD.BLIN', 'Porta de entrada blindada', 'un', 'material', 'MAT-04', 465000, null, null, 'F2'],
  ['MAD.QTZ', 'Bancada em quartzo compacto 20 mm, 620 mm', 'm', 'material', 'MAT-04', 118000, null, null, 'F13'],
  // Tintas
  ['TIN.001', 'Tinta plástica mate branca para interiores', 'l', 'material', 'MAT-05', 2450, 'balde 15 l', 15, 'F3'],
  ['TIN.002', 'Tinta plástica acetinada para cores', 'l', 'material', 'MAT-05', 3100, 'balde 15 l', 15, 'F3'],
  ['TIN.003', 'Tinta acrílica para exteriores', 'l', 'material', 'MAT-05', 3650, 'balde 15 l', 15, 'F3'],
  ['TIN.004', 'Primário selante aquoso', 'l', 'material', 'MAT-05', 1950, 'balde 15 l', 15, 'F3'],
  ['TIN.005', 'Esmalte sintético acetinado', 'l', 'material', 'MAT-05', 5600, 'lata 4 l', 4, 'F3'],
  ['TIN.006', 'Verniz de poliuretano', 'l', 'material', 'MAT-05', 7200, 'lata 4 l', 4, 'F3'],
  ['TIN.007', 'Lixa de água grão 120', 'un', 'material', 'MAT-05', 280, 'caixa 50 un', 50, 'F3'],
  ['TIN.008', 'Massa de reparação', 'kg', 'material', 'MAT-05', 1100, 'balde 5 kg', 5, 'F3'],
  ['TIN.009', 'Laca de poliuretano', 'l', 'material', 'MAT-05', 9800, 'lata 4 l', 4, 'F3'],
  // Elétrico
  ['ELE.C15', 'Cabo H07V-U 1,5 mm²', 'm', 'material', 'MAT-06', 210, 'rolo 100 m', 100, 'F6'],
  ['ELE.C25', 'Cabo H07V-U 2,5 mm²', 'm', 'material', 'MAT-06', 330, 'rolo 100 m', 100, 'F6'],
  ['ELE.C40', 'Cabo H07V-U 4 mm²', 'm', 'material', 'MAT-06', 520, 'rolo 100 m', 100, 'F6'],
  ['ELE.C60', 'Cabo H07V-U 6 mm²', 'm', 'material', 'MAT-06', 760, 'rolo 100 m', 100, 'F6'],
  ['ELE.C10', 'Cabo H07V-U 10 mm²', 'm', 'material', 'MAT-06', 1240, 'rolo 100 m', 100, 'F6'],
  ['ELE.XV3', 'Cabo XV 3G2,5', 'm', 'material', 'MAT-06', 1450, null, null, 'F6'],
  ['ELE.XV5', 'Cabo XV 5G6', 'm', 'material', 'MAT-06', 4900, null, null, 'F6'],
  ['ELE.XV16', 'Cabo XV 5G16', 'm', 'material', 'MAT-06', 11800, null, null, 'F6'],
  ['ELE.VD20', 'Tubo VD 20 mm', 'm', 'material', 'MAT-06', 240, 'vara 3 m', 3, 'F6'],
  ['ELE.VD25', 'Tubo VD 25 mm', 'm', 'material', 'MAT-06', 330, 'vara 3 m', 3, 'F6'],
  ['ELE.CXD', 'Caixa de derivação estanque', 'un', 'material', 'MAT-06', 950, null, null, 'F6'],
  ['ELE.CXA', 'Caixa de aparelhagem', 'un', 'material', 'MAT-06', 260, null, null, 'F6'],
  ['ELE.INT1', 'Interruptor simples', 'un', 'material', 'MAT-06', 2300, null, null, 'F6'],
  ['ELE.INT2', 'Interruptor duplo', 'un', 'material', 'MAT-06', 2900, null, null, 'F6'],
  ['ELE.COM', 'Comutador de escada', 'un', 'material', 'MAT-06', 2750, null, null, 'F6'],
  ['ELE.TOM', 'Tomada schuko', 'un', 'material', 'MAT-06', 2600, null, null, 'F6'],
  ['ELE.TOME', 'Tomada estanque IP44', 'un', 'material', 'MAT-06', 4900, null, null, 'F6'],
  ['ELE.DJ10', 'Disjuntor 1P+N 10 A', 'un', 'material', 'MAT-06', 5400, null, null, 'F6'],
  ['ELE.DJ16', 'Disjuntor 1P+N 16 A', 'un', 'material', 'MAT-06', 5600, null, null, 'F6'],
  ['ELE.DJ20', 'Disjuntor 1P+N 20 A', 'un', 'material', 'MAT-06', 5900, null, null, 'F6'],
  ['ELE.DJ25', 'Disjuntor 1P+N 25 A', 'un', 'material', 'MAT-06', 6300, null, null, 'F6'],
  ['ELE.DJ32', 'Disjuntor 1P+N 32 A', 'un', 'material', 'MAT-06', 6900, null, null, 'F6'],
  ['ELE.DIF', 'Interruptor diferencial 40 A 30 mA', 'un', 'material', 'MAT-06', 28500, null, null, 'F6'],
  ['ELE.Q24', 'Quadro elétrico de 24 módulos', 'un', 'material', 'MAT-06', 46000, null, null, 'F6'],
  ['ELE.LED', 'Luminária LED de embutir 18 W', 'un', 'material', 'MAT-06', 12800, null, null, 'F12'],
  ['ELE.FITA', 'Fita LED 24 V', 'm', 'material', 'MAT-06', 3900, null, null, 'F12'],
  ['ELE.TRF', 'Transformador LED 60 W', 'un', 'material', 'MAT-06', 14500, null, null, 'F12'],
  // Hidráulico
  ['HID.PPR20', 'Tubo PPR PN20 Ø20', 'm', 'material', 'MAT-07', 1050, 'vara 4 m', 4, 'F7'],
  ['HID.PPR25', 'Tubo PPR PN20 Ø25', 'm', 'material', 'MAT-07', 1380, 'vara 4 m', 4, 'F7'],
  ['HID.PPR32', 'Tubo PPR PN20 Ø32', 'm', 'material', 'MAT-07', 2050, 'vara 4 m', 4, 'F7'],
  ['HID.PPR40', 'Tubo PPR PN20 Ø40', 'm', 'material', 'MAT-07', 3100, 'vara 4 m', 4, 'F7'],
  ['HID.APPR', 'Acessório PPR (média)', 'un', 'material', 'MAT-07', 690, null, null, 'F7'],
  ['HID.PVC40', 'Tubo PVC para esgoto Ø40', 'm', 'material', 'MAT-07', 820, 'vara 6 m', 6, 'F7'],
  ['HID.PVC50', 'Tubo PVC para esgoto Ø50', 'm', 'material', 'MAT-07', 1050, 'vara 6 m', 6, 'F7'],
  ['HID.PVC75', 'Tubo PVC para esgoto Ø75', 'm', 'material', 'MAT-07', 1650, 'vara 6 m', 6, 'F7'],
  ['HID.PVC90', 'Tubo PVC para esgoto Ø90', 'm', 'material', 'MAT-07', 2100, 'vara 6 m', 6, 'F7'],
  ['HID.PVC110', 'Tubo PVC para esgoto Ø110', 'm', 'material', 'MAT-07', 2900, 'vara 6 m', 6, 'F7'],
  ['HID.PVC125', 'Tubo PVC para esgoto Ø125', 'm', 'material', 'MAT-07', 3600, 'vara 6 m', 6, 'F7'],
  ['HID.APVC', 'Acessório PVC (média)', 'un', 'material', 'MAT-07', 1350, null, null, 'F7'],
  ['HID.SAN', 'Sanita suspensa com tampa', 'un', 'material', 'MAT-07', 98000, null, null, 'F7'],
  ['HID.AUT', 'Autoclismo de embutir com placa', 'un', 'material', 'MAT-07', 86000, null, null, 'F7'],
  ['HID.LAV', 'Lavatório de pousar', 'un', 'material', 'MAT-07', 54000, null, null, 'F7'],
  ['HID.BAS', 'Base de duche 80×80', 'un', 'material', 'MAT-07', 62000, null, null, 'F7'],
  ['HID.MLV', 'Misturadora de lavatório', 'un', 'material', 'MAT-07', 38500, null, null, 'F7'],
  ['HID.MDU', 'Misturadora termostática de duche', 'un', 'material', 'MAT-07', 96000, null, null, 'F7'],
  ['HID.MCZ', 'Misturadora de cozinha', 'un', 'material', 'MAT-07', 44000, null, null, 'F7'],
  ['HID.SIF', 'Sifão de garrafa', 'un', 'material', 'MAT-07', 6200, null, null, 'F7'],
  // Ferragens
  ['FER.DOB', 'Dobradiça de copo com amortecedor', 'un', 'material', 'MAT-08', 1650, null, null, 'F1'],
  ['FER.DOBP', 'Dobradiça de porta 3D', 'un', 'material', 'MAT-08', 2400, null, null, 'F1'],
  ['FER.CR35', 'Corrediça de extração total 350 mm', 'par', 'material', 'MAT-08', 6800, null, null, 'F1'],
  ['FER.CR45', 'Corrediça de extração total 450 mm', 'par', 'material', 'MAT-08', 7900, null, null, 'F1'],
  ['FER.CR50', 'Corrediça de extração total 500 mm', 'par', 'material', 'MAT-08', 8600, null, null, 'F1'],
  ['FER.P128', 'Puxador em alumínio 128 mm', 'un', 'material', 'MAT-08', 1900, null, null, 'F1'],
  ['FER.P160', 'Puxador em alumínio 160 mm', 'un', 'material', 'MAT-08', 2300, null, null, 'F1'],
  ['FER.P192', 'Puxador em alumínio 192 mm', 'un', 'material', 'MAT-08', 2700, null, null, 'F1'],
  ['FER.PE', 'Pé regulável para móvel', 'un', 'material', 'MAT-08', 620, null, null, 'F1'],
  ['FER.FECH', 'Fechadura de porta interior', 'un', 'material', 'MAT-08', 7800, null, null, 'F1'],
  ['FER.PUXP', 'Conjunto de puxadores de porta', 'un', 'material', 'MAT-08', 12500, null, null, 'F1'],
  ['FER.PAR', 'Parafuso para madeira 4×40', 'un', 'material', 'MAT-08', 18, 'caixa 500 un', 500, 'F1'],
  ['FER.PGC', 'Parafuso para gesso cartonado', 'un', 'material', 'MAT-08', 9, 'caixa 1000 un', 1000, 'F1'],
  ['FER.BUC', 'Bucha de nylon 8 mm', 'un', 'material', 'MAT-08', 22, 'caixa 100 un', 100, 'F1'],
  ['FER.SIL', 'Silicone neutro (cartucho)', 'un', 'material', 'MAT-08', 3200, null, null, 'F1'],
  ['FER.SIST', 'Sistema de portas de correr para roupeiro', 'un', 'material', 'MAT-08', 88000, null, null, 'F1'],
  ['FER.CAB', 'Varão de roupeiro oval com suportes', 'm', 'material', 'MAT-08', 3600, null, null, 'F1'],
  ['FER.ESP', 'Espelho com iluminação LED 80 cm', 'un', 'material', 'MAT-08', 74000, null, null, 'F12'],
  // Impermeabilização e isolamento
  ['IMP.MEM', 'Membrana betuminosa 4 kg/m²', 'm2', 'material', 'MAT-09', 4300, 'rolo 10 m²', 10, 'F3'],
  ['IMP.PRI', 'Primário betuminoso', 'l', 'material', 'MAT-09', 2200, null, null, 'F3'],
  ['IMP.XPS', 'Placa de XPS 40 mm', 'm2', 'material', 'MAT-09', 5800, null, null, 'F11'],
  ['IMP.GES', 'Placa de gesso cartonado 12,5 mm', 'm2', 'material', 'MAT-09', 3700, 'placa 2,88 m²', 2.88, 'F11'],
  // Caixilharia
  ['CXL.ALU', 'Caixilho de alumínio de correr, série média', 'm2', 'material', 'MAT-10', 68000, null, null, 'F10'],
  ['CXL.VD', 'Vidro duplo 4+12+4', 'm2', 'material', 'MAT-10', 29500, null, null, 'F10'],
  ['CXL.CAL', 'Caleira em chapa lacada', 'm', 'material', 'MAT-10', 7800, null, null, 'F9'],
  ['CXL.SUP', 'Suporte de caleira', 'un', 'material', 'MAT-10', 950, null, null, 'F9'],
  ['CXL.PEI', 'Peitoril em pedra', 'm', 'material', 'MAT-10', 14500, null, null, 'F13'],
]

/**
 * Composições: [codigo, descricao, unidade, capitulo, meios auxiliares %, linhas]
 * Linha: [codigo do artigo ou "@codigo" de subcomposição, rendimento]
 */
export type ComposicaoSemente = [string, string, string, string, number, [string, number][]]

export const COMPOSICOES: ComposicaoSemente[] = [
  // Subcomposições (aparecem dentro de outras)
  ['ALV.010', 'Argamassa de cimento e areia ao traço 1:4', 'm3', '04', 0, [['LIG.001', 350], ['LIG.004', 1.05], ['MO.004', 3], ['EQ.001', 0.4]]],
  ['BA.010', 'Betão C25/30 fabricado em obra', 'm3', '03', 0, [['LIG.001', 350], ['LIG.004', 0.45], ['LIG.006', 0.85], ['MO.004', 3.5], ['EQ.001', 0.6]]],
  // 01 Estaleiro
  ['EST.001', 'Montagem e desmontagem de estaleiro', 'vg', '01', 2, [['SV.003', 3], ['MO.001', 16], ['MO.004', 48], ['EQ.003', 2]]],
  ['EST.002', 'Vedação de obra em chapa zincada com 2 m de altura', 'm', '01', 3, [['ACO.102', 2.1], ['MAD.PIN', 0.7], ['MO.006', 0.4], ['MO.004', 0.4]]],
  // 02 Movimento de terras
  ['MT.001', 'Escavação em abertura de caboucos', 'm3', '02', 2, [['EQ.002', 0.12], ['MO.004', 0.5]]],
  ['MT.002', 'Aterro compactado em camadas de 20 cm', 'm3', '02', 2, [['EQ.005', 0.15], ['MO.004', 0.7]]],
  ['MT.003', 'Transporte de terras sobrantes a vazadouro', 'm3', '02', 0, [['SV.001', 1.2], ['EQ.003', 0.06]]],
  // 03 Betão armado
  ['BA.001', 'Betão de limpeza C12/15 com 10 cm', 'm3', '03', 3, [['LIG.001', 250], ['LIG.004', 0.5], ['LIG.007', 0.8], ['MO.002', 1], ['MO.004', 2], ['EQ.001', 0.5]]],
  ['BA.002', 'Betão armado C25/30 em sapatas', 'm3', '03', 4, [['@BA.010', 1.02], ['ACO.012', 55], ['ACO.008', 18], ['ACO.100', 1.2], ['MAD.COF', 1.4], ['MO.005', 4], ['MO.006', 2.5], ['MO.002', 1.5], ['EQ.004', 0.5]]],
  ['BA.003', 'Betão armado C25/30 em pilares', 'm3', '03', 4, [['@BA.010', 1.02], ['ACO.016', 95], ['ACO.008', 32], ['ACO.100', 1.6], ['MAD.COF', 8], ['MO.005', 7], ['MO.006', 8], ['MO.002', 2], ['EQ.004', 0.6], ['SV.002', 0.02]]],
  ['BA.004', 'Betão armado C25/30 em vigas', 'm3', '03', 4, [['@BA.010', 1.02], ['ACO.016', 85], ['ACO.008', 28], ['ACO.100', 1.5], ['MAD.COF', 7], ['MO.005', 6.5], ['MO.006', 7], ['MO.002', 2], ['EQ.004', 0.6]]],
  ['BA.005', 'Laje aligeirada de vigotas e abobadilhas com 20 cm', 'm2', '03', 3, [['BLC.200', 1.85], ['BLC.201', 6.2], ['@BA.010', 0.075], ['ACO.101', 1.05], ['MO.002', 0.6], ['MO.004', 0.9]]],
  // 04 Alvenarias
  ['ALV.001', 'Alvenaria de blocos de cimento 15×20×40', 'm2', '04', 3, [['BLC.015', 12.5], ['@ALV.010', 0.015], ['MO.002', 0.7], ['MO.004', 0.7]]],
  ['ALV.002', 'Alvenaria de blocos de cimento 20×20×40', 'm2', '04', 3, [['BLC.020', 12.5], ['@ALV.010', 0.019], ['MO.002', 0.75], ['MO.004', 0.75]]],
  ['ALV.003', 'Alvenaria de blocos de cimento 10×20×40 em divisórias', 'm2', '04', 3, [['BLC.010', 12.5], ['@ALV.010', 0.01], ['MO.002', 0.6], ['MO.004', 0.6]]],
  ['ALV.004', 'Alvenaria de tijolo cerâmico furado de 11 cm', 'm2', '04', 3, [['BLC.111', 16.5], ['@ALV.010', 0.012], ['MO.002', 0.65], ['MO.004', 0.6]]],
  // 05 Revestimentos
  ['REV.001', 'Reboco interior areado fino em paredes', 'm2', '05', 2, [['@ALV.010', 0.02], ['LIG.008', 1.2], ['MO.002', 0.45], ['MO.004', 0.45]]],
  ['REV.002', 'Reboco exterior com hidrófugo', 'm2', '05', 3, [['@ALV.010', 0.025], ['LIG.009', 0.3], ['MO.002', 0.55], ['MO.004', 0.55]]],
  ['REV.003', 'Revestimento de paredes em azulejo 25×40', 'm2', '05', 2, [['CER.2540', 1.08], ['LIG.002', 5], ['LIG.003', 0.4], ['MO.013', 0.8], ['MO.004', 0.4]]],
  ['REV.004', 'Teto falso em gesso cartonado', 'm2', '05', 3, [['IMP.GES', 1.05], ['ACO.103', 3.2], ['FER.PGC', 18], ['MO.007', 0.6], ['MO.004', 0.3]]],
  ['REV.005', 'Revestimento de paredes em azulejo retificado 30×60', 'm2', '05', 2, [['CER.3060', 1.07], ['LIG.002', 5.5], ['LIG.003', 0.35], ['MO.013', 0.9], ['MO.004', 0.4]]],
  // 06 Pavimentos
  ['PAV.001', 'Betonilha de regularização com 5 cm', 'm2', '06', 2, [['@ALV.010', 0.052], ['MO.002', 0.3], ['MO.004', 0.3]]],
  ['PAV.002', 'Pavimento em mosaico porcelânico 60×60', 'm2', '06', 2, [['CER.6060', 1.06], ['LIG.002', 5], ['LIG.003', 0.3], ['MO.013', 0.7], ['MO.004', 0.35]]],
  ['PAV.003', 'Pavimento em mosaico cerâmico 45×45', 'm2', '06', 2, [['CER.4545', 1.06], ['LIG.002', 4.5], ['LIG.003', 0.3], ['MO.013', 0.65], ['MO.004', 0.35]]],
  ['PAV.004', 'Rodapé cerâmico de 8 cm', 'm', '06', 2, [['CER.ROD', 1.05], ['LIG.002', 0.5], ['MO.013', 0.15]]],
  ['PAV.005', 'Pavimento flutuante laminado AC4', 'm2', '06', 2, [['CER.LAM', 1.06], ['MO.007', 0.35]]],
  // 07 Coberturas
  ['COB.001', 'Impermeabilização com membrana betuminosa dupla', 'm2', '07', 3, [['IMP.MEM', 2.3], ['IMP.PRI', 0.3], ['MO.017', 0.35], ['MO.004', 0.2]]],
  ['COB.002', 'Isolamento térmico com XPS de 40 mm', 'm2', '07', 2, [['IMP.XPS', 1.05], ['MO.002', 0.15]]],
  ['COB.003', 'Caleira em chapa lacada', 'm', '07', 3, [['CXL.CAL', 1.05], ['CXL.SUP', 2], ['MO.014', 0.4]]],
  // 08 Carpintarias e caixilharias
  ['CX.001', 'Porta interior em MDF lacado 80×210', 'un', '08', 2, [['MAD.PORT', 1], ['FER.DOBP', 3], ['FER.FECH', 1], ['FER.PUXP', 1], ['MO.007', 3]]],
  ['CX.002', 'Janela de alumínio de correr com vidro duplo', 'm2', '08', 3, [['CXL.ALU', 1], ['CXL.VD', 0.85], ['FER.SIL', 0.3], ['MO.014', 1.5]]],
  ['CX.003', 'Porta de entrada blindada', 'un', '08', 2, [['MAD.BLIN', 1], ['MO.007', 5], ['MO.004', 2]]],
  ['CX.004', 'Peitoril em pedra', 'm', '08', 2, [['CXL.PEI', 1.02], ['FER.SIL', 0.2], ['MO.002', 0.4]]],
  // 09 Instalações elétricas
  ['ELE.001', 'Ponto de luz com interruptor simples', 'un', '09', 3, [['ELE.C15', 9], ['ELE.VD20', 4.5], ['ELE.CXD', 0.5], ['ELE.CXA', 1], ['ELE.INT1', 1], ['MO.008', 1.2], ['MO.009', 0.6]]],
  ['ELE.002', 'Tomada schuko com circuito', 'un', '09', 3, [['ELE.C25', 12], ['ELE.VD20', 5], ['ELE.CXA', 1], ['ELE.TOM', 1], ['MO.008', 1], ['MO.009', 0.5]]],
  ['ELE.003', 'Quadro elétrico de 24 módulos equipado', 'un', '09', 2, [['ELE.Q24', 1], ['ELE.DJ16', 8], ['ELE.DJ20', 3], ['ELE.DIF', 2], ['MO.008', 6], ['MO.009', 3]]],
  ['ELE.004', 'Luminária LED de embutir 18 W', 'un', '09', 2, [['ELE.LED', 1], ['MO.008', 0.4]]],
  ['ELE.005', 'Alimentação ao quadro em cabo XV 5G6', 'm', '09', 3, [['ELE.XV5', 1.05], ['ELE.VD25', 1.05], ['MO.008', 0.25], ['MO.009', 0.25]]],
  // 10 Águas e esgotos
  ['HID.001', 'Rede de abastecimento em PPR Ø20', 'm', '10', 3, [['HID.PPR20', 1.05], ['HID.APPR', 0.4], ['MO.010', 0.35], ['MO.011', 0.35]]],
  ['HID.002', 'Rede de esgotos em PVC Ø110', 'm', '10', 3, [['HID.PVC110', 1.05], ['HID.APVC', 0.3], ['MO.010', 0.4], ['MO.011', 0.4]]],
  ['HID.003', 'Rede de esgotos em PVC Ø50', 'm', '10', 3, [['HID.PVC50', 1.05], ['HID.APVC', 0.35], ['MO.010', 0.3], ['MO.011', 0.3]]],
  ['HID.004', 'Sanita suspensa com autoclismo de embutir', 'un', '10', 2, [['HID.SAN', 1], ['HID.AUT', 1], ['MO.010', 4], ['MO.011', 2]]],
  ['HID.005', 'Lavatório com misturadora e sifão', 'un', '10', 2, [['HID.LAV', 1], ['HID.MLV', 1], ['HID.SIF', 1], ['MO.010', 2.5]]],
  ['HID.006', 'Base de duche com misturadora termostática', 'un', '10', 2, [['HID.BAS', 1], ['HID.MDU', 1], ['HID.SIF', 1], ['MO.010', 3.5], ['MO.011', 1]]],
  // 11 Pinturas
  ['PIN.001', 'Pintura interior de paredes com tinta plástica, duas demãos', 'm2', '11', 2, [['TIN.004', 0.1], ['TIN.001', 0.25], ['TIN.007', 0.1], ['MO.012', 0.25]]],
  ['PIN.002', 'Pintura exterior com tinta acrílica, duas demãos', 'm2', '11', 3, [['TIN.004', 0.12], ['TIN.003', 0.3], ['MO.012', 0.3]]],
  ['PIN.003', 'Pintura de tetos com tinta plástica mate', 'm2', '11', 2, [['TIN.004', 0.1], ['TIN.001', 0.22], ['MO.012', 0.3]]],
  ['PIN.004', 'Esmalte em portas e caixilhos', 'm2', '11', 2, [['TIN.005', 0.2], ['TIN.007', 0.2], ['MO.012', 0.45]]],
  // 12 Arranjos exteriores
  ['EXT.001', 'Pavimento exterior em blocos de betão (pavê)', 'm2', '12', 2, [['PAV.PAV', 1.03], ['LIG.004', 0.05], ['MO.002', 0.35], ['MO.004', 0.35], ['EQ.005', 0.05]]],
  ['EXT.002', 'Lancil de betão assente em fundação', 'm', '12', 2, [['PAV.LAN', 1.02], ['@ALV.010', 0.01], ['MO.002', 0.3], ['MO.004', 0.3]]],
  // M1 Cozinhas
  ['MOB.001', 'Módulo base de cozinha 600 mm', 'un', 'M1', 2, [['MAD.ML16.1', 1.6], ['MAD.LAC19', 0.45], ['MAD.ORL22', 6], ['FER.DOB', 2], ['FER.PE', 4], ['FER.P160', 1], ['FER.PAR', 24], ['MO.015', 3.5], ['MO.016', 1]]],
  ['MOB.002', 'Módulo superior de cozinha 800 mm', 'un', 'M1', 2, [['MAD.ML16.1', 1.3], ['MAD.LAC19', 0.55], ['MAD.ORL22', 6.5], ['FER.DOB', 4], ['FER.P160', 2], ['FER.PAR', 20], ['MO.015', 3], ['MO.016', 1]]],
  ['MOB.003', 'Coluna de forno 600 mm', 'un', 'M1', 2, [['MAD.ML19.1', 3.2], ['MAD.LAC19', 0.9], ['MAD.ORL22', 11], ['FER.DOB', 4], ['FER.PE', 4], ['FER.P160', 2], ['FER.PAR', 36], ['MO.015', 6], ['MO.016', 1.5]]],
  ['MOB.004', 'Bancada em quartzo compacto 20 mm', 'm', 'M1', 2, [['MAD.QTZ', 1], ['FER.SIL', 0.4], ['MO.016', 1.2]]],
  ['MOB.005', 'Módulo de três gavetas 600 mm', 'un', 'M1', 2, [['MAD.ML16.1', 2.1], ['MAD.LAC19', 0.5], ['MAD.ORL22', 9], ['FER.CR50', 3], ['FER.PE', 4], ['FER.P160', 3], ['FER.PAR', 30], ['MO.015', 4.5], ['MO.016', 1]]],
  // M2 Roupeiros
  ['MOB.010', 'Roupeiro de portas de correr com 2400 mm', 'un', 'M2', 2, [['MAD.ML19.2', 7.8], ['MAD.ML16.1', 4.2], ['MAD.ORL22', 26], ['FER.SIST', 1], ['FER.CAB', 2.3], ['FER.PE', 6], ['FER.PAR', 60], ['MO.015', 9], ['MO.016', 4]]],
  ['MOB.011', 'Módulo interior de roupeiro com gavetas', 'un', 'M2', 2, [['MAD.ML16.1', 2.6], ['MAD.ORL22', 10], ['FER.CR45', 3], ['FER.PAR', 30], ['MO.015', 3.5], ['MO.016', 1]]],
  ['MOB.012', 'Closet aberto por metro linear', 'm', 'M2', 2, [['MAD.ML19.3', 3.4], ['MAD.ORL45', 8], ['FER.CAB', 1], ['FER.BUC', 8], ['FER.PAR', 24], ['MO.015', 3], ['MO.016', 1.5]]],
  // M3 Casas de banho
  ['MOB.020', 'Móvel de lavatório suspenso 800 mm em MDF hidrófugo', 'un', 'M3', 2, [['MAD.HID19', 1.9], ['MAD.LAC19', 0.6], ['MAD.ORL22', 7], ['FER.CR45', 2], ['FER.P192', 2], ['FER.BUC', 6], ['MO.015', 4], ['MO.016', 1.5]]],
  ['MOB.021', 'Espelho com iluminação LED', 'un', 'M3', 2, [['FER.ESP', 1], ['FER.BUC', 4], ['MO.016', 1]]],
  // M4 Sala e escritório
  ['MOB.030', 'Móvel de TV suspenso com 2000 mm', 'un', 'M4', 2, [['MAD.ML19.3', 2.8], ['MAD.LAC19', 1.1], ['MAD.ORL22', 12], ['FER.CR45', 2], ['FER.DOB', 4], ['FER.BUC', 10], ['MO.015', 7], ['MO.016', 2]]],
  ['MOB.031', 'Secretária com bloco de gavetas', 'un', 'M4', 2, [['MAD.ML19.2', 2.6], ['MAD.ORL45', 9], ['FER.CR45', 3], ['FER.P128', 3], ['FER.PAR', 32], ['MO.015', 6], ['MO.016', 1.5]]],
  ['MOB.032', 'Estante modular por metro linear', 'm', 'M4', 2, [['MAD.ML19.4', 3.1], ['MAD.ORL22', 9], ['FER.BUC', 6], ['FER.PAR', 20], ['MO.015', 2.5], ['MO.016', 1]]],
  ['MOB.033', 'Balcão de receção lacado', 'm', 'M4', 3, [['MAD.MDF19', 3.6], ['TIN.009', 1.4], ['MAD.QTZ', 0.6], ['FER.PAR', 40], ['MO.015', 9], ['MO.012', 3], ['MO.016', 2]]],
  // M5 Montagem
  ['MOB.040', 'Transporte e montagem em obra', 'vg', 'M5', 0, [['SV.004', 1], ['MO.016', 24]]],
  ['MOB.041', 'Revestimento de parede em painel ripado', 'm2', 'M5', 2, [['MAD.RIP', 1.05], ['MAD.MDF16', 1.05], ['FER.BUC', 6], ['MO.015', 1.6], ['MO.016', 0.8]]],
  ['MOB.042', 'Iluminação em fita LED embutida', 'm', 'M5', 2, [['ELE.FITA', 1.05], ['ELE.TRF', 0.15], ['MO.008', 0.4]]],
]

/** Artigos criados à mão pela equipa (origem manual). */
export const ARTIGOS_MANUAIS = new Set(['MAD.RIP', 'FER.ESP', 'ELE.FITA', 'MAD.QTZ'])

/** Composições BC3 que entram como "manual" (criadas pela equipa). */
export const COMPOSICOES_MANUAIS = new Set(['PAV.005', 'MOB.033', 'MOB.041', 'MOB.042', 'CX.004'])

/** Artigos que, no fim da semente, ficam sem preço, só com preço por confirmar, ou com preço antigo. */
export const DEMO_SEM_PRECO = ['MAD.RIP', 'ELE.TRF', 'SV.002']
export const DEMO_POR_CONFIRMAR = ['MAD.QTZ', 'FER.ESP', 'IMP.MEM', 'ELE.XV16']
export const DEMO_PRECO_ANTIGO = ['FER.SIST', 'MAD.LAC19', 'HID.BAS', 'TIN.009', 'ELE.Q24', 'CXL.PEI', 'LIG.010', 'BLC.115', 'MAD.CTP18', 'HID.PVC125', 'FER.CR35']

/** Pares BC3 ↔ Odoo: [codigo BC3, nome no Odoo, id do produto no Odoo, confiança, estado] */
export const PARES_ODOO: [string, string, number, number, 'proposta' | 'confirmada' | 'rejeitada'][] = [
  ['LIG.001', 'CIMENTO CEM II 42.5R SC 50KG', 10431, 0.97, 'confirmada'],
  ['BLC.015', 'BLOCO CIMENTO 15X20X40', 10518, 0.95, 'confirmada'],
  ['ACO.012', 'VARAO NERVURADO A500 12MM 12M', 10622, 0.93, 'confirmada'],
  ['LIG.004', 'AREIA LAVADA M3', 10433, 0.91, 'proposta'],
  ['LIG.006', 'BRITA N.1 M3', 10435, 0.89, 'proposta'],
  ['ACO.008', 'VARAO NERVURADO 8MM', 10619, 0.88, 'proposta'],
  ['ACO.016', 'VARAO NERV. 16 MM BARRA', 10625, 0.86, 'proposta'],
  ['TIN.001', 'TINTA PLASTICA BRANCA MATE 15L', 11208, 0.84, 'proposta'],
  ['ELE.C25', 'CABO H07VU 2.5MM ROLO', 11640, 0.83, 'proposta'],
  ['ELE.C15', 'FIO ELETRICO 1,5 MM2', 11638, 0.79, 'proposta'],
  ['HID.PVC110', 'TUBO PVC ESGOTO 110 VARA 6M', 11902, 0.77, 'proposta'],
  ['CER.6060', 'PORCELANICO 60X60 CINZA', 12215, 0.71, 'proposta'],
  ['MAD.MDF16', 'PLACA MDF 16MM 2750X1830', 12544, 0.68, 'proposta'],
  ['FER.DOB', 'DOBRADICA COPO 35MM SOFT', 12807, 0.64, 'proposta'],
  ['LIG.002', 'COLA AZULEJO CINZA 25KG', 10440, 0.58, 'proposta'],
  ['HID.PPR20', 'TUBO PPR 20 PN20 4M', 11870, 0.55, 'rejeitada'],
  ['ELE.TOM', 'TOMADA SCHUKO BRANCA', 11702, 0.52, 'proposta'],
  ['TIN.004', 'PRIMARIO AQUOSO 15L', 11214, 0.49, 'rejeitada'],
]

/** Artigos só do Odoo (sem par no BC3), para a pesquisa "Ligar a artigo do Odoo". */
export const SO_ODOO: [string, string, number, string][] = [
  ['ODOO-13020', 'LUVA PVC 110', 13020, 'un'],
  ['ODOO-13021', 'CURVA PVC 110 87 GRAUS', 13021, 'un'],
  ['ODOO-13104', 'FITA METRICA 8M', 13104, 'un'],
  ['ODOO-13188', 'DISCO CORTE FERRO 230', 13188, 'un'],
  ['ODOO-13245', 'LUVAS DE PROTECAO', 13245, 'par'],
  ['ODOO-13311', 'SILICONE TRANSPARENTE 280ML', 13311, 'un'],
  ['ODOO-13402', 'ESPUMA POLIURETANO 750ML', 13402, 'un'],
  ['ODOO-13450', 'PARAFUSO AUTOROSCANTE 4.2X19', 13450, 'un'],
]
