import type { Falta, Material, Pedido, PedidoNovo, Sessao, Vendedor } from '../tipos'
import { criarApiDemo } from './apiDemo'

/** Contrato com o servidor. Na Fase 2 o Supabase entra aqui, sem mexer nas telas. */
export interface Api {
  equipe(codigo: string): Promise<Vendedor[]>
  entrar(codigo: string, vendedorId: string): Promise<Sessao>
  catalogo(): Promise<Material[]>
  criarPedido(s: Sessao, p: PedidoNovo): Promise<Pedido>
  meusPedidos(s: Sessao): Promise<Pedido[]>
  cancelar(s: Sessao, numero: string): Promise<Pedido>
}

export class ErroApi extends Error {
  constructor(mensagem: string, public faltas: Falta[] = []) { super(mensagem) }
}

export const api: Api = criarApiDemo()
