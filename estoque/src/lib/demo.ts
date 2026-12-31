import { atender, type Ambiente, type Linha } from '../../servidor/nucleo.js'
import { planilhaDeExemplo } from '../dados/exemplo'
import { apagar, gravar, ler } from './memoria'

type Tabelas = Record<string, Linha[]>
const DB = 'demo6'
let erros: Record<string, number> = {}

/** Servidor de mentira que vive no aparelho. Usa as mesmas regras do servidor do Google. */
function ambiente(): Ambiente {
  // as fotos ficam à parte para não regravar tudo a cada pedido
  const guardado = ler<Tabelas | null>(DB, null), tab: Tabelas = { ...(guardado ?? planilhaDeExemplo()), Fotos: ler<Linha[]>('demo6-fotos', []) }
  let mudou = !guardado, mudouFoto = false
  const marca = (n: string) => { if (n === 'Fotos') mudouFoto = true; else mudou = true }
  return {
    banco: {
      t: (n) => tab[n],
      incluir: (n, o) => { tab[n].push(o); marca(n); return o },
      alterar: (n, o, m) => { Object.assign(o, m); marca(n) },
      trocar: (n, l) => { tab[n] = l; marca(n) },
      gravar: () => { if (mudou) { const { Fotos: _, ...resto } = tab; gravar(DB, resto) } if (mudouFoto) gravar('demo6-fotos', tab.Fotos) },
    },
    agora: () => Date.now(),
    hoje: () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) },
    // sem segredo de verdade: aqui não há o que proteger
    assinar: (t) => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36) },
    marcaAdmin: () => 'demo',
    senhaConfere: (s) => s.length >= 4,
    tentativas: (k) => erros[k] ?? 0,
    errou: (k) => { erros[k] = (erros[k] ?? 0) + 1 },
    aviso: {
      ler: () => ({ para: [], ligado: false, ultimo: {}, ...ler<object>('demo6-aviso', {}) }),
      gravar: (c) => gravar('demo6-aviso', c),
      enviar: () => 'Na demonstração nenhum email sai de verdade.',
    },
    registrar: (e) => console.error(e),
  }
}

export const demo = (atraso = 450) => async (req: { acao: string; dados?: unknown; token?: string }) => {
  if (atraso) await new Promise((r) => setTimeout(r, atraso))
  return structuredClone(atender(ambiente(), structuredClone(req)))
}
export function zerarDemo() { apagar(DB); apagar('demo6-fotos'); apagar('demo6-aviso'); erros = {} }
