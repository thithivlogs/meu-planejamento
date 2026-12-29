import type { Material, Saldo } from '../tipos'

export const disponivel = (m: Pick<Material, 'saldos'>) =>
  m.saldos.reduce((s, x) => s + Math.max(0, x.total - x.reservado), 0)

/** Maior quantidade que cabe em um pedido: saldo e limite, arredondados para baixo no múltiplo. */
export function maximo(m: Material) {
  const teto = Math.min(disponivel(m), m.limite ?? Infinity)
  return Math.floor(teto / m.multiplo) * m.multiplo
}

/** Encaixa um número qualquer no múltiplo de saída, sem passar do máximo. */
export function encaixar(m: Material, qtd: number) {
  if (!Number.isFinite(qtd)) return 0
  return Math.max(0, Math.min(maximo(m), Math.ceil(qtd / m.multiplo) * m.multiplo))
}

/** Explica por que não dá para pedir mais. */
export function motivoDoLimite(m: Material) {
  const d = disponivel(m)
  if (d === 0) return 'Sem saldo no momento.'
  if (m.limite && m.limite <= d) return `Limite de ${m.limite} por pedido.`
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

export const selo = (m: Material): 'Sem saldo' | 'Últimas unidades' | 'Novo' | null => {
  const d = disponivel(m)
  return d === 0 ? 'Sem saldo' : d <= m.minimo ? 'Últimas unidades' : m.novo ? 'Novo' : null
}

export const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function bate(m: Material, busca: string) {
  const alvo = semAcento(`${m.codigo} ${m.codigo.replace('-', '')} ${m.nome} ${m.marca} ${m.categoria}`)
  return semAcento(busca).split(/\s+/).filter(Boolean).every((p) => alvo.includes(p))
}
