import { semAcento } from './regras'
import type { TipoPlanilha } from './api'
import type { Ficha, Saida } from '../tipos'

/* ---------- entrada ---------- */

export interface Campo { id: string; nome: string; precisa?: boolean; tipo?: 'n' | 'data' | 'situacao'; achar: RegExp }
/** Colunas que cada planilha aceita e os nomes mais comuns no cabeçalho. A ordem decide quem escolhe primeiro. */
export const CAMPOS: Record<TipoPlanilha, Campo[]> = {
  hierarquia: [
    { id: 'setor', nome: 'Código do setor', precisa: true, achar: /^(cod(igo)?( do)? setor|setor|rota|territorio|cod(igo)?( do)? vendedor)$/ },
    { id: 'vendedor', nome: 'Nome do vendedor', precisa: true, achar: /^(nome( do)? (vendedor|rn)|vendedor|rn|representante|nome)$/ },
    { id: 'mesa', nome: 'Mesa ou supervisor', achar: /mesa|supervis|gerente|gv|coordenador|equipe/ },
    { id: 'pin', nome: 'PIN', achar: /^(pin|senha)$/ },
  ],
  clientes: [
    { id: 'codigo', nome: 'Código do PDV', precisa: true, achar: /^(cod(igo)?( do)?( cliente| pdv)?|pdv|nb|matricula|cliente cod(igo)?)$/ },
    { id: 'fantasia', nome: 'Nome fantasia', precisa: true, achar: /fantasia/ },
    { id: 'nome', nome: 'Nome do cliente', achar: /razao|^nome( do)?( cliente)?$|^cliente$/ },
    { id: 'canal', nome: 'Canal', achar: /canal|segmento|tipologia/ },
    { id: 'setor', nome: 'Setor', achar: /setor|rota|territorio/ },
  ],
  materiais: [
    { id: 'codigo', nome: 'Código do material', achar: /^(cod(igo)?( do)?( material| item| produto)?|sku)$/ },
    { id: 'nome', nome: 'Material', precisa: true, achar: /^(material|materiais|item|itens|produto|descricao|nome( do)?( material| produto| item)?)/ },
    { id: 'quantidade', nome: 'Quantidade contada', precisa: true, tipo: 'n', achar: /quant|qtd|qtde|estoque|saldo|contagem|total/ },
    { id: 'marca', nome: 'Marca', achar: /marca/ },
    { id: 'categoria', nome: 'Categoria', achar: /categoria|tipo|familia|grupo/ },
    { id: 'dimensoes', nome: 'Medidas', achar: /medida|dimens|tamanho/ },
    { id: 'campanha', nome: 'Campanha', achar: /campanha|acao/ },
    { id: 'custo', nome: 'Valor de uma unidade', tipo: 'n', achar: /custo|valor|preco/ },
  ],
  saidas: [
    { id: 'pdv', nome: 'Código do PDV', achar: /^(cod(igo)?( do)?( cliente| pdv)?|pdv|nb)$/ },
    { id: 'fantasia', nome: 'Nome fantasia', achar: /fantasia|^nome( do)?( cliente| pdv)?$|^cliente$/ },
    { id: 'material', nome: 'Material', precisa: true, achar: /^(material|materiais|item|produto|descricao)/ },
    { id: 'codigo', nome: 'Código do material', achar: /cod(igo)?( do)? (material|item|produto)|sku/ },
    { id: 'quantidade', nome: 'Quantidade', tipo: 'n', achar: /quant|qtd|qtde/ },
    { id: 'data', nome: 'Data de saída', tipo: 'data', achar: /data|saida|entrega/ },
    { id: 'situacao', nome: 'Situação', tipo: 'situacao', achar: /status|situacao/ },
    { id: 'valor', nome: 'Valor total', tipo: 'n', achar: /valor|custo|investi/ },
    { id: 'setor', nome: 'Setor', achar: /setor|rota/ },
    { id: 'vendedor', nome: 'Vendedor', achar: /vendedor|^rn$|solicitante/ },
    { id: 'canal', nome: 'Canal', achar: /canal|segmento/ },
  ],
}

