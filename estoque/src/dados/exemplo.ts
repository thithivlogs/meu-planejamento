// Tudo aqui é fictício: materiais, saldos, mesas e pessoas.
import type { Ficha } from '../tipos'

type Linha = [codigo: string, nome: string, marca: string, categoria: string, dimensoes: string, multiplo: number, minimo: number, saldos: [string, number, number][], extra?: Partial<Ficha>]

const V = 'Verão na Orla', H = 'Happy Hour', C = 'Churrasco em Casa', S = 'Sempre em linha'

const linhas: Linha[] = [
  ['CT-1001', 'Cartaz A2 Happy Hour', 'Heineken', 'Cartaz', '42 × 59,4 cm', 1, 40, [[H, 480, 60]], { observacoes: 'Papel couché 170 g. Vai enrolado, em tubo.' }],
  ['BD-3001', 'Balde de gelo 5 litros', 'Heineken', 'Balde', '23 × 22 cm', 1, 12, [[H, 60, 14], [V, 30, 6]], { novo: true, limite: 12, observacoes: 'Cabem 5 garrafas long neck com gelo.' }],
  ['OB-6001', 'Ombrelone 2 m', 'Praya', 'Ombrelone', '200 × 230 cm', 1, 4, [[V, 22, 5]], { novo: true, limite: 2, observacoes: 'Acompanha base. Precisa de veículo com bagageiro.' }],
  ['BC-5001', 'Bolacha de chopp redonda', 'Heineken', 'Bolacha de chopp', '9,5 cm de diâmetro', 1, 200, [[S, 2400, 350]], {}],
  ['CT-1002', 'Cartaz A3 combo churrasco', 'Amstel', 'Cartaz', '29,7 × 42 cm', 1, 40, [[C, 320, 20]]],
  ['BJ-4001', 'Bandeja redonda antiderrapante', 'Amstel', 'Bandeja', '35 cm de diâmetro', 1, 10, [[S, 74, 12]], { limite: 6 }],
  ['CP-1201', 'Copo caldereta 350 ml', 'Baden Baden', 'Copo', '8 × 15 cm', 1, 24, [[H, 288, 48]], { novo: true, observacoes: 'Frágil. Leve em caixa.' }],
  ['CT-1003', 'Cartaz A2 verão', 'Devassa', 'Cartaz', '42 × 59,4 cm', 1, 40, [[V, 260, 30], [C, 90, 0]], { novo: true }],
  ['AG-2001', 'Adesivo de geladeira porta inteira', 'Heineken', 'Adesivo de geladeira', '60 × 150 cm', 1, 8, [[S, 46, 9]], { observacoes: 'Confira se a porta é de 1 folha antes de pedir.' }],
  ['DP-9001', 'Display de chão 4 bandejas', 'Heineken', 'Display', '45 × 35 × 160 cm', 1, 5, [[H, 9, 6]], { limite: 2, observacoes: 'Vai desmontado. Montagem em 5 minutos.' }],
  ['FG-8001', 'Faixa de gôndola 1 m', 'Glacial', 'Faixa de gôndola', '100 × 6 cm', 1, 50, [[S, 640, 90]]],
  ['CM-1101', 'Camisa do promotor', 'Amstel', 'Camisa', 'Tamanho M', 1, 6, [[C, 34, 8]], { limite: 4 }],
  ['BD-3003', 'Balde acrílico translúcido', 'Praya', 'Balde', '24 × 20 cm', 1, 8, [[V, 38, 4]], { limite: 8 }],
  ['BN-7001', 'Banner roll-up', 'Tiger', 'Banner', '80 × 200 cm', 1, 3, [[H, 14, 3]], { limite: 1, observacoes: 'Material de empréstimo: devolver depois da ação.' }],
  ['BC-5002', 'Bolacha de chopp quadrada', 'Baden Baden', 'Bolacha de chopp', '9,5 × 9,5 cm', 1, 200, [[H, 900, 120], [S, 400, 0]]],
  ['BD-3002', 'Balde de alumínio 8 litros', 'Amstel', 'Balde', '27 × 25 cm', 1, 10, [[C, 18, 11]], { limite: 6 }],
  ['DP-9002', 'Display de balcão', 'Glacial', 'Display', '40 × 30 × 55 cm', 1, 6, [[S, 25, 4]], { limite: 3 }],
  ['BN-7002', 'Banner em lona com madeira', 'FYS', 'Banner', '90 × 120 cm', 1, 5, [[V, 31, 6]], { novo: true }],
  ['OB-6002', 'Ombrelone 2,4 m', 'Devassa', 'Ombrelone', '240 × 240 cm', 1, 3, [[V, 12, 12]], { limite: 2 }],
  ['BJ-4002', 'Bandeja retangular de madeira', 'Baden Baden', 'Bandeja', '45 × 30 cm', 1, 6, [[H, 11, 6]], { limite: 4 }],
  ['CP-1202', 'Copo long drink 300 ml', 'FYS', 'Copo', '6 × 16 cm', 1, 24, [[V, 150, 18]]],
  ['CM-1102', 'Camisa polo da equipe', 'Tiger', 'Camisa', 'Tamanho G', 1, 6, [[S, 21, 2]], { limite: 2 }],
  ['FG-8002', 'Faixa de gôndola 60 cm', 'FYS', 'Faixa de gôndola', '60 × 6 cm', 1, 50, [[V, 47, 0]], { observacoes: 'Combina com o banner em lona.' }],
  ['AG-2002', 'Adesivo de geladeira testeira', 'Tiger', 'Adesivo de geladeira', '60 × 20 cm', 1, 10, [[S, 0, 0]]],
]

