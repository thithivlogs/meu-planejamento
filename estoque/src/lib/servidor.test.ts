import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
// @ts-expect-error arquivo de teste em JavaScript
import { google } from '../../servidor/google-falso.mjs'
import type { PedidoNovo, Sessao } from '../tipos'
import { criarApi, type ApiAdmin } from './api'
import { demo, zerarDemo } from './demo'

const SENHA = 'senha-de-teste'
let g: ReturnType<typeof google>, api: ReturnType<typeof criarApi>, adm: ApiAdmin, s: Sessao, outro: Sessao
const novo = (o: Partial<PedidoNovo> = {}): PedidoNovo => ({ chave: crypto.randomUUID(), itens: [{ codigo: 'BD-1', quantidade: 2 }], pdvCodigo: '500', ...o })
const saldo = async (c = 'BD-1') => (await adm.fichas()).find((f) => f.codigo === c)!.saldos[0]
const entrar = async (setor: string, pin?: string) => (await api.entrar(setor, pin)) as Sessao

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-10T15:00:00Z') })
  g = google(); g.prepararPlanilha(); g.senha(SENHA)
  api = criarApi(g.enviar); adm = api.admin((await api.entrarAdmin(SENHA)).token)
  await adm.importar('hierarquia', [{ setor: '0201', vendedor: 'Pessoa Um', mesa: 'Mesa 2' }, { setor: '202', vendedor: 'Pessoa Dois', mesa: 'Mesa 2', pin: '4321' }])
  await adm.importar('clientes', [{ codigo: '00500', fantasia: 'Bar Teste', nome: 'Teste Ltda', canal: 'Bar', setor: '201' }, { codigo: '600', fantasia: 'Outro Bar', nome: 'Outro', canal: 'Bar', setor: '202' }])
  await adm.importar('materiais', [{ codigo: 'BD-1', nome: 'Balde', quantidade: 5, custo: 30 }, { codigo: 'CT-1', nome: 'Cartaz', quantidade: 100, custo: 2.5 }])
  await adm.mudar(['BD-1', 'CT-1'], { ativo: true, mostrarQuantidade: true })
  s = await entrar('201'); outro = await entrar('202', '4321')
})
afterEach(() => { vi.useRealTimers(); expect(g.estado.travas).toBe(0) })

describe('acesso no servidor do Google', () => {
  it('entra com o código do setor, com ou sem zeros', async () => {
    expect(s.vendedor).toEqual({ setor: '0201', nome: 'Pessoa Um', mesa: 'Mesa 2' })
    await expect(api.entrar('999')).rejects.toThrow('Não achei')
    expect(await api.entrar('202')).toEqual({ precisaPin: true })
  })
  it('trava depois de errar o PIN e a senha várias vezes', async () => {
    for (let i = 0; i < 6; i++) await expect(api.entrar('202', '0')).rejects.toThrow('não confere')
    await expect(api.entrar('202', '4321')).rejects.toThrow('15 minutos')
    for (let i = 0; i < 8; i++) await expect(api.entrarAdmin('x')).rejects.toThrow('não confere')
    await expect(api.entrarAdmin(SENHA)).rejects.toThrow('15 minutos')
    vi.setSystemTime(Date.now() + 16 * 6e4)
    expect((await api.entrarAdmin(SENHA)).token).toBeTruthy()
  })
  it('vendedor não entra em nada do administrador, nem com token mexido', async () => {
    for (const t of [s.token, '', 'a.admin.9999999999999.x', s.token.replace(/^v/, 'a')]) await expect(api.admin(t).pedidos()).rejects.toMatchObject({ sessao: true })
    await expect(api.meusPedidos({ ...s, token: s.token.replace('0201', '202') })).rejects.toMatchObject({ sessao: true })
    expect(await g.enviar({ acao: 'constructor' })).toMatchObject({ ok: false })
  })
  it('a sessão vence, e trocar o vendedor ou a senha derruba quem estava dentro', async () => {
    await adm.importar('hierarquia', [{ setor: '201', vendedor: 'Pessoa Nova' }, { setor: '202', vendedor: 'Pessoa Dois' }])
    await expect(api.catalogo(s)).rejects.toMatchObject({ sessao: true })
    expect((await api.catalogo(outro)).vendedor.nome).toBe('Pessoa Dois')
    vi.setSystemTime(Date.now() + 31 * 864e5)
    await expect(api.catalogo(outro)).rejects.toMatchObject({ sessao: true })
    adm = api.admin((await api.entrarAdmin(SENHA)).token); g.senha('outra-senha-boa')
    await expect(adm.base()).rejects.toMatchObject({ sessao: true })
  })
  it('a senha não fica gravada em lugar nenhum', () => expect(JSON.stringify([[...g.props], [...g.folhas.values()].map((f: { c: unknown }) => f.c)])).not.toContain(SENHA))
})

