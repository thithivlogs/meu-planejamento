import { beforeEach, describe, expect, it } from 'vitest'
import { EQUIPE, MATERIAIS } from '../dados/exemplo'
import type { Ficha } from '../tipos'
import { criarApiDemo, zerarDemo } from './apiDemo'
import { bate, encaixar, livre, maximo, motivoDoLimite, paraVendedor, repartir, selo } from './regras'

const f = (o: Partial<Ficha>): Ficha => ({ codigo: 'X-1', nome: 'Balde de alumínio', marca: 'Amstel', categoria: 'Balde', dimensoes: '', multiplo: 1, minimo: 5, criadoEm: '', mostrarQuantidade: true, saldos: [{ campanha: 'A', total: 47, reservado: 0 }], ...o })
const m = (o: Partial<Ficha>) => paraVendedor(f(o))
const s = (id = EQUIPE[0].id) => ({ token: '', vendedor: EQUIPE.find((v) => v.id === id)! })

describe('regras', () => {
  it('soma o disponível das campanhas', () => expect(livre(f({ saldos: [{ campanha: 'A', total: 10, reservado: 4 }, { campanha: 'B', total: 5, reservado: 5 }] }))).toBe(6))
  it('respeita múltiplo, limite e saldo', () => {
    expect(maximo(m({ multiplo: 10 }))).toBe(40)
    expect(maximo(m({ limite: 12 }))).toBe(12)
    expect(encaixar(m({ multiplo: 10 }), 13)).toBe(20)
    expect(encaixar(m({ multiplo: 10 }), 999)).toBe(40)
    expect(encaixar(m({}), NaN)).toBe(0)
    expect(motivoDoLimite(m({ multiplo: 10 }))).toContain('10 em 10')
  })
  it('com a quantidade oculta, nenhum número de saldo chega ao vendedor', () => {
    const o = m({ mostrarQuantidade: false, minimo: 60, saldos: [{ campanha: 'A', total: 47, reservado: 3 }] })
    expect(JSON.stringify(o)).not.toMatch(/47|44|60|saldos|minimo|reservado/)
    expect(o.situacao).toBe('tem')
    expect(selo(o)).toBeNull()
    expect(motivoDoLimite(o)).not.toMatch(/\d/)
    expect(m({ mostrarQuantidade: false, saldos: [{ campanha: 'A', total: 5, reservado: 5 }] }).situacao).toBe('acabou')
  })
  it('reparte entre campanhas ou devolve nulo', () => {
    const l = [{ campanha: 'A', total: 5, reservado: 2 }, { campanha: 'B', total: 9, reservado: 0 }]
    expect(repartir(l, 8)).toEqual([{ campanha: 'A', quantidade: 3 }, { campanha: 'B', quantidade: 5 }])
    expect(repartir(l, 13)).toBeNull()
  })
  it('busca sem acento, por código ou nome', () => {
    expect(bate(m({}), 'aluminio BALDE')).toBe(true)
    expect(bate(m({ codigo: 'BD-3001' }), 'bd3001')).toBe(true)
    expect(bate(m({}), 'camisa')).toBe(false)
  })
  it('todo material começa em 1', () => MATERIAIS.forEach((x) => expect(encaixar(paraVendedor({ ...x, saldos: [{ campanha: 'A', total: 99, reservado: 0 }] }), 1)).toBe(1)))
  it('exemplos cobrem os casos pedidos', () => {
    expect(MATERIAIS).toHaveLength(24)
    expect(EQUIPE).toHaveLength(27)
    expect(MATERIAIS.map((x) => selo(paraVendedor(x)))).toEqual(expect.arrayContaining(['Sem saldo', 'Últimas unidades', 'Novo']))
    expect(MATERIAIS.some((x) => x.saldos.length > 1)).toBe(true)
  })
})

describe('servidor de demonstração', () => {
  const api = criarApiDemo(0)
  beforeEach(zerarDemo)
  const saldo = async (c: string) => livre((await api.admin.fichas()).find((x) => x.codigo === c)!)

  it('a última unidade só sai uma vez', async () => {
    const resta = await saldo('BJ-4002')
    await api.criarPedido(s(), { chave: 'a', itens: [{ codigo: 'BJ-4002', quantidade: resta - 1 }] })
    const r = await Promise.allSettled([1, 2].map((i) => api.criarPedido(s(), { chave: `b${i}`, itens: [{ codigo: 'BJ-4002', quantidade: 1 }] })))
    expect(r.map((x) => x.status).sort()).toEqual(['fulfilled', 'rejected'])
    expect(await saldo('BJ-4002')).toBe(0)
  })
  it('a mesma chave não cria pedido repetido', async () => {
    const p = { chave: 'k', itens: [{ codigo: 'BD-3001', quantidade: 2 }] }
    const antes = await saldo('BD-3001')
    const [a, b] = await Promise.all([api.criarPedido(s(), p), api.criarPedido(s(), p)])
    expect(a.numero).toBe('TR-0042')
    expect(b.numero).toBe(a.numero)
    expect(await saldo('BD-3001')).toBe(antes - 2)
  })
  it('cancelar devolve a reserva, só para o dono', async () => {
    const antes = await saldo('BD-3001')
    const p = await api.criarPedido(s(), { chave: 'c', itens: [{ codigo: 'BD-3001', quantidade: 12 }] })
    await expect(api.cancelar(s(EQUIPE[1].id), p.numero)).rejects.toThrow()
    expect((await api.meusPedidos(s(EQUIPE[1].id))).length).toBe(0)
    await api.cancelar(s(), p.numero)
    expect(await saldo('BD-3001')).toBe(antes)
  })
  it('recusa quantidade e limite errados', async () => {
    await expect(api.criarPedido(s(), { chave: 'd', itens: [{ codigo: 'CT-1001', quantidade: 0.5 }] })).rejects.toThrow()
    await expect(api.criarPedido(s(), { chave: 'e', itens: [{ codigo: 'OB-6001', quantidade: 3 }] })).rejects.toThrow('limite')
  })
  it('oculto: recusa o que não cabe sem dizer quanto há', async () => {
    const resta = await saldo('CM-1101')
    await api.admin.mudar(['BD-3003'], { mostrarQuantidade: false })
    for (let i = 0; i < 4; i++) await api.criarPedido(s(), { chave: `g${i}`, itens: [{ codigo: 'BD-3003', quantidade: 8 }] })
    const e = await api.criarPedido(s(), { chave: 'h', itens: [{ codigo: 'BD-3003', quantidade: 8 }] }).catch((x) => x)
    expect(e.faltas).toEqual([{ codigo: 'BD-3003', nome: 'Balde acrílico translúcido' }])
    expect(resta).toBe(26)
    expect(JSON.stringify(await api.meusPedidos(s()))).not.toContain('origem')
  })
  it('administrador mostra, oculta e troca a foto', async () => {
    const ver = async () => (await api.catalogo()).find((x) => x.codigo === 'BD-3001')!
    await api.admin.mudar(['BD-3001'], { mostrarQuantidade: false, foto: { p: 'data:p', g: 'data:g' } })
    expect(await ver()).toMatchObject({ foto: { p: 'data:p' } })
    expect((await ver()).disponivel).toBeUndefined()
    await api.admin.mudar(['BD-3001'], { mostrarQuantidade: true, foto: null })
    expect((await ver()).foto).toBeUndefined()
    expect((await ver()).disponivel).toBe(70)
  })
  it('exige o código da equipe', async () => { await expect(api.equipe('errado')).rejects.toThrow() })
})