export type Celula = string | number | boolean | Date | null | undefined
export interface Aba { nome: string; linhas: Celula[][] }
const limpo = (v: Celula) => semAcento(v instanceof Date ? '' : v).replace(/[^a-z0-9]+/g, ' ').trim()

/** Texto colado do Excel (separado por tab) ou CSV com ponto e vírgula ou vírgula. */
export function lerTexto(t: string): Celula[][] {
  t = t.replace(/^\uFEFF/, '')
  const topo = t.split('\n', 1)[0], sep = topo.includes('\t') ? '\t' : topo.split(';').length >= topo.split(',').length ? ';' : ','
  const linhas: string[][] = [[]]
  let c = '', aspas = false
  const fecha = () => { linhas.at(-1)!.push(c.trim()); c = '' }
  for (let i = 0; i < t.length; i++) {
    const x = t[i]
    if (aspas) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++ } else aspas = false } else c += x }
    else if (x === '"' && !c) aspas = true
    else if (x === sep) fecha()
    else if (x === '\n') { fecha(); linhas.push([]) } else if (x !== '\r') c += x
  }
  fecha()
  return linhas.filter((l) => l.some(Boolean))
}
export async function lerArquivo(f: File): Promise<Aba[]> {
  if (/\.xlsx$/i.test(f.name)) {
    const { default: ler } = await import('read-excel-file/browser')
    try { return (await ler(f)).map((a) => ({ nome: a.sheet, linhas: a.data as Celula[][] })).filter((a) => a.linhas.length > 1) } catch { throw new Error('Não consegui abrir essa planilha. Se ela tiver senha, tire a senha e salve de novo.') }
  }
  if (/\.(csv|txt|tsv)$/i.test(f.name)) {
    const b = await f.arrayBuffer()
    // o Excel brasileiro costuma salvar CSV fora do UTF-8
    let t: string
    try { t = new TextDecoder('utf-8', { fatal: true }).decode(b) } catch { t = new TextDecoder('windows-1252').decode(b) }
    return [{ nome: f.name, linhas: lerTexto(t) }]
  }
  throw new Error('Envie em .xlsx ou .csv. Se o arquivo for .xls ou .xlsb, abra no Excel e salve como .xlsx.')
}

/** Descobre qual linha é o cabeçalho e qual coluna é cada campo. */
export function mapear(tipo: TipoPlanilha, linhas: Celula[][]) {
  let melhor = { linha: 0, mapa: {} as Record<string, number>, pontos: -1 }
  linhas.slice(0, 25).forEach((l, n) => {
    const nomes = Array.from(l, limpo), usado = new Set<number>(), mapa: Record<string, number> = {}
    for (const c of CAMPOS[tipo]) {
      const i = nomes.findIndex((x, j) => x && !usado.has(j) && c.achar.test(x))
      if (i >= 0) { mapa[c.id] = i; usado.add(i) }
    }
    const pontos = Object.keys(mapa).length + CAMPOS[tipo].filter((c) => c.precisa && c.id in mapa).length * 2
    if (pontos > melhor.pontos) melhor = { linha: n, mapa, pontos }
  })
  return melhor
}

/** Número brasileiro: "1.234,50", "R$ 12,00", 12.5. */
export function numero(v: Celula) {
  if (typeof v === 'number') return v
  let t = String(v ?? '').replace(/[^\d.,-]/g, '')
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  return t ? Number(t) : NaN
}
/** Vira AAAA-MM-DD. Aceita data do Excel, 05/01/2026, 5/1/26 e 2026-01-05. */
export function dataIso(v: Celula, ano = new Date().getFullYear()) {
  if (v instanceof Date) return Number.isNaN(+v) ? '' : v.toISOString().slice(0, 10)
  if (typeof v === 'number') return v > 20000 && v < 80000 ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : ''
  const t = String(v ?? '').trim(), i = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t), b = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?/.exec(t)
  const [a, m, d] = i ? [+i[1], +i[2], +i[3]] : b ? [b[3] ? (+b[3] < 100 ? 2000 + +b[3] : +b[3]) : ano, +b[2], +b[1]] : [0, 0, 0]
  const x = new Date(Date.UTC(a, m - 1, d))
  return a && x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : ''
}
/** Do controle de hoje: em branco é o que ainda espera chegar no estoque. */
export function situacao(v: Celula, data: string, hoje = new Date().toISOString().slice(0, 10)) {
  const t = limpo(v)
  if (/aguard|falta|sem estoque|esper|pend|chegar/.test(t)) return 'Aguardando estoque'
  if (/program|agend|entregar|separa|para entreg|nao entreg|em rota/.test(t)) return 'Programado'
  if (/entreg|^ok$|saiu|finaliz|conclu/.test(t)) return 'Entregue'
  return !data ? 'Aguardando estoque' : data > hoje ? 'Programado' : 'Entregue'
}

