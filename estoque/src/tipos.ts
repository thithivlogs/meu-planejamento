export const STATUS = ['Recebido', 'Em separação', 'Pronto para retirada', 'Entregue'] as const
export type Status = (typeof STATUS)[number] | 'Recusado' | 'Cancelado'

export interface Saldo { campanha: string; total: number; reservado: number }

/** Foto enviada pelo administrador, já recortada em 4:5. */
export interface Foto { p: string; g: string }

interface Dados {
  codigo: string
  nome: string
  marca: string
  categoria: string
  dimensoes: string
  observacoes?: string
  /** Normal é 1. Acima disso, só sai de tantos em tantos, se o administrador quiser. */
  multiplo: number
  /** Máximo por pedido, quando houver. */
  limite?: number
  novo?: boolean
  foto?: Foto
}

/** O que o vendedor recebe. Com a quantidade oculta, os números nem saem do servidor. */
export interface Material extends Dados {
  situacao: 'tem' | 'ultimas' | 'acabou'
  disponivel?: number
  campanhas: { nome: string; tem: boolean; disponivel?: number }[]
}

/** Cadastro completo, que só o administrador recebe. */
export interface Ficha extends Dados {
  /** Do saldo mínimo para baixo aparece "Últimas unidades". */
  minimo: number
  criadoEm: string
  mostrarQuantidade: boolean
  saldos: Saldo[]
}

export interface Vendedor { id: string; nome: string; mesa: string }
export interface Sessao { token: string; vendedor: Vendedor }

export interface PedidoNovo {
  /** Chave de idempotência: a mesma chave nunca gera dois pedidos. */
  chave: string
  itens: { codigo: string; quantidade: number }[]
  clienteCodigo?: string
  clienteNome?: string
  precisaEm?: string
  observacao?: string
}

export interface PedidoItem { codigo: string; nome: string; quantidade: number; origem?: { campanha: string; quantidade: number }[] }
export interface Pedido extends Omit<PedidoNovo, 'itens'> {
  numero: string
  vendedorId: string
  criadoEm: string
  status: Status
  motivo?: string
  itens: PedidoItem[]
}

export type Falta = { codigo: string; nome: string; disponivel?: number }