describe('pedido no servidor do Google', () => {
  it('traz cliente e canal pela base e ignora o que o navegador mandar', async () => {
    const p = await api.criarPedido(s, novo({ pdvFantasia: 'Nome trocado' }))
    expect(p).toMatchObject({ numero: 'TR-0001', status: 'Recebido', pdv: { codigo: '00500', fantasia: 'Bar Teste', nome: 'Teste Ltda', canal: 'Bar' } })
    expect((await api.carteira(s)).map((c) => c.codigo)).toEqual(['00500'])
  })
  it('PDV fora da base passa com o nome digitado e avisa o administrador', async () => {
    await expect(api.criarPedido(s, novo({ pdvCodigo: '777' }))).rejects.toThrow('fantasia')
    await expect(api.criarPedido(s, novo({ pdvCodigo: ' ' }))).rejects.toThrow('código do PDV')
    await api.criarPedido(s, novo({ pdvCodigo: '777', pdvFantasia: '=IMPORTRANGE("x")', observacao: '+55 91' }))
    expect((await adm.pedidos())[0]).toMatchObject({ foraDaBase: true, pdv: { fantasia: '=IMPORTRANGE("x")' }, observacao: '+55 91' })
  })
  it('a última unidade só sai uma vez', async () => {
    await api.criarPedido(s, novo({ itens: [{ codigo: 'BD-1', quantidade: 5 }] }))
    await expect(api.criarPedido(outro, novo({ itens: [{ codigo: 'BD-1', quantidade: 1 }] }))).rejects.toMatchObject({ faltas: [{ codigo: 'BD-1', nome: 'Balde', disponivel: 0 }] })
    expect(await saldo()).toEqual({ campanha: 'Geral', total: 5, reservado: 5 })
    expect(await adm.pedidos()).toHaveLength(1)
  })
  it('a mesma chave não cria pedido repetido', async () => {
    const n = novo(), a = await api.criarPedido(s, n), b = await api.criarPedido(s, n)
    expect(b.numero).toBe(a.numero); expect((await saldo()).reservado).toBe(2)
  })
  it('recusa quantidade quebrada, negativa, repetida e acima do limite', async () => {
    await adm.material({ codigo: 'BD-1', limite: 3 })
    for (const quantidade of [0, -1, 1.5, 4]) await expect(api.criarPedido(s, novo({ itens: [{ codigo: 'BD-1', quantidade }] }))).rejects.toThrow()
    await expect(api.criarPedido(s, novo({ itens: [{ codigo: 'BD-1', quantidade: 1 }, { codigo: 'BD-1', quantidade: 1 }] }))).rejects.toThrow('repetido')
    await expect(api.criarPedido(s, novo({ precisaEm: '2026-03-09' }))).rejects.toThrow('passou')
    expect((await saldo()).reservado).toBe(0)
  })
  it('um vendedor não vê nem cancela o pedido do outro', async () => {
    const p = await api.criarPedido(s, novo())
    expect(await api.meusPedidos(outro)).toEqual([])
    await expect(api.cancelar(outro, p.numero)).rejects.toThrow('não encontrado')
    expect((await api.cancelar(s, p.numero)).status).toBe('Cancelado')
    expect((await saldo()).reservado).toBe(0)
  })
  it('custo e quantidade oculta nunca vão para o vendedor', async () => {
    await adm.mudar(['BD-1', 'CT-1'], { mostrarQuantidade: false }); await adm.importar('materiais', [{ codigo: 'CT-1', nome: 'Cartaz', quantidade: 8317 }])
    const p = await api.criarPedido(s, novo()), t = JSON.stringify([await api.catalogo(s), p, await api.meusPedidos(s), await api.pdv(s, '500')])
    expect(t).not.toMatch(/custo|valor|minimo|reservado|disponivel|8317/)
    await expect(api.criarPedido(s, novo({ itens: [{ codigo: 'BD-1', quantidade: 9 }] }))).rejects.toMatchObject({ faltas: [{ codigo: 'BD-1', nome: 'Balde' }] })
  })
  it('servidor ocupado pede para tentar de novo e não grava', async () => {
    g.estado.ocupada = true; await expect(api.criarPedido(s, novo())).rejects.toThrow('Tente de novo'); g.estado.ocupada = false
    expect(await adm.pedidos()).toEqual([])
  })
})