export interface Leitura { linhas: Record<string, string | number>[]; erros: { linha: number; motivo: string }[] }
export function converter(tipo: TipoPlanilha, dados: Celula[][], cabecalho: number, mapa: Record<string, number>): Leitura {
  // a planilha baixada daqui traz pedidos que já estão no site
  const doSite = Array.from(dados[cabecalho] ?? [], limpo).indexOf('pedido')
  const linhas: Leitura['linhas'] = [], erros: Leitura['erros'] = []
  dados.slice(cabecalho + 1).forEach((l, n) => {
    const o: Record<string, string | number> = {}, linha = cabecalho + n + 2
    let motivo = '', cheia = false
    for (const c of CAMPOS[tipo]) {
      if (!(mapa[c.id] >= 0)) continue
      const v = l[mapa[c.id]], t = v instanceof Date ? '' : String(v ?? '').trim()
      if (t || v instanceof Date) cheia = true
      if (c.tipo === 'n') { if (t) { const x = numero(v); if (!Number.isFinite(x) || x < 0) motivo ||= `${c.nome}: "${t}" não é um número válido`; else o[c.id] = x } }
      else if (c.tipo === 'data') o[c.id] = dataIso(v)
      else if (c.tipo === 'situacao') continue
      else o[c.id] = t
      if (c.precisa && !t && !(v instanceof Date)) motivo ||= `Falta ${c.nome.toLowerCase()}`
    }
    if (!cheia) return
    if (tipo === 'saidas') {
      if (doSite >= 0 && /^TR-\d+$/.test(String(l[doSite] ?? ''))) motivo = `O pedido ${l[doSite]} já está no site`
      o.situacao = situacao(l[mapa.situacao] ?? (o.data ? '' : l[mapa.data]), String(o.data ?? ''))
      if (!o.pdv && !o.fantasia) motivo ||= 'Falta o PDV'
    }
    if (motivo) erros.push({ linha, motivo }); else linhas.push(o)
  })
  return { linhas, erros }
}

/* ---------- saída ---------- */

const soma = <T>(l: T[], f: (x: T) => number) => l.reduce((s, x) => s + f(x), 0)
/** Quanto cada PDV recebeu. Só conta o que já saiu de verdade. */
export function porPdv(saidas: Saida[]) {
  const m = new Map<string, { chave: string; pdv: string; fantasia: string; cliente: string; canal: string; setor: string; valor: number; unidades: number; ultima: string; linhas: Saida[] }>()
  for (const s of saidas) {
    if (s.situacao === 'Recusado' || s.situacao === 'Cancelado' || !s.quantidade) continue
    const chave = s.pdv.replace(/^0+(?=.)/, '') || limpo(s.fantasia)
    let x = m.get(chave)
    if (!x) m.set(chave, (x = { chave, pdv: s.pdv, fantasia: s.fantasia, cliente: s.cliente, canal: s.canal, setor: s.setor, valor: 0, unidades: 0, ultima: '', linhas: [] }))
    x.linhas.push(s)
    if (s.situacao === 'Entregue') { x.valor += s.valor; x.unidades += s.quantidade; if (s.data > x.ultima) x.ultima = s.data }
  }
  for (const x of m.values()) x.linhas.sort((a, b) => (b.data || b.criadoEm).localeCompare(a.data || a.criadoEm))
  return [...m.values()].sort((a, b) => b.valor - a.valor)
}
/** Data que vale para o filtro de período: a de saída ou, sem ela, a do pedido. */
export const dataDe = (s: Saida) => s.data || s.criadoEm.slice(0, 10)

