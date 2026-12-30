import { describe, expect, it } from 'vitest'
import { converter, dataIso, lerTexto, mapear, montarAbas, numero, porPdv, situacao, veredito } from './excel'
import type { Ficha, Saida } from '../tipos'

const ler = (tipo: Parameters<typeof mapear>[0], t: string) => { const l = lerTexto(t), m = mapear(tipo, l); return { m, ...converter(tipo, l, m.linha, m.mapa) } }

describe('planilhas que entram', () => {
  it('acha o cabeçalho mesmo com título em cima', () => {
    const r = ler('clientes', 'Base de clientes\t\t\t\n\t\t\t\nCód. Cliente\tNome Fantasia\tRazão Social\tCanal\n00123\tBar Um\tUm Ltda\tBar\n\tSem código\tX\tBar')
    expect(r.linhas).toEqual([{ codigo: '00123', fantasia: 'Bar Um', nome: 'Um Ltda', canal: 'Bar' }])
    expect(r.erros).toEqual([{ linha: 4, motivo: 'Falta código do pdv' }])
  })
  it('hierarquia com nomes comuns', () => expect(ler('hierarquia', 'SETOR;VENDEDOR;SUPERVISOR\n201;Fulano;Mesa 2').linhas).toEqual([{ setor: '201', vendedor: 'Fulano', mesa: 'Mesa 2' }]))
  it('estoque', () => expect(ler('materiais', 'Material;Qtd;Valor Unitário\n"Balde ""5L""; azul";1.200;R$ 1.234,50').linhas).toEqual([{ nome: 'Balde "5L"; azul', quantidade: 1200, custo: 1234.5 }]))
  it('controle de saída: em branco é o que espera estoque', () => {
    const r = ler('saidas', 'Cod PDV;Nome Fantasia;Material;Quantidade;Status;Data Saída\n1;A;Balde;2;Entregue;05/01/2026\n1;A;Balde;2;;\n2;B;Mesa;1;Programado;\n2;B;Mesa;abc;;')
    expect(r.linhas.map((l) => [l.situacao, l.data])).toEqual([['Entregue', '2026-01-05'], ['Aguardando estoque', ''], ['Programado', '']])
    expect(r.erros[0].motivo).toContain('abc')
  })
  it('não deixa entrar de novo o pedido que já é do site', () => expect(ler('saidas', 'Pedido;Nome fantasia;Material\nTR-0041;A;Balde\n;A;Balde')).toMatchObject({ linhas: [{ fantasia: 'A' }], erros: [{ linha: 2 }] }))
  it('lê datas e números do jeito brasileiro', () => {
    expect([dataIso('5/1/26'), dataIso('31/02/2026'), dataIso(46027), dataIso(new Date('2026-01-05T00:00:00Z')), dataIso('texto')]).toEqual(['2026-01-05', '', '2026-01-05', '2026-01-05', ''])
    expect([numero('1.234,5'), numero('1.200'), numero('12.5'), numero('R$ 3'), numero('')]).toEqual([1234.5, 1200, 12.5, 3, NaN])
  })
  it('entende as situações', () => {
    expect(['ENTREGUE', 'ok', 'A entregar', 'não entregue', 'programado', 'aguardando chegar', ''].map((x) => situacao(x, ''))).toEqual(['Entregue', 'Entregue', 'Programado', 'Programado', 'Programado', 'Aguardando estoque', 'Aguardando estoque'])
    expect([situacao('', '2026-01-01', '2026-02-01'), situacao('', '2026-03-01', '2026-02-01')]).toEqual(['Entregue', 'Programado'])
  })
})