describe('administrador no servidor do Google', () => {
  it('entregar baixa o estoque com a data de saída, e desfazer devolve', async () => {
    const { numero } = await api.criarPedido(s, novo())
    await adm.pedido({ numero, era: 'Recebido', status: 'Em separação', saidaEm: '2026-03-12' })
    expect((await adm.saidas())[0]).toMatchObject({ situacao: 'Programado', data: '2026-03-12', valor: 60 })
    await adm.pedido({ numero, era: 'Em separação', status: 'Entregue' })
    expect(await saldo()).toMatchObject({ total: 3, reservado: 0 })
    expect((await api.meusPedidos(s))[0]).toMatchObject({ status: 'Entregue', saidaEm: '2026-03-12' })
    await adm.pedido({ numero, era: 'Entregue', status: 'Pronto para retirada' })
    expect(await saldo()).toMatchObject({ total: 5, reservado: 2 })
    const x = await adm.pedido({ numero, era: 'Pronto para retirada', status: 'Entregue', saidaEm: '' })
    expect(x.saidaEm).toBe('2026-03-10')
  })
  it('não aceita mexer em um pedido que já mudou, nem pular etapas fechadas', async () => {
    const { numero } = await api.criarPedido(s, novo())
    await expect(adm.pedido({ numero, era: 'Recebido', status: 'Recusado' })).rejects.toThrow('motivo')
    await adm.pedido({ numero, era: 'Recebido', status: 'Recusado', motivo: 'Sem verba' })
    await expect(adm.pedido({ numero, era: 'Recebido', status: 'Entregue' })).rejects.toThrow('mudou')
    await expect(adm.pedido({ numero, era: 'Recusado', status: 'Entregue' })).rejects.toThrow('não pode')
    expect(await saldo()).toMatchObject({ total: 5, reservado: 0 })
  })
  it('ajusta a quantidade sem passar do estoque', async () => {
    const p = await api.criarPedido(s, novo()), id = p.itens[0].id
    await expect(adm.pedido({ numero: p.numero, era: 'Recebido', itens: [{ id, quantidade: 6 }] })).rejects.toThrow('só há 5')
    await expect(adm.pedido({ numero: p.numero, era: 'Recebido', itens: [{ id, quantidade: 0 }] })).rejects.toThrow('Recusar')
    expect((await saldo()).reservado).toBe(2)
    const n = await adm.pedido({ numero: p.numero, era: 'Recebido', itens: [{ id, quantidade: 4 }] })
    expect(n.itens[0].quantidade).toBe(4); expect((await saldo()).reservado).toBe(4)
  })
  it('avisa quando o PDV já recebeu o material', async () => {
    await adm.importar('saidas', [{ pdv: '500', material: 'balde', quantidade: 3, data: '2026-01-05', situacao: 'Entregue' }])
    expect((await api.pdv(s, '0500')).recebidos).toEqual([{ codigo: 'BD-1', material: 'Balde', quantidade: 3, situacao: 'Entregue', data: '2026-01-05', pedidoEm: '2026-03-10' }])
    await api.criarPedido(s, novo({ itens: [{ codigo: 'BD-1', quantidade: 1 }, { codigo: 'CT-1', quantidade: 1 }] }))
    expect((await adm.pedidos())[0].repetido).toBe('Balde')
  })
  it('enviar o controle de saída duas vezes não duplica e não mexe no estoque', async () => {
    const l: Record<string, string | number>[] = [{ pdv: '500', material: 'Balde', quantidade: 1 }, { pdv: '500', material: 'Balde', quantidade: 1 }, { fantasia: 'Bar sem código', material: 'Luminoso', quantidade: 2, valor: 900 }]
    await adm.importar('saidas', l); const r = await adm.importar('saidas', [{ ...l[0], data: '2026-03-01', situacao: 'Entregue' }, l[1], l[2]])
    expect(r).toEqual({ gravadas: 3, novos: 0 })
    const x = await adm.saidas()
    expect(x.map((y) => y.situacao)).toEqual(['Entregue', 'Aguardando estoque', 'Aguardando estoque'])
    expect(x[0]).toMatchObject({ cliente: 'Teste Ltda', valor: 30 }); expect((await saldo()).total).toBe(5)
  })
  it('contagem importada soma linhas iguais e respeita o reservado', async () => {
    await api.criarPedido(s, novo())
    await expect(adm.importar('materiais', [{ codigo: 'BD-1', nome: 'Balde', quantidade: 1 }])).rejects.toThrow('reservadas')
    const r = await adm.importar('materiais', [{ nome: 'BALDE', quantidade: 4 }, { nome: 'Balde', quantidade: 4 }, { nome: 'Régua nova', quantidade: 1 }])
    expect(r.novos).toBe(1); expect(await saldo()).toMatchObject({ total: 8, reservado: 2 }); expect((await adm.fichas()).at(-1)!.codigo).toBe('RE-1001')
  })
  it('base menor limpa as linhas antigas, e uma base grande cabe', async () => {
    await adm.importar('clientes', Array.from({ length: 2500 }, (_, i) => ({ codigo: String(i + 1), fantasia: `PDV ${i + 1}` })))
    expect((await adm.base()).clientes).toBe(2500)
    await adm.importar('clientes', [{ codigo: '1', fantasia: 'Só um' }]); expect((await adm.base()).clientes).toBe(1)
  })
  it('foto grande é dividida e volta inteira', async () => {
    const foto = { p: `data:image/webp;base64,${'A'.repeat(20000)}`, g: `data:image/webp;base64,${'B'.repeat(150000)}` }
    expect((await adm.mudar(['BD-1'], { foto }))[0].versaoFoto).toBeTruthy()
    expect(await api.fotos(s.token, ['BD-1'], 'g')).toEqual({ 'BD-1': foto.g }); expect(await api.fotos(s.token, ['BD-1'], 'p')).toEqual({ 'BD-1': foto.p })
    await expect(adm.mudar(['BD-1'], { foto: { p: 'javascript:1', g: 'x' } })).rejects.toThrow('não abriu')
  })
  it('material novo ganha código e só aparece quando for ligado, com ou sem a quantidade', async () => {
    const x = (await adm.material({ nome: 'Testeira', custo: 12.5, saldos: [{ campanha: 'Geral', total: 7 }] })).at(-1)!
    expect(x).toMatchObject({ codigo: 'TE-1001', custo: 12.5, saldos: [{ total: 7 }] })
    const ve = async () => (await api.catalogo(s)).materiais.find((m) => m.codigo === x.codigo)
    expect(x).toMatchObject({ ativo: false, mostrarQuantidade: false }); expect(await ve()).toBeUndefined()
    await adm.mudar([x.codigo], { ativo: true }); expect(await ve()).toMatchObject({ situacao: expect.any(String) }); expect((await ve())!.disponivel).toBeUndefined()
    await adm.mudar([x.codigo], { mostrarQuantidade: true }); expect((await ve())!.disponivel).toBe(7)
    await adm.importar('materiais', [{ codigo: x.codigo, nome: 'Testeira', quantidade: 9 }]); expect((await ve())!.disponivel).toBe(9)
    await adm.mudar([x.codigo], { ativo: false })
    expect((await api.catalogo(s)).materiais.map((m) => m.codigo)).toEqual(['BD-1', 'CT-1'])
  })
})