type Valor = string | number | Date | null
interface Coluna { t: string; l: number; f?: string }
export function montarAbas(fichas: Ficha[], saidas: Saida[]) {
  const R = 'R$ #,##0.00', D = 'dd/mm/yyyy', N = '#,##0', dia = (s: string) => (s ? new Date(`${s}T00:00:00Z`) : null)
  const est = fichas.map((f) => { const t = soma(f.saldos, (s) => s.total), r = soma(f.saldos, (s) => s.reservado); return [f.codigo, f.nome, f.marca, f.categoria, t, r, t - r, f.custo || null, f.custo * t || null, f.ativo ? 'Sim' : 'Não'] as Valor[] })
  const linha = (s: Saida): Valor[] => [dia(s.data), s.situacao, s.pedido, s.setor, s.vendedor, s.mesa, s.pdv, s.fantasia, s.cliente, s.canal, s.codigo, s.material, s.quantidade, s.valor || null]
  const cols: Coluna[] = [{ t: 'Data de saída', l: 14, f: D }, { t: 'Situação', l: 20 }, { t: 'Pedido', l: 11 }, { t: 'Setor', l: 9 }, { t: 'Vendedor', l: 24 }, { t: 'Mesa', l: 16 }, { t: 'Código do PDV', l: 15 }, { t: 'Nome fantasia', l: 30 }, { t: 'Cliente', l: 30 }, { t: 'Canal', l: 18 }, { t: 'Código do material', l: 19 }, { t: 'Material', l: 34 }, { t: 'Quantidade', l: 12, f: N }, { t: 'Valor', l: 14, f: R }]
  const ord = [...saidas].filter((s) => s.quantidade).sort((a, b) => dataDe(b).localeCompare(dataDe(a)))
  return [
    { nome: 'Estoque', cols: [{ t: 'Código', l: 12 }, { t: 'Material', l: 34 }, { t: 'Marca', l: 16 }, { t: 'Categoria', l: 20 }, { t: 'Total', l: 11, f: N }, { t: 'Reservado', l: 12, f: N }, { t: 'Livre', l: 11, f: N }, { t: 'Valor unitário', l: 15, f: R }, { t: 'Valor em estoque', l: 17, f: R }, { t: 'No catálogo', l: 13 }] as Coluna[], linhas: est },
    { nome: 'Entregues', cols, linhas: ord.filter((s) => s.situacao === 'Entregue').map(linha) },
    { nome: 'A entregar', cols, linhas: ord.filter((s) => ['Pedido novo', 'Programado', 'Aguardando estoque'].includes(s.situacao)).map(linha) },
    { nome: 'Investido por PDV', cols: [{ t: 'Código do PDV', l: 15 }, { t: 'Nome fantasia', l: 30 }, { t: 'Cliente', l: 30 }, { t: 'Canal', l: 18 }, { t: 'Setor', l: 9 }, { t: 'Unidades entregues', l: 20, f: N }, { t: 'Investido', l: 15, f: R }, { t: 'Última entrega', l: 16, f: D }] as Coluna[], linhas: porPdv(saidas).filter((p) => p.unidades).map((p) => [p.pdv, p.fantasia, p.cliente, p.canal, p.setor, p.unidades, Math.round(p.valor * 100) / 100, dia(p.ultima)] as Valor[]) },
  ]
}
export async function baixarExcel(fichas: Ficha[], saidas: Saida[], nome: string) {
  const { default: escrever } = await import('write-excel-file/browser')
  const blob = await escrever(montarAbas(fichas, saidas).map((a) => ({
    sheet: a.nome, stickyRowsCount: 1, columns: a.cols.map((c) => ({ width: c.l })),
    data: [a.cols.map((c) => ({ value: c.t, fontWeight: 'bold' as const, textColor: '#ffffff', backgroundColor: '#14502a', height: 24, alignVertical: 'center' as const })),
      ...a.linhas.map((l) => l.map((v, i) => (v === null || v === '' ? null : v instanceof Date ? { value: v, type: Date, format: a.cols[i].f } : typeof v === 'number' ? { value: v, type: Number, format: a.cols[i].f } : { value: v, type: String })))],
  }))).toBlob()
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nome })
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