/** Exemplos com a quantidade oculta para o vendedor. */
const OCULTOS = ['OB-6001', 'DP-9001', 'CM-1101', 'BN-7001']

const CANAIS: Record<string, Record<string, number>> = { 'BD-3001': { Mercearia: 6 }, 'OB-6001': { Mercearia: 0, Supermercado: 0 } }
const CUSTO: Record<string, number> = { CT: 2.4, BD: 38, OB: 289, BC: 0.35, BJ: 42, CP: 6.9, AG: 54, DP: 176, FG: 3.1, CM: 47, BN: 119 }
const texto = (d: Date) => d.toISOString().slice(0, 10)
const dia = (n: number) => texto(new Date(Date.now() + n * 864e5))

const SETORES = [
  ['201', 'Helena Couto', 'Mesa 2'], ['202', 'Gil Nazaré', 'Mesa 2'], ['203', 'Ivo Barreto', 'Mesa 2'], ['101', 'Aline Prado', 'Mesa 1'], ['102', 'Bento Farias', 'Mesa 1'], ['301', 'Lia Monteiro', 'Mesa 3'],
]
const CLIENTES = [
  ['10422', 'Bar do Porto', 'Porto Bebidas Ltda', 'Bar', '201'], ['10437', 'Mercadinho Lua Nova', 'L. N. Comércio', 'Mercearia', '201'], ['10455', 'Restaurante Maré Alta', 'Maré Alta Refeições', 'Restaurante', '201'], ['10460', 'Conveniência Trevo', 'Trevo Combustíveis', 'Conveniência', '201'],
  ['20311', 'Boteco da Praça', 'Praça Lanches', 'Bar', '202'], ['20318', 'Super Estrela Azul', 'Estrela Azul Supermercados', 'Supermercado', '202'], ['30125', 'Quiosque Areia Fina', 'Areia Fina Bar', 'Quiosque', '101'],
]

