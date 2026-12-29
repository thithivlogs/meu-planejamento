import { SITE } from '../config/site'
import { CODIGO_DEMO, EQUIPE, MATERIAIS } from '../dados/exemplo'
import type { Falta, Ficha, Foto, Pedido, PedidoItem, Sessao } from '../tipos'
import { ErroApi, type Api } from './api'
import { apagar, chaves, gravar, ler } from './memoria'
import { livre, paraVendedor, repartir } from './regras'

interface Banco { materiais: Ficha[]; pedidos: Pedido[]; proximo: number }

const novo = (): Banco => ({ materiais: structuredClone(MATERIAIS), pedidos: [], proximo: 42 })
const dias = (n: number) => new Date(Date.now() - n * 864e5).toISOString()

/** Pedidos antigos inventados, só para a tela de acompanhamento ter o que mostrar. */
function exemplos(vendedorId: string): Pedido[] {
  const item = (codigo: string, quantidade: number): PedidoItem => ({ codigo, quantidade, nome: MATERIAIS.find((m) => m.codigo === codigo)!.nome })
  const k = vendedorId.slice(1)
  return [
    { numero: `${SITE.prefixoPedido}00${k}`, chave: `ex1${k}`, vendedorId, criadoEm: dias(1), status: 'Em separação', clienteNome: 'Bar do Porto', itens: [item('BJ-4001', 4), item('BC-5001', 100)] },
    { numero: `${SITE.prefixoPedido}01${k}`, chave: `ex2${k}`, vendedorId, criadoEm: dias(6), status: 'Recusado', motivo: 'O banner está emprestado até sexta. Peça de novo na semana que vem.', itens: [item('BN-7001', 1)] },
    { numero: `${SITE.prefixoPedido}02${k}`, chave: `ex3${k}`, vendedorId, criadoEm: dias(12), status: 'Entregue', clienteNome: 'Mercadinho Lua Nova', itens: [item('CT-1001', 20), item('FG-8001', 30)] },
  ]
}

/** Servidor de mentira que vive no aparelho. Segue as mesmas regras que o banco vai ter. */
export function criarApiDemo(atraso = 450): Api {
  const espera = () => new Promise((r) => setTimeout(r, atraso))
  const banco = () => ler<Banco | null>('demo3', null) ?? novo()
  const salvar = (b: Banco) => gravar('demo3', b)
  // as fotos ficam fora do banco para não regravar tudo a cada pedido
  const comFoto = (f: Ficha): Ficha => { const foto = ler<Foto | null>(`foto:${f.codigo}`, null); return foto ? { ...f, foto } : f }
  // o vendedor não recebe de qual campanha saiu cada unidade: isso poderia entregar um saldo oculto
  const publico = (p: Pedido): Pedido => ({ ...p, itens: p.itens.map(({ origem: _, ...i }) => i) })
  const conferir = (codigo: string) => {
    if (codigo.trim().toUpperCase() !== CODIGO_DEMO) throw new ErroApi('Código não confere. Peça o código atual para o Trade.')
  }

  return {
    async equipe(codigo) { await espera(); conferir(codigo); return EQUIPE },

    async entrar(codigo, vendedorId) {
      conferir(codigo)
      const vendedor = EQUIPE.find((v) => v.id === vendedorId)
      if (!vendedor) throw new ErroApi('Escolha seu nome na lista.')
      const b = banco()
      if (!b.pedidos.some((p) => p.vendedorId === vendedorId)) { b.pedidos.push(...exemplos(vendedorId)); salvar(b) }
      return { token: 'demo', vendedor }
    },

    async catalogo() { await espera(); return banco().materiais.map((f) => paraVendedor(comFoto(f))) },

    async criarPedido(s, novoPedido) {
      await espera()
      const b = banco()
      const repetido = b.pedidos.find((p) => p.chave === novoPedido.chave)
      if (repetido) return publico(repetido)
      if (!novoPedido.itens.length) throw new ErroApi('O carrinho está vazio.')

      const faltas: Falta[] = []
      const itens: PedidoItem[] = []
      for (const { codigo, quantidade } of novoPedido.itens) {
        const m = b.materiais.find((x) => x.codigo === codigo)
        if (!m) throw new ErroApi(`O material ${codigo} saiu do catálogo.`)
        if (!Number.isInteger(quantidade) || quantidade <= 0 || quantidade % m.multiplo) throw new ErroApi(`${m.nome} só sai de ${m.multiplo} em ${m.multiplo}.`)
        if (m.limite && quantidade > m.limite) throw new ErroApi(`${m.nome}: limite de ${m.limite} por pedido.`)
        const origem = repartir(m.saldos, quantidade)
        if (origem) itens.push({ codigo, nome: m.nome, quantidade, origem })
        else faltas.push({ codigo, nome: m.nome, ...(m.mostrarQuantidade && { disponivel: livre(m) }) })
      }
      if (faltas.length) throw new ErroApi('Não há saldo para tudo o que você pediu.', faltas)

      for (const it of itens) mexer(b, it, 1)
      const pedido: Pedido = {
        ...novoPedido, itens, vendedorId: s.vendedor.id, status: 'Recebido', criadoEm: new Date().toISOString(),
        numero: SITE.prefixoPedido + String(b.proximo++).padStart(4, '0'),
      }
      b.pedidos.push(pedido)
      salvar(b)
      return publico(pedido)
    },

    async meusPedidos(s) {
      await espera()
      return banco().pedidos.filter((p) => p.vendedorId === s.vendedor.id).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).map(publico)
    },

    async cancelar(s, numero) {
      await espera()
      const b = banco()
      const p = b.pedidos.find((x) => x.numero === numero && x.vendedorId === s.vendedor.id)
      if (!p) throw new ErroApi('Pedido não encontrado.')
      if (p.status !== 'Recebido') throw new ErroApi('Esse pedido já está em separação. Fale com o Trade.')
      p.status = 'Cancelado'
      for (const it of p.itens) mexer(b, it, -1)
      salvar(b)
      return publico(p)
    },

    admin: {
      async fichas() { await espera(); return banco().materiais.map(comFoto) },
      async mudar(codigos, { mostrarQuantidade, foto }) {
        await espera()
        const b = banco()
        if (foto !== undefined) for (const c of codigos) {
          if (!foto) apagar(`foto:${c}`)
          else gravar(`foto:${c}`, foto) // se o aparelho encher, vale até fechar a página
        }
        if (mostrarQuantidade !== undefined) { for (const f of b.materiais) if (codigos.includes(f.codigo)) f.mostrarQuantidade = mostrarQuantidade; salvar(b) }
        return b.materiais.map(comFoto)
      },
    },
  }
}

function mexer(b: Banco, it: PedidoItem, sinal: 1 | -1) {
  const m = b.materiais.find((x) => x.codigo === it.codigo)
  for (const o of it.origem ?? []) {
    const s = m?.saldos.find((x) => x.campanha === o.campanha)
    if (s) s.reservado += sinal * o.quantidade
  }
}

export function zerarDemo() { apagar('demo3'); chaves('foto:').forEach(apagar) }
export type { Sessao }
