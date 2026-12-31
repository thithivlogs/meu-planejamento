import { ShoppingBasket, Trash2 } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useLoja } from '../lib/loja'
import { suave } from '../lib/movimento'
import { codigoDe, maximo, motivoDoLimite, porExtenso, temCaixa } from '../lib/regras'
import { trocar, voltar } from '../lib/rota'
import { useContador } from '../pecas/BotaoCarrinho'
import { Painel } from '../pecas/Camada'
import { Miniatura } from '../pecas/Foto'
import { Numero } from '../pecas/Numero'
import { Medida, QuantidadeNaMedida } from '../pecas/Medida'

export function Carrinho() {
  const itens = useLoja((e) => e.carrinho.itens), materiais = useLoja((e) => e.materiais)
  const definir = useLoja((e) => e.definir), trocarItens = useLoja((e) => e.trocarItens), avisar = useLoja((e) => e.avisar)
  const { n, un } = useContador()
  const tirar = (codigo: string | null, texto: string) => {
    const antes = itens
    trocarItens(codigo ? itens.filter((i) => i.codigo !== codigo) : [])
    avisar(texto, { rotulo: 'Desfazer', fazer: () => trocarItens(antes) })
  }
  const linhas = itens.flatMap((i) => { const x = materiais?.find((y) => y.codigo === i.codigo); return x ? [{ ...i, x }] : [] })
  const passou = linhas.some((l) => l.quantidade > maximo(l.x))

  return (
    <Painel titulo="Carrinho"
      extra={n > 0 && <button type="button" className="min-h-11 px-2 text-[15px] font-semibold text-suave underline underline-offset-4" onClick={() => tirar(null, 'Carrinho limpo.')}>Limpar tudo</button>}
      rodape={
        <>
          <p className="mb-3 flex justify-between text-[15px] text-suave">
            <span><strong className="text-tinta"><Numero n={n} /></strong> {n === 1 ? 'material' : 'materiais'}</span>
            <span><strong className="text-tinta"><Numero n={un} /></strong> {un === 1 ? 'unidade' : 'unidades'}</span>
          </p>
          <button type="button" className="btn btn-acao w-full" disabled={!n || passou} onClick={() => trocar('finalizar')}>Finalizar pedido</button>
          <button type="button" className="mt-1 min-h-11 w-full text-[15px] font-semibold" onClick={() => voltar()}>Continuar escolhendo</button>
        </>
      }>
      <ul>
        <AnimatePresence initial={false}>
          {linhas.map(({ x, quantidade, codigo, emCaixa = false }) => (
            <m.li key={codigo} className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0, x: 60 }} transition={{ duration: 0.24, ease: suave }}>
              <div className="flex gap-3.5 border-b border-linha py-3.5">
                <Miniatura m={x} className="h-[96px] w-[77px]" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0"><p className="font-semibold leading-snug">{x.nome}</p><p className="num text-sm text-suave">{[x.marca, codigoDe(x)].filter(Boolean).join(', ')}</p></div>
                    <button type="button" className="btn-icone -mr-2 -mt-2 text-suave" aria-label={`Remover ${x.nome}`} onClick={() => tirar(codigo, `${x.nome} saiu do carrinho.`)}><Trash2 size={19} /></button>
                  </div>
                  <div className="mt-1.5">
                    {quantidade > maximo(x)
                      ? <div className="text-[15px]"><p className="font-medium text-erro">Você pediu {temCaixa(x) ? porExtenso({ quantidade, por: emCaixa ? x.caixa : 0, embalagem: x.embalagem }) : quantidade}. {motivoDoLimite(x)}</p><button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => definir(codigo, maximo(x))}>{maximo(x) ? `Ajustar para ${maximo(x)}` : 'Remover'}</button></div>
                      : <div className="space-y-2"><Medida m={x} emCaixa={emCaixa} mudar={(v) => definir(codigo, quantidade, v)} /><div className="flex flex-wrap items-center gap-x-3"><QuantidadeNaMedida m={x} emCaixa={emCaixa} valor={quantidade} mudar={(q) => definir(codigo, q)} />{emCaixa && <span className="num text-[15px] text-suave">{quantidade.toLocaleString('pt-BR')} unidades</span>}</div></div>}
                  </div>
                </div>
              </div>
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
      {n === 0 && (
        <m.div className="pb-6 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <span className="mx-auto mb-4 mt-10 grid h-24 w-24 place-items-center rounded-full bg-alta text-marca"><ShoppingBasket size={40} strokeWidth={1.5} /></span>
          <p className="font-titulo text-2xl font-bold tracking-tight">Nada por aqui ainda</p>
          <p className="text-suave">Toque no + de um material para começar.</p>
        </m.div>
      )}
    </Painel>
  )
}
