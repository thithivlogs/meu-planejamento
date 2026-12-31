import { semAcento } from '../../servidor/nucleo.js'
import type { Material } from '../tipos'

/** O código que a pessoa conhece: Pier, SAP ou, na falta dos dois, o do site. */
export const codigoDe = (x: { codigo: string; pier?: string; sap?: string }) => x.pier || x.sap || x.codigo

/** O vendedor só vê o que pode sair: liberado pelo administrador e com saldo. */
export const podeSair = (x: Material) => x.situacao !== 'acabou'

export { chaveCodigo, chaveMaterial, livre, paraVendedor, porExtenso, repartir, semAcento } from '../../servidor/nucleo.js'

/** Teto de segurança quando não há limite nem quantidade visível. */
export const TETO = 9990

/** Maior quantidade que cabe em um pedido, arredondada para baixo no múltiplo. */
export function maximo(m: Material) {
  if (m.situacao === 'acabou') return 0
  return Math.floor(Math.min(m.disponivel ?? TETO, m.limite ?? TETO) / m.multiplo) * m.multiplo
}

/** Encaixa um número qualquer no múltiplo de saída, sem passar do máximo. */
export function encaixar(m: Material, qtd: number) {
  if (!Number.isFinite(qtd)) return 0
  return Math.max(0, Math.min(maximo(m), Math.ceil(qtd / m.multiplo) * m.multiplo))
}

/** De onde a pessoa é: o setor, ou a função de quem entra pelo nome. */
export const deOnde = (v: { setor: string; mesa: string }) => (v.setor ? `Setor ${v.setor}` : v.mesa || 'Equipe')
/** Dá para escolher entre unidade e caixa? */
export const temCaixa = (m: Material) => (m.caixa ?? 0) > 1
/** Nome da embalagem em minúsculas: caixa ou pacote. */
export const nomeDaCaixa = (m: Material, n = 1) => (m.embalagem ?? 'Caixa').toLowerCase() + (n === 1 ? '' : 's')
/** O material como ele anda na conta: de caixa em caixa ou no múltiplo de sempre. A quantidade continua em unidades. */
export const deCaixaEmCaixa = (m: Material, emCaixa?: boolean): Material => (emCaixa && temCaixa(m) ? { ...m, multiplo: m.caixa! } : m)
/** O mesmo material contado em caixas fechadas, para o vendedor ver e digitar caixas. */
export const emCaixas = (m: Material): Material => ({ ...m, multiplo: 1, disponivel: m.disponivel === undefined ? undefined : Math.floor(m.disponivel / m.caixa!), limite: m.limite ? Math.floor(m.limite / m.caixa!) || 1 : undefined })
/** Quantas caixas fechadas cabem no pedido. */
export const caixasQueCabem = (m: Material) => (temCaixa(m) ? Math.floor(maximo(deCaixaEmCaixa(m, true)) / m.caixa!) : 0)

/** Explica por que não dá para pedir mais, sem revelar quantidade oculta. */
export function motivoDoLimite(m: Material) {
  const d = m.disponivel
  if (m.situacao === 'acabou') return 'Sem saldo no momento.'
  if (m.limite && (d === undefined || m.limite <= d)) return `Limite de ${m.limite} por pedido.`
  if (d === undefined) return 'Para uma quantidade maior, fale com o Trade.'
  if (m.multiplo > 1 && d % m.multiplo) return `Só sai de ${m.multiplo} em ${m.multiplo}, e há ${d} no estoque.`
  return `Só há ${d} no estoque.`
}

export const selo = (m: Material): 'Sem saldo' | 'Últimas unidades' | 'Novo' | null =>
  m.situacao === 'acabou' ? 'Sem saldo' : m.situacao === 'ultimas' ? 'Últimas unidades' : m.novo ? 'Novo' : null

export function bate(m: { codigo: string; pier?: string; sap?: string; nome: string; marca: string; categoria: string }, busca: string) {
  const alvo = semAcento(`${m.codigo} ${m.codigo.replace('-', '')} ${m.pier ?? ''} ${m.sap ?? ''} ${m.nome} ${m.marca} ${m.categoria}`)
  return semAcento(busca).split(/\s+/).filter(Boolean).every((p) => alvo.includes(p))
}
