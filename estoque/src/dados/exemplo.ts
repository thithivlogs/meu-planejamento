// Tudo aqui é fictício: materiais, saldos, mesas e pessoas.
import type { Ficha, Vendedor } from '../tipos'

type Linha = [codigo: string, nome: string, marca: string, categoria: string, dimensoes: string, multiplo: number, minimo: number, saldos: [string, number, number][], extra?: Partial<Ficha>]

const V = 'Verão na Orla', H = 'Happy Hour', C = 'Churrasco em Casa', S = 'Sempre em linha'

const linhas: Linha[] = [
  ['CT-1001', 'Cartaz A2 Happy Hour', 'Heineken', 'Cartaz', '42 × 59,4 cm', 10, 40, [[H, 480, 60]], { observacoes: 'Papel couché 170 g. Vai enrolado, em tubo com 10.' }],
  ['BD-3001', 'Balde de gelo 5 litros', 'Heineken', 'Balde', '23 × 22 cm', 1, 12, [[H, 60, 14], [V, 30, 6]], { novo: true, limite: 12, observacoes: 'Cabem 5 garrafas long neck com gelo.' }],
  ['OB-6001', 'Ombrelone 2 m', 'Praya', 'Ombrelone', '200 × 230 cm', 1, 4, [[V, 22, 5]], { novo: true, limite: 2, observacoes: 'Acompanha base. Precisa de veículo com bagageiro.' }],
  ['BC-5001', 'Bolacha de chopp redonda', 'Heineken', 'Bolacha de chopp', '9,5 cm de diâmetro', 10, 200, [[S, 2400, 350]], { observacoes: 'Pacote com 10 unidades.' }],
  ['CT-1002', 'Cartaz A3 combo churrasco', 'Amstel', 'Cartaz', '29,7 × 42 cm', 10, 40, [[C, 320, 20]]],
  ['BJ-4001', 'Bandeja redonda antiderrapante', 'Amstel', 'Bandeja', '35 cm de diâmetro', 1, 10, [[S, 74, 12]], { limite: 6 }],
  ['CP-1201', 'Copo caldereta 350 ml', 'Baden Baden', 'Copo', '8 × 15 cm', 6, 24, [[H, 288, 48]], { novo: true, observacoes: 'Caixa com 6. Frágil.' }],
  ['CT-1003', 'Cartaz A2 verão', 'Devassa', 'Cartaz', '42 × 59,4 cm', 10, 40, [[V, 260, 30], [C, 90, 0]], { novo: true }],
  ['AG-2001', 'Adesivo de geladeira porta inteira', 'Heineken', 'Adesivo de geladeira', '60 × 150 cm', 1, 8, [[S, 46, 9]], { observacoes: 'Confira se a porta é de 1 folha antes de pedir.' }],
  ['DP-9001', 'Display de chão 4 bandejas', 'Heineken', 'Display', '45 × 35 × 160 cm', 1, 5, [[H, 9, 6]], { limite: 2, observacoes: 'Vai desmontado. Montagem em 5 minutos.' }],
  ['FG-8001', 'Faixa de gôndola 1 m', 'Glacial', 'Faixa de gôndola', '100 × 6 cm', 10, 50, [[S, 640, 90]]],
  ['CM-1101', 'Camisa do promotor', 'Amstel', 'Camisa', 'Tamanho M', 1, 6, [[C, 34, 8]], { limite: 4 }],
  ['BD-3003', 'Balde acrílico translúcido', 'Praya', 'Balde', '24 × 20 cm', 1, 8, [[V, 38, 4]], { limite: 8 }],
  ['BN-7001', 'Banner roll-up', 'Tiger', 'Banner', '80 × 200 cm', 1, 3, [[H, 14, 3]], { limite: 1, observacoes: 'Material de empréstimo: devolver depois da ação.' }],
  ['BC-5002', 'Bolacha de chopp quadrada', 'Baden Baden', 'Bolacha de chopp', '9,5 × 9,5 cm', 10, 200, [[H, 900, 120], [S, 400, 0]]],
  ['BD-3002', 'Balde de alumínio 8 litros', 'Amstel', 'Balde', '27 × 25 cm', 1, 10, [[C, 18, 11]], { limite: 6 }],
  ['DP-9002', 'Display de balcão', 'Glacial', 'Display', '40 × 30 × 55 cm', 1, 6, [[S, 25, 4]], { limite: 3 }],
  ['BN-7002', 'Banner em lona com madeira', 'FYS', 'Banner', '90 × 120 cm', 1, 5, [[V, 31, 6]], { novo: true }],
  ['OB-6002', 'Ombrelone 2,4 m', 'Devassa', 'Ombrelone', '240 × 240 cm', 1, 3, [[V, 12, 12]], { limite: 2 }],
  ['BJ-4002', 'Bandeja retangular de madeira', 'Baden Baden', 'Bandeja', '45 × 30 cm', 1, 6, [[H, 11, 6]], { limite: 4 }],
  ['CP-1202', 'Copo long drink 300 ml', 'FYS', 'Copo', '6 × 16 cm', 6, 24, [[V, 150, 18]]],
  ['CM-1102', 'Camisa polo da equipe', 'Tiger', 'Camisa', 'Tamanho G', 1, 6, [[S, 21, 2]], { limite: 2 }],
  ['FG-8002', 'Faixa de gôndola 60 cm', 'FYS', 'Faixa de gôndola', '60 × 6 cm', 10, 50, [[V, 47, 0]], { observacoes: 'Pacote com 10. Combina com o banner em lona.' }],
  ['AG-2002', 'Adesivo de geladeira testeira', 'Tiger', 'Adesivo de geladeira', '60 × 20 cm', 1, 10, [[S, 0, 0]]],
]

/** Exemplos com a quantidade oculta para o vendedor. */
const OCULTOS = ['OB-6001', 'DP-9001', 'CM-1101', 'BN-7001']

export const MATERIAIS: Ficha[] = linhas.map(([codigo, nome, marca, categoria, dimensoes, multiplo, minimo, saldos, extra], i) => ({
  codigo, nome, marca, categoria, dimensoes, multiplo, minimo,
  mostrarQuantidade: !OCULTOS.includes(codigo),
  criadoEm: new Date(Date.UTC(2026, 10, 28 - i)).toISOString(),
  saldos: saldos.map(([campanha, total, reservado]) => ({ campanha, total, reservado })),
  ...extra,
}))

const nomes: Record<string, string[]> = {
  'Mesa 1': ['Aline Prado', 'Bento Farias', 'Caio Moura', 'Dora Lins', 'Edson Vale', 'Flávia Reis'],
  'Mesa 2': ['Gil Nazaré', 'Helena Couto', 'Ivo Barreto', 'Jade Pires', 'Kléber Assis'],
  'Mesa 3': ['Lia Monteiro', 'Murilo Sá', 'Nina Duarte', 'Otávio Brito', 'Paula Siqueira', 'Quirino Alves'],
  'Mesa 4': ['Rita Bastos', 'Saulo Freire', 'Talita Nunes', 'Ulisses Rocha', 'Vera Campos'],
  'Mesa 5': ['Wagner Leal', 'Xênia Matos', 'Yuri Peixoto', 'Zilda Ramos', 'Davi Torres'],
}
export const EQUIPE: Vendedor[] = Object.entries(nomes).flatMap(([mesa, l], m) => l.map((nome, i) => ({ id: `v${m + 1}${i + 1}`, nome, mesa })))
export const CODIGO_DEMO = 'TRADE26'