/** Monta as mesmas abas da planilha de verdade, com dados inventados. */
export function planilhaDeExemplo(): Record<string, Record<string, unknown>[]> {
  const nome = (c: string) => linhas.find((l) => l[0] === c)![1], custo = (c: string) => CUSTO[c.slice(0, 2)]
  const Pedidos: Record<string, unknown>[] = [], Saidas: Record<string, unknown>[] = [], reserva = new Map<string, number>()
  const pedido = (n: number, setor: string, pdv: string, haDias: number, status: string, saida: string, itens: [string, number][], mais = {}) => {
    const numero = `TR-00${n}`, [, vendedor, mesa] = SETORES.find((x) => x[0] === setor)!, [, fantasia, cliente, canal] = CLIENTES.find((x) => x[0] === pdv)!
    const comum = { setor, vendedor, mesa, pdv, fantasia, cliente, canal, criado_em: new Date(Date.now() - haDias * 864e5).toISOString() }
    Pedidos.push({ ...comum, numero, chave: `ex${n}`, status, fora_da_base: false, repetido: '', precisa_em: '', saida_em: saida, observacao: '', motivo: '', nota: '', ...mais })
    itens.forEach(([codigo, quantidade], i) => {
      const campanha = linhas.find((l) => l[0] === codigo)![7][0][0], aberto = ['Recebido', 'Em separação', 'Pronto para retirada'].includes(status)
      if (aberto) reserva.set(codigo, (reserva.get(codigo) ?? 0) + quantidade)
      Saidas.push({ ...comum, id: `${numero}/${i + 1}`, pedido: numero, situacao: status === 'Recebido' ? 'Pedido novo' : aberto ? 'Programado' : status, data: saida, codigo, material: nome(codigo), quantidade, custo: custo(codigo), valor: Math.round(quantidade * custo(codigo) * 100) / 100, origem: JSON.stringify([{ campanha, quantidade }]) })
    })
  }
  pedido(37, '201', '10437', 12, 'Entregue', dia(-10), [['CT-1001', 20], ['FG-8001', 30]])
  pedido(38, '202', '20318', 8, 'Entregue', dia(-6), [['DP-9001', 1], ['CT-1002', 15]])
  pedido(39, '201', '10422', 6, 'Recusado', '', [['BN-7001', 1]], { motivo: 'O banner está emprestado até sexta. Peça de novo na semana que vem.' })
  pedido(40, '201', '10422', 1, 'Em separação', dia(1), [['BJ-4001', 4], ['BC-5001', 100]])
  pedido(41, '202', '20311', 0.1, 'Recebido', '', [['BD-3001', 4], ['CT-1001', 10]], { observacao: 'É para a reabertura no sábado.', precisa_em: dia(3) })
  const historico = (pdv: string, codigo: string, quantidade: number, situacao: string, data: string, mais = {}) => {
    const [, fantasia, cliente, canal, setor] = CLIENTES.find((x) => x[0] === pdv)!
    Saidas.push({ id: `H|${pdv}|${codigo}|${quantidade}|1`, pedido: '', situacao, data, setor, vendedor: SETORES.find((x) => x[0] === setor)![1], mesa: '', pdv, fantasia, cliente, canal, codigo, material: nome(codigo), quantidade, custo: custo(codigo), valor: Math.round(quantidade * custo(codigo) * 100) / 100, origem: '', criado_em: new Date(Date.now() - 9 * 864e5).toISOString(), ...mais })
  }
  historico('10422', 'BD-3001', 6, 'Entregue', dia(-48)); historico('10455', 'OB-6001', 2, 'Entregue', dia(-73)); historico('10460', 'AG-2001', 1, 'Aguardando estoque', ''); historico('30125', 'OB-6001', 2, 'Entregue', dia(-30))
  historico('10437', 'BC-5001', 40, 'Programado', dia(1), { nota: 'Vai junto com o cartaz', carro: 'ABC1D23', motorista: 'Nivaldo' }); historico('20318', 'DP-9002', 2, 'Programado', ''); historico('20311', 'CT-1003', 20, 'Verificar', '', { nota: 'Confirmar com a mesa' })
  return {
    Hierarquia: SETORES.map(([setor, vendedor, mesa]) => ({ setor, vendedor, mesa, pin: '', ativo: true })),
    Equipe: [{ nome: NOME_DEMO, funcao: 'Supervisão', pin: '' }],
    Clientes: CLIENTES.map(([codigo, fantasia, n, canal, setor]) => ({ codigo, fantasia, nome: n, canal, setor })),
    Materiais: linhas.map(([codigo, n, marca, categoria, dimensoes, multiplo, minimo, , extra], i) => ({ codigo, nome: n, marca, categoria, dimensoes, observacoes: extra?.observacoes ?? '', custo: custo(codigo), minimo, multiplo, limite: extra?.limite ?? 0, novo: !!extra?.novo, mostrar: !OCULTOS.includes(codigo), ativo: true, foto: '', criado_em: new Date(Date.UTC(2026, 10, 28 - i)).toISOString(), medida: codigo === 'BC-5002' ? 'Pacote' : 'Unidade', caixa: codigo.startsWith('CP-') ? 24 : 0, embalagem: codigo.startsWith('CP-') ? 'Caixa' : '', canais: CANAIS[codigo] ? JSON.stringify(CANAIS[codigo]) : '' })),
    Estoque: linhas.flatMap(([codigo, , , , , , , saldos]) => saldos.map(([campanha, total, reservado], i) => ({ codigo, campanha, total, reservado: reservado + (i ? 0 : reserva.get(codigo) ?? 0) }))),
    Pedidos, Saidas, Movimentos: [], Fotos: [],
  }
}
export const CODIGO_DEMO = '201'
export const NOME_DEMO = 'Marina Sales'