describe('planilhas do dia a dia do Trade', () => {
  it('controle de saída: separa vendedor, cliente, pedido e saída', () => {
    const r = ler('saidas', 'ID;DATA;NOME;SETOR;COD.PDV;Fantasia;NOME PDV;CANAL;MATERIAL;MARCA;QTD;MEDIDA;STATUS;Comentário;DT.SAIDA;CARRO;MOTORISTA;CAT;PIERSERV\n1;01/12/2026;Pessoa Um;201;500;Bar Um;Um Ltda;Bar C/D;Balde;Praya;4;Unidades;AGUARDO;Enviar 4;;;;;\n;02/12/2026;Pessoa Dois;;;;;;Kit;Praya;1;Unidades;ENTREGUE;brinde;03/12/2026;ABC1D23;Fulano;;SIM')
    expect(r.erros).toEqual([])
    expect(r.linhas[0]).toMatchObject({ pdv: '500', fantasia: 'Bar Um', cliente: 'Um Ltda', vendedor: 'Pessoa Um', pedidoEm: '2026-12-01', data: '', situacao: 'Programado', marca: 'Praya', medida: 'Unidades', nota: 'Enviar 4' })
    expect(r.linhas[1]).toMatchObject({ situacao: 'Entregue', data: '2026-12-03', carro: 'ABC1D23', motorista: 'Fulano', pier: 'SIM' })
  })
  it('entende os status do controle', () => expect(['AGUARDO', 'N-POSSUI', 'VERIFICAR', 'DESCONSIDERADO', 'CANCELADO', ''].map((x) => situacao(x, ''))).toEqual(['Programado', 'Sem material', 'Verificar', 'Desconsiderado', 'Cancelado', 'Aguardando estoque']))
  const base = 'Nome GV;Nome SV;Cod.Setor;Nome Vendedor;Descrição Setor;Cliente;Razão;Fantasia;Canal;Subcanal\nG;Mesa A;201;Pessoa Um;VENDEDOR;500;Um Ltda;Bar Um;FRIO;Bar C/D\nG;Mesa A;201;Pessoa Um;VENDEDOR;501;Dois Ltda;Bar Dois;FRIO;Não encontrado\nG;X;900;Pessoa X;Inativo 00;502;Tres;Bar Tres;FRIO;Adega\nG;Mesa A;201;Pessoa Um;VENDEDOR;503;ZZ_Quatro;Bar Quatro;FRIO;Adega'
  it('códigos: aceita material só com SAP e pula quem não tem nenhum', () => {
    const r = ler('codigos', 'Material;Marca;Código Pierserv;Código SAP\nBalde;A;ABC1;11\nQuadro;A;;22\nCopo;A;;')
    expect(r.linhas).toEqual([{ nome: 'Balde', marca: 'A', pier: 'ABC1', sap: '11' }, { nome: 'Quadro', marca: 'A', pier: '', sap: '22' }]); expect(r.pulados).toEqual([{ motivo: 'sem código', n: 1 }])
  })
  it('base de clientes completa: usa o subcanal e tira inativos', () => {
    const r = ler('clientes', base)
    expect(r.linhas).toEqual([{ codigo: '500', nome: 'Um Ltda', fantasia: 'Bar Um', canal: 'Bar C/D', setor: '201' }, { codigo: '501', nome: 'Dois Ltda', fantasia: 'Bar Dois', canal: '', setor: '201' }])
    expect(r.pulados).toEqual([{ motivo: 'de clientes inativos', n: 2 }])
  })
  it('a mesma base vira a hierarquia, um vendedor por setor', () => expect(ler('hierarquia', base).linhas).toEqual([{ setor: '201', vendedor: 'Pessoa Um', mesa: 'Mesa A' }]))
  it('contagem: caixa e unidade não se confundem com o tamanho', () => {
    expect(ler('materiais', 'Marca;Tipo;Material;Saldo;Medida;Informação Extra;Categoria\nPraya;Brinde;Balde Praya;3;Caixa(s);x;Balde').linhas).toEqual([{ marca: 'Praya', nome: 'Balde Praya', quantidade: 3, medida: 'Caixa(s)', categoria: 'Balde' }])
    expect(ler('materiais', 'Material;Qtd;Medida\nCartaz;3;42 x 60 cm').linhas[0]).toMatchObject({ dimensoes: '42 x 60 cm' })
  })
  it('consulta do PDV responde na ordem certa', () => {
    const l = [{ situacao: 'Entregue', codigo: '', material: 'Porta Garrafa - 600 ml Praya', quantidade: 6 }] as Saida[], f = { codigo: 'PG', nome: 'Porta Garrafa Praya 600ml', marca: 'Praya' } as Ficha
    expect([veredito([], 'Bar'), veredito(l, 'Bar'), veredito(l, 'Bar', f), veredito([], 'Bar', { ...f, canais: { bar: 0 } }), veredito([], 'Bar', { ...f, canais: { Bar: 2 } })].map((v) => v.nivel)).toEqual(['livre', 'atencao', 'nao', 'nao', 'atencao'])
  })
})

describe('planilha que sai', () => {
  const s = (o: Partial<Saida>): Saida => ({ id: '1', pedido: '', situacao: 'Entregue', data: '2026-01-05', setor: '201', vendedor: '', mesa: '', pdv: '10', fantasia: 'A', cliente: '', canal: '', codigo: 'X', material: 'Balde', quantidade: 2, valor: 60, criadoEm: '2026-01-01T00:00:00Z', ...o })
  const l = [s({}), s({ pdv: '010', valor: 40, quantidade: 1 }), s({ situacao: 'Programado', valor: 500 }), s({ situacao: 'Recusado', valor: 999 }), s({ pdv: '', fantasia: 'Bar Z', valor: 10 })]
  it('investido conta só o que saiu', () => expect(porPdv(l).map((p) => [p.fantasia, p.valor, p.unidades])).toEqual([['A', 100, 3], ['Bar Z', 10, 2]]))
  it('separa entregue do que falta entregar', () => expect(montarAbas([], l).map((a) => [a.nome, a.linhas.length])).toEqual([['Estoque', 0], ['Entregues', 3], ['A entregar', 1], ['Investido por PDV', 2]]))
})