describe('demonstração', () => {
  it('usa as mesmas regras com dados fictícios', async () => {
    zerarDemo(); const d = criarApi(demo(0)), eu = (await d.entrar('201')) as Sessao
    const p = await d.criarPedido(eu, { chave: 'k', itens: [{ codigo: 'CT-1001', quantidade: 1 }], pdvCodigo: '10422' })
    expect(p).toMatchObject({ numero: 'TR-0042', pdv: { fantasia: 'Bar do Porto' } })
    expect((await d.meusPedidos(eu)).map((x) => x.numero)).toContain('TR-0042')
    const f = await d.admin((await d.entrarAdmin('qualquer')).token).fichas()
    f.forEach((x) => x.saldos.forEach((y) => { expect(y.reservado).toBeLessThanOrEqual(y.total) }))
  })
})

describe('controle de saída no servidor do Google', () => {
  const linha = { pdv: '500', material: 'Balde', quantidade: 2, medida: 'Unidades', pedidoEm: '2026-03-01', situacao: 'Programado', vendedor: 'Pessoa Um' }
  const importar = async (mais = {}) => { await adm.importar('saidas', [{ ...linha, ...mais }]); return (await adm.saidas())[0] }
  it('confirma a saída, baixa o estoque uma vez e desfaz', async () => {
    const x = await importar()
    const [y] = await adm.saida({ ids: [x.id], situacao: 'Entregue', motorista: 'Fulano', carro: 'abc1d23', pier: true, baixar: true })
    expect(y).toMatchObject({ situacao: 'Entregue', data: '2026-03-10', carro: 'ABC1D23', motorista: 'Fulano', pier: true, valor: 60 })
    expect(await saldo()).toMatchObject({ total: 3, reservado: 0 })
    await adm.saida({ ids: [x.id], situacao: 'Entregue', baixar: true }); expect((await saldo()).total).toBe(3)
    // a planilha antiga não desfaz o que foi feito no site
    await importar({ situacao: 'Aguardando estoque' }); expect((await adm.saidas())[0].situacao).toBe('Entregue')
    await adm.saida({ ids: [x.id], situacao: 'Programado', saidaEm: '' }); expect(await saldo()).toMatchObject({ total: 5, reservado: 0 })
  })
  it('sem saldo ou em outra medida, nada é gravado', async () => {
    const x = await importar({ quantidade: 9 })
    await expect(adm.saida({ ids: [x.id], situacao: 'Entregue', baixar: true })).rejects.toThrow('só há 5')
    expect((await adm.saidas())[0].situacao).toBe('Programado'); expect(await saldo()).toMatchObject({ total: 5, reservado: 0 })
    await adm.material({ codigo: 'BD-1', medida: 'Caixa' })
    await expect(adm.saida({ ids: [x.id], quantidade: 1, situacao: 'Entregue', baixar: true })).rejects.toThrow('contado em caixa')
  })
  it('vendedor não chega no controle nem na consulta', async () => {
    const doVendedor = api.admin(s.token)
    await expect(doVendedor.saida({ ids: ['x'] })).rejects.toThrow('venceu'); await expect(doVendedor.pdv('500')).rejects.toThrow('venceu')
    expect(await adm.pdv('0500')).toMatchObject({ vendedor: 'Pessoa Um', canal: 'Bar' }); expect(await adm.pdv('9')).toBeNull()
  })
  it('regra por canal vale no servidor', async () => {
    await adm.mudar(['BD-1'], { canais: { Bar: 1 } }); await adm.mudar(['CT-1'], { canais: { bar: 0 } })
    expect((await api.pdv(s, '500')).regras).toEqual({ 'BD-1': 1, 'CT-1': 0 }); expect((await api.catalogo(s)).materiais[0]).not.toHaveProperty('canais')
    await expect(api.criarPedido(s, novo())).rejects.toThrow('no máximo 1'); await expect(api.criarPedido(s, novo({ itens: [{ codigo: 'CT-1', quantidade: 1 }] }))).rejects.toThrow('não pode ir')
    await api.criarPedido(s, novo({ itens: [{ codigo: 'BD-1', quantidade: 1 }] }))
  })
  it('reconhece o material escrito de outro jeito e não soma caixa com unidade', async () => {
    await adm.importar('materiais', [{ nome: 'Porta Garrafa Amstel 600ml', marca: 'Amstel', quantidade: 3, medida: 'Caixa(s)' }, { nome: 'Porta Garrafa Amstel 600ml', marca: 'Amstel', quantidade: 40, medida: 'Unidade(s)' }])
    const f = (await adm.fichas()).filter((x) => x.nome.startsWith('Porta')); expect(f.map((x) => [x.medida, x.saldos[0].total]).sort()).toEqual([['Caixa', 3], ['Unidade', 40]])
    const x = await importar({ material: 'PORTA GARRAFA - 600 ML', marca: 'Amstel' }); expect(x.codigo).toBe(f.find((y) => y.medida === 'Unidade')!.codigo)
  })
  it('preenche só os códigos da empresa, sem mexer no resto', async () => {
    const r = await adm.importar('codigos', [{ nome: 'BALDE', pier: 'ABC0001', sap: '99' }, { nome: 'Cartaz', pier: '' }, { nome: 'Não existe', pier: 'ABC0002' }])
    expect(r).toEqual({ gravadas: 1, faltou: ['Não existe'] }); expect(await adm.fichas()).toHaveLength(2)
    expect((await api.catalogo(s)).materiais[0]).toMatchObject({ codigo: 'BD-1', pier: 'ABC0001', sap: '99', disponivel: 5 })
    await adm.material({ codigo: 'CT-1', pier: 'ABC0003' }); expect((await adm.fichas())[1].pier).toBe('ABC0003')
    // o código da empresa também acha o material nas outras planilhas
    await adm.importar('materiais', [{ codigo: 'abc0001', nome: 'Balde', quantidade: 8 }]); expect((await adm.fichas()).map((f) => f.saldos[0].total)).toEqual([8, 100])
  })
  it('planilha antiga ganha as colunas novas sozinha', async () => {
    const m = g.folhas.get('Materiais'); m.c = m.c.map((l: unknown[]) => l.slice(0, -4)); g.props.delete('ABAS')
    await api.catalogo(s); expect(g.folhas.get('Materiais').c[0].slice(-4)).toEqual(['medida', 'canais', 'pier', 'sap'])
  })
})
