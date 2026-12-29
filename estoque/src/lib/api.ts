import type { Falta, Ficha, Foto, Material, Pedido, PedidoNovo, Sessao, Vendedor } from '../tipos'
import { criarApiDemo } from './apiDemo'

/** `foto: null` remove a foto enviada. */
export interface Mudanca { mostrarQuantidade?: boolean; foto?: Foto | null }

/** Contrato com o servidor. Na Fase 2 entra aqui o servidor no Google, sem mexer nas telas. */
export interface Api {
  equipe(codigo: string): Promise<Vendedor[]>
  entrar(codigo: string, vendedorId: string): Promise<Sessao>
  catalogo(): Promise<Material[]>
  criarPedido(s: Sessao, p: PedidoNovo): Promise<Pedido>
  meusPedidos(s: Sessao): Promise<Pedido[]>
  cancelar(s: Sessao, numero: string): Promise<Pedido>
  /** Só para administrador. No servidor de verdade, cada chamada confere o login. */
  admin: { fichas(): Promise<Ficha[]>; mudar(codigos: string[], m: Mudanca): Promise<Ficha[]> }
}

export class ErroApi extends Error {
  constructor(mensagem: string, public faltas: Falta[] = []) { super(mensagem) }
}

export const api: Api = criarApiDemo()
