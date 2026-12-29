import type { Ficha, Material, Saldo } from '../tipos'

/** Teto de segurança quando não há limite nem quantidade visível. */
export const TETO = 9990

export const livre = (f: Pick<Ficha, 'saldos'>) => f.saldos.reduce((s, x) => s + Math.max(0, x.total - x.reservado), 0)

/** Monta a versão do vendedor. Se a quantidade é oculta, nenhum número de saldo vai junto. */
export function paraVendedor(f: Ficha): Material {
  const { saldos, minimo, criadoEm: _c, mostrarQuantidade: ver, ...dados } = f
  const d = livre(f), acabou = d < f.multiplo
  return {
    ...dados,
    situacao: acabou ? 'acabou' : ver && d <= minimo ? 'ultimas' : 'tem',
    ...(ver && { disponivel: d }),
    campanhas: saldos.map((s) => { const n = Math.max(0, s.total - s.reservado); return { nome: s.campanha, tem: n > 0, ...(ver && { disponivel: n }) } }),
  }
}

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

/** Explica por que não dá para pedir mais, sem revelar quantidade oculta. */
export function motivoDoLimite(m: Material) {
  const d = m.disponivel
  if (m.situacao === 'acabou') return 'Sem saldo no momento.'
  if (m.limite && (d === undefined || m.limite <= d)) return `Limite de ${m.limite} por pedido.`
  if (d === undefined) return 'Para uma quantidade maior, fale com o Trade.'
  if (m.multiplo > 1 && d % m.multiplo) return `Só sai de ${m.multiplo} em ${m.multiplo}, e há ${d} no estoque.`
  return `Só há ${d} no estoque.`
}

/** Divide a quantidade entre as campanhas, na ordem em que estão cadastradas. Nulo se não couber. */
export function repartir(saldos: Saldo[], qtd: number) {
  const origem: { campanha: string; quantidade: number }[] = []
  let falta = qtd
  for (const s of saldos) {
    const q = Math.min(falta, Math.max(0, s.total - s.reservado))
    if (q > 0) origem.push({ campanha: s.campanha, quantidade: q })
    falta -= q
  }
  return falta > 0 ? null : origem
}

export const selo = (m: Material): 'Sem saldo' | 'Últimas unidades' | 'Novo' | null =>
  m.situacao === 'acabou' ? 'Sem saldo' : m.situacao === 'ultimas' ? 'Últimas unidades' : m.novo ? 'Novo' : null

export const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function bate(m: { codigo: string; nome: string; marca: string; categoria: string }, busca: string) {
  const alvo = semAcento(`${m.codigo} ${m.codigo.replace('-', '')} ${m.nome} ${m.marca} ${m.categoria}`)
  return semAcento(busca).split(/\s+/).filter(Boolean).every((p) => alvo.includes(p))
}
