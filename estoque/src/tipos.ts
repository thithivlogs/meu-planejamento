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
  /** Muda quando o administrador troca a foto. */
  versaoFoto?: string
  /** Em que foi contado: Unidade, Caixa ou Pacote. */
  medida?: string
  /** Códigos da empresa. O `codigo` é interno do site e só aparece quando estes faltam. */
  pier?: string
  sap?: string
  /** Unidades em cada caixa. Acima de 1, o vendedor escolhe entre unidade e caixa. A quantidade é sempre em unidades. */
  caixa?: number
  /** Caixa ou Pacote. */
  embalagem?: string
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
  /** Valor de uma unidade, para saber quanto foi investido em cada PDV. */
  custo: number
  /** Canais com regra: 0 é não vai, outro número é o máximo por pedido. */
  canais?: Record<string, number>
  ativo: boolean
}

/** Quem entra pelo nome vem com o setor vazio e a função em `mesa`. */
export interface Vendedor { setor: string; nome: string; mesa: string }
export interface Sessao { token: string; vendedor: Vendedor }

export interface Cliente { codigo: string; fantasia: string; nome: string; canal: string }
/** Material que o PDV já recebeu ou vai receber. */
export interface Recebido { codigo: string; material: string; quantidade: number; situacao: string; data: string; pedidoEm?: string }

export interface PedidoNovo {
  /** Chave de idempotência: a mesma chave nunca gera dois pedidos. */
  chave: string
  itens: { codigo: string; quantidade: number; por?: number; emCaixa?: boolean }[]
  pdvCodigo: string
  pdvFantasia?: string
  precisaEm?: string
  observacao?: string
}

export interface PedidoItem { id: string; codigo: string; nome: string; quantidade: number; custo?: number; medida?: string; por?: number; embalagem?: string }
export interface Pedido {
  numero: string
  criadoEm: string
  status: Status
  pdv: Cliente
  precisaEm?: string
  /** Data de saída: prevista até entregar, real depois. */
  saidaEm?: string
  observacao?: string
  motivo?: string
  itens: PedidoItem[]
}
export interface PedidoAdmin extends Pedido { vendedor: Vendedor; foraDaBase: boolean; repetido?: string; nota?: string; carro?: string; motorista?: string; pier?: boolean }
export interface MudancaPedido { numero: string; era: Status; status?: Status; saidaEm?: string; motivo?: string; nota?: string; carro?: string; motorista?: string; pier?: boolean; itens?: { id: string; quantidade: number }[] }

export interface Saida { id: string; pedido: string; situacao: string; data: string; setor: string; vendedor: string; mesa: string; pdv: string; fantasia: string; cliente: string; canal: string; codigo: string; material: string; quantidade: number; valor: number; criadoEm: string; medida?: string; nota?: string; carro?: string; motorista?: string; pier?: boolean }
/** Mudança em linhas que vieram da planilha de controle. */
export interface MudancaSaida { ids: string[]; situacao?: string; quantidade?: number; saidaEm?: string; nota?: string; carro?: string; motorista?: string; pier?: boolean; codigo?: string; baixar?: boolean }
export interface ClienteAdmin extends Cliente { setor: string; vendedor: string }
/** Aviso de pedido novo por email. */
export interface Aviso { para: string[]; ligado: boolean; ultimo: { quando?: string; pedido?: string; erro?: string } }
/** `versao` só vem do servidor novo. */
export interface Base { versao?: number; equipe?: { nome: string; funcao: string; pin: boolean }[]; canais?: string[]; setores: { setor: string; vendedor: string; mesa: string; pin: boolean; ativo: boolean }[]; clientes: number; historico: number }

export type Falta = { codigo: string; nome: string; disponivel?: number }
