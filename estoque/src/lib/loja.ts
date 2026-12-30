import { flushSync } from 'react-dom'
import { create } from 'zustand'
import type { Material, Sessao } from '../tipos'
import { api, ErroApi, recado } from './api'
import { buscarFotos } from './fotos'
import { apagar, gravar, ler } from './memoria'
import { poucoMovimento } from './movimento'
import { encaixar } from './regras'

export type Ordem = 'destaque' | 'nome' | 'saldo'
export interface Filtros { busca: string; marca: string; categoria: string; campanha: string; ordem: Ordem }
export const SEM_FILTROS: Filtros = { busca: '', marca: '', categoria: '', campanha: '', ordem: 'destaque' }

type Item = { codigo: string; quantidade: number }
interface Carrinho { chave: string; itens: Item[] }
interface Aviso { id: number; texto: string; acao?: { rotulo: string; fazer: () => void } }

interface Loja {
  sessao: Sessao | null
  /** Acesso do administrador. O servidor confere e vence em 12 horas. */
  admin: string
  /** Sobe quando chega foto nova, para as imagens se redesenharem. */
  fotosV: number
  materiais: Material[] | null
  erroCatalogo: boolean
  carrinho: Carrinho
  filtros: Filtros
  compacto: boolean
  tema: 'light' | 'dark'
  aviso: Aviso | null
  entrar(s: Sessao | null): void
  entrarAdmin(token: string): void
  /** Acesso vencido volta para a entrada. Devolve o texto do erro para a tela. */
  tratar(e: unknown, padrao?: string): string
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

// aparelho que ficou com os dois acessos guardados: vale só o do vendedor
if (ler('sessao2', null)) apagar('admin')

export const useLoja = create<Loja>((set, get) => ({
  sessao: ler<Sessao | null>('sessao2', null),
  admin: ler('admin', ''),
  fotosV: 0,
  materiais: ler<Material[] | null>('catalogo', null),
  erroCatalogo: false,
  carrinho: ler<Carrinho>('carrinho', { chave: novaChave(), itens: [] }),
  filtros: SEM_FILTROS,
  compacto: ler('compacto', false),
  tema: (document.documentElement.dataset.theme as 'light' | 'dark') || 'dark',
  aviso: null,

  // um acesso por vez no aparelho: quem entra com o setor nunca herda o do administrador
  entrar(sessao) { if (sessao) { apagar('admin'); set({ admin: '' }) } gravar('sessao2', sessao); if (!sessao) { apagar('catalogo'); set({ materiais: null }) } set({ sessao }) },
  entrarAdmin(admin) { gravar('admin', admin); set({ admin }) },
  tratar(e, padrao) {
    if (e instanceof ErroApi && e.sessao) {
      if (location.hash.startsWith('#admin')) get().entrarAdmin(''); else get().entrar(null)
      get().avisar(e.message)
    }
    return recado(e, padrao)
  },

  async carregar() {
    const sessao = get().sessao
    if (!sessao) return
    set({ erroCatalogo: false })
    try {
      const { vendedor, materiais } = await api.catalogo(sessao)
      if (get().sessao?.token !== sessao.token) return
      gravar('catalogo', materiais); set({ materiais })
      // o que foi ocultado sai também do carrinho, senão o envio trava num item que a pessoa não vê
      const itens = get().carrinho.itens, ficam = itens.filter((i) => materiais.some((x) => x.codigo === i.codigo)), fora = itens.length - ficam.length
      if (fora) { get().trocarItens(ficam); get().avisar(fora === 1 ? 'Um material não está mais disponível e saiu do seu pedido.' : `${fora} materiais não estão mais disponíveis e saíram do seu pedido.`) }
      if (JSON.stringify(vendedor) !== JSON.stringify(sessao.vendedor)) { const s = { ...sessao, vendedor }; gravar('sessao2', s); set({ sessao: s }) }
      void buscarFotos(materiais, 'p', sessao.token, false, () => set((e) => ({ fotosV: e.fotosV + 1 })))
    } catch (e) {
      const texto = get().tratar(e)
      if (get().materiais) get().avisar(`Mostrando a última versão guardada. ${texto}`); else set({ erroCatalogo: true })
    }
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
