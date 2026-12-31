import { SITE } from '../config/site'
import type { Aviso, Base, Cliente, ClienteAdmin, Falta, Ficha, Foto, Material, MudancaPedido, MudancaSaida, Pedido, PedidoAdmin, PedidoNovo, Recebido, Saida, Sessao, Vendedor } from '../tipos'

/** `foto: null` remove a foto enviada. */
export interface Mudanca { /** Falso esconde o material dos vendedores. */ ativo?: boolean; mostrarQuantidade?: boolean; foto?: Foto | null; canais?: Record<string, number> }
export interface FichaNova { codigo?: string; nome?: string; marca?: string; categoria?: string; dimensoes?: string; observacoes?: string; custo?: number; medida?: string; pier?: string; sap?: string; caixa?: number; minimo?: number; limite?: number; ativo?: boolean; saldos?: { campanha: string; total: number }[]; motivo?: string }
export type TipoPlanilha = 'hierarquia' | 'clientes' | 'materiais' | 'codigos' | 'saidas'

type Resposta = { ok: true; dados: unknown } | { ok: false; erro: string; faltas?: unknown; sessao?: boolean }
type Enviar = (req: { acao: string; dados?: unknown; token?: string }) => Promise<Resposta>

export class ErroApi extends Error {
  constructor(mensagem: string, public faltas: Falta[] = [], public sessao = false) { super(mensagem) }
}

export const NA_DEMO = !SITE.servidor

/** O corpo vai como texto simples porque o Google não responde à checagem que o navegador faz com JSON. */
const google: Enviar = async (req) => {
  const r = await fetch(SITE.servidor, { method: 'POST', body: JSON.stringify(req), signal: AbortSignal.timeout(req.acao === 'adm.importar' ? 180_000 : 40_000) })
  return (await r.json()) as Resposta
}
const local: Enviar = async (req) => (await import('./demo')).demo()(req)

export function criarApi(enviar: Enviar) {
  const pedir = async <T>(acao: string, dados?: unknown, token?: string) => {
    const r = await enviar({ acao, dados, token })
    if (!r.ok) throw new ErroApi(r.erro, r.faltas as Falta[] | undefined, r.sessao)
    return r.dados as T
  }
  return {
    entrar: (setor: string, pin?: string) => pedir<Sessao | { precisaPin: true }>('entrar', { setor, pin }),
    entrarPorNome: (nome: string, pin?: string) => pedir<Sessao | { precisaPin: true }>('entrar', { nome, pin }),
    catalogo: (s: Sessao) => pedir<{ vendedor: Vendedor; materiais: Material[] }>('catalogo', undefined, s.token),
    fotos: (token: string, codigos: string[], tam: 'p' | 'g', admin = false) => pedir<Record<string, string>>(admin ? 'adm.fotos' : 'fotos', { codigos, tam }, token),
    carteira: (s: Sessao) => pedir<Cliente[]>('carteira', undefined, s.token),
    pdv: (s: Sessao, codigo: string) => pedir<{ cliente: Cliente | null; recebidos: Recebido[]; regras?: Record<string, number> }>('pdv', { codigo }, s.token),
    criarPedido: (s: Sessao, p: PedidoNovo) => pedir<Pedido>('criarPedido', p, s.token),
    meusPedidos: (s: Sessao) => pedir<Pedido[]>('meusPedidos', undefined, s.token),
    cancelar: (s: Sessao, numero: string) => pedir<Pedido>('cancelar', { numero }, s.token),
    entrarAdmin: (senha: string) => pedir<{ token: string }>('adm.entrar', { senha }),
    /** Cada chamada leva o token, e o servidor confere em todas. */
    admin: (token: string) => ({
      pedidos: () => pedir<PedidoAdmin[]>('adm.pedidos', undefined, token),
      fichas: () => pedir<Ficha[]>('adm.fichas', undefined, token),
      saidas: () => pedir<Saida[]>('adm.saidas', undefined, token),
      base: () => pedir<Base>('adm.base', undefined, token),
      pedido: (m: MudancaPedido) => pedir<PedidoAdmin>('adm.pedido', m, token),
      mudar: (codigos: string[], m: Mudanca) => pedir<Ficha[]>('adm.mudar', { codigos, ...m }, token),
      saida: (m: MudancaSaida) => pedir<Saida[]>('adm.saida', m, token),
      pdv: (codigo: string) => pedir<ClienteAdmin | null>('adm.pdv', { codigo }, token),
      aviso: (m: { para?: string[]; ligado?: boolean; testar?: boolean } = {}) => pedir<Aviso>('adm.aviso', m, token),
      equipe: (equipe: { nome: string; funcao?: string; pin?: string }[]) => pedir<Base>('adm.equipe', { equipe }, token),
      material: (f: FichaNova) => pedir<Ficha[]>('adm.material', f, token),
      importar: (tipo: TipoPlanilha, linhas: Record<string, string | number>[]) => pedir<{ gravadas: number; novos?: number; faltou?: string[] }>('adm.importar', { tipo, linhas }, token),
    }),
  }
}
export type ApiAdmin = ReturnType<ReturnType<typeof criarApi>['admin']>

export const api = criarApi(NA_DEMO ? local : google)
/** Texto para a tela: erro do servidor como veio, erro de rede explicado. */
export const recado = (e: unknown, padrao = 'Não deu para falar com o servidor. Confira a internet e tente de novo.') => (e instanceof ErroApi ? e.message : padrao)
