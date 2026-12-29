import { describe, expect, it } from 'vitest'
import { converter, dataIso, lerTexto, mapear, montarAbas, numero, porPdv, situacao } from './excel'
import type { Saida } from '../tipos'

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

describe('planilha que sai', () => {
  const s = (o: Partial<Saida>): Saida => ({ id: '1', pedido: '', situacao: 'Entregue', data: '2026-01-05', setor: '201', vendedor: '', mesa: '', pdv: '10', fantasia: 'A', cliente: '', canal: '', codigo: 'X', material: 'Balde', quantidade: 2, valor: 60, criadoEm: '2026-01-01T00:00:00Z', ...o })
  const l = [s({}), s({ pdv: '010', valor: 40, quantidade: 1 }), s({ situacao: 'Programado', valor: 500 }), s({ situacao: 'Recusado', valor: 999 }), s({ pdv: '', fantasia: 'Bar Z', valor: 10 })]
  it('investido conta só o que saiu', () => expect(porPdv(l).map((p) => [p.fantasia, p.valor, p.unidades])).toEqual([['A', 100, 3], ['Bar Z', 10, 2]]))
  it('separa entregue do que falta entregar', () => expect(montarAbas([], l).map((a) => [a.nome, a.linhas.length])).toEqual([['Estoque', 0], ['Entregues', 3], ['A entregar', 1], ['Investido por PDV', 2]]))
})
