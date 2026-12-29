import { flushSync } from 'react-dom'
import { create } from 'zustand'
import type { Material, Sessao } from '../tipos'
import { api } from './api'
import { gravar, ler } from './memoria'
import { poucoMovimento } from './movimento'
import { encaixar } from './regras'

export type Ordem = 'destaque' | 'nome' | 'saldo'
export interface Filtros { busca: string; marca: string; categoria: string; campanha: string; semSaldo: boolean; ordem: Ordem }
export const SEM_FILTROS: Filtros = { busca: '', marca: '', categoria: '', campanha: '', semSaldo: true, ordem: 'destaque' }

type Item = { codigo: string; quantidade: number }
interface Carrinho { chave: string; itens: Item[] }
interface Aviso { id: number; texto: string; acao?: { rotulo: string; fazer: () => void } }

interface Loja {
  sessao: Sessao | null
  materiais: Material[] | null
  erroCatalogo: boolean
  carrinho: Carrinho
  filtros: Filtros
  compacto: boolean
  tema: 'light' | 'dark'
  aviso: Aviso | null
  entrar(s: Sessao | null): void
  carregar(): Promise<void>
  /** Define a quantidade já encaixada nas regras. Zero remove. */
  definir(codigo: string, qtd: number): void
  trocarItens(itens: Item[]): void
  filtrar(f: Partial<Filtros>): void
  alternarCompacto(): void
  alternarTema(e?: { clientX: number; clientY: number }): void
  avisar(texto: string, acao?: Aviso['acao']): void
  fecharAviso(id?: number): void
}

const novaChave = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
let n = 0

export const useLoja = create<Loja>((set, get) => ({
  sessao: ler<Sessao | null>('sessao', null),
  materiais: null,
  erroCatalogo: false,
  carrinho: ler<Carrinho>('carrinho', { chave: novaChave(), itens: [] }),
  filtros: SEM_FILTROS,
  compacto: ler('compacto', false),
  tema: (document.documentElement.dataset.theme as 'light' | 'dark') || 'dark',
  aviso: null,

  entrar(sessao) { gravar('sessao', sessao); set({ sessao }) },

  async carregar() {
    set({ erroCatalogo: false })
    try { set({ materiais: await api.catalogo() }) } catch { set({ erroCatalogo: true }) }
  },

  definir(codigo, qtd) {
    const m = get().materiais?.find((x) => x.codigo === codigo)
    const q = m ? encaixar(m, qtd) : 0
    const itens = get().carrinho.itens
    const existe = itens.some((i) => i.codigo === codigo)
    get().trocarItens(
      q === 0 ? itens.filter((i) => i.codigo !== codigo)
        : existe ? itens.map((i) => (i.codigo === codigo ? { ...i, quantidade: q } : i))
          : [...itens, { codigo, quantidade: q }],
    )
  },
  // Carrinho diferente é outro pedido, então ganha outra chave. Reenviar o mesmo carrinho mantém a chave.
  trocarItens(itens) {
    const carrinho = { chave: novaChave(), itens }
    gravar('carrinho', carrinho)
    set({ carrinho })
  },

  filtrar: (f) => set((e) => ({ filtros: { ...e.filtros, ...f } })),
  alternarCompacto: () => set((e) => { gravar('compacto', !e.compacto); return { compacto: !e.compacto } }),
  alternarTema(e) {
    const tema = get().tema === 'dark' ? 'light' : 'dark'
    const mudar = () => { document.documentElement.dataset.theme = tema; gravar('tema', tema); set({ tema }) }
    if (!document.startViewTransition || poucoMovimento()) return mudar()
    const x = e?.clientX || innerWidth / 2, y = e?.clientY || innerHeight / 2, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    document.startViewTransition(() => flushSync(mudar)).ready.then(() =>
      document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {})
  },
  avisar: (texto, acao) => set({ aviso: { id: ++n, texto, acao } }),
  fecharAviso: (id) => set((e) => (id && e.aviso?.id !== id ? e : { aviso: null })),
}))

export const useQtd = (codigo: string) => useLoja((e) => e.carrinho.itens.find((i) => i.codigo === codigo)?.quantidade ?? 0)
