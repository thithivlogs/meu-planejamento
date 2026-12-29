import { describe, expect, it } from 'vitest'
import type { Ficha } from '../tipos'
import { bate, encaixar, livre, maximo, motivoDoLimite, paraVendedor, repartir, selo } from './regras'

const f = (o: Partial<Ficha>): Ficha => ({ codigo: 'X-1', nome: 'Balde de alumínio', marca: 'Amstel', categoria: 'Balde', dimensoes: '', multiplo: 1, minimo: 5, criadoEm: '', custo: 0, ativo: true, mostrarQuantidade: true, saldos: [{ campanha: 'A', total: 47, reservado: 0 }], ...o })
const m = (o: Partial<Ficha>) => paraVendedor(f(o))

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
})
