import { ArrowLeft, ArrowRight } from 'lucide-react'
import * as m from 'motion/react-m'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, ErroApi } from '../lib/api'
import { useLoja } from '../lib/loja'
import { gravar, ler } from '../lib/memoria'
import { poucoMovimento, tela } from '../lib/movimento'
import { encaixar } from '../lib/regras'
import { ir, trocar, voltar } from '../lib/rota'
import { useContador } from '../pecas/BotaoCarrinho'
import { BotaoProgresso } from '../pecas/BotaoProgresso'
import { Miniatura } from '../pecas/Foto'
import type { Falta } from '../tipos'

const dia = (mais = 0) => { const d = new Date(); d.setDate(d.getDate() + mais); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
const VAZIO = { clienteCodigo: '', clienteNome: '', precisaEm: '', observacao: '' }

export function Finalizar() {
  const sessao = useLoja((e) => e.sessao)!, carrinho = useLoja((e) => e.carrinho), materiais = useLoja((e) => e.materiais)
  const { trocarItens, carregar } = useLoja.getState()
  const { n, un } = useContador()
  const [d, setD] = useState(() => ({ ...VAZIO, ...ler('rascunho', VAZIO) }))
  const [estado, setEstado] = useState<'livre' | 'indo' | 'pronto'>('livre'), trava = useRef(false)
  const [erro, setErro] = useState<{ texto: string; faltas: Falta[] } | null>(null)
  const por = (k: keyof typeof VAZIO, v: string) => { const x = { ...d, [k]: v }; setD(x); gravar('rascunho', x) }

  // deixa a animação do pedido enviado pronta antes de precisar dela
  useEffect(() => { if (!poucoMovimento()) void fetch('./cenas/caixa.mp4').then((r) => r.blob()).catch(() => {}); new Image().src = './cenas/caixa.webp' }, [])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (trava.current || !n) return
    if (d.precisaEm && d.precisaEm < dia()) return setErro({ texto: 'A data em que precisa já passou. Escolha de hoje em diante.', faltas: [] })
    trava.current = true; setEstado('indo'); setErro(null)
    try {
      const limpo = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.trim() || undefined]))
      const p = await api.criarPedido(sessao, { chave: carrinho.chave, itens: carrinho.itens, ...limpo })
      setEstado('pronto')
      await new Promise((r) => setTimeout(r, poucoMovimento() ? 0 : 420))
      trocar(`enviado-${p.numero}`)
      trocarItens([]); gravar('rascunho', VAZIO); void carregar()
    } catch (x) {
      setErro({ texto: x instanceof ErroApi ? x.message : 'O pedido não foi enviado. Confira a internet e toque em enviar de novo. Ele não vai duplicar.', faltas: x instanceof ErroApi ? x.faltas : [] })
      if (x instanceof ErroApi && x.faltas.length) void carregar()
      trava.current = false; setEstado('livre')
    }
  }

  const ajustar = () => {
    trocarItens(carrinho.itens.flatMap((i) => {
      const x = materiais?.find((y) => y.codigo === i.codigo), q = x ? encaixar(x, i.quantidade) : 0
      return q ? [{ ...i, quantidade: q }] : []
    }))
    setErro(null)
  }

  const acabou = (codigo: string) => materiais?.find((x) => x.codigo === codigo)?.situacao === 'acabou'
  // com a quantidade oculta não há número para ajustar sozinho
  const daParaAjustar = erro?.faltas.some((f) => f.disponivel !== undefined || acabou(f.codigo))

  if (!n && estado === 'livre') return (
    <main className="miolo py-20 text-center"><h1 className="text-3xl">O carrinho está vazio</h1><p className="mb-6 mt-2 text-suave">Escolha os materiais e volte aqui para enviar.</p><button type="button" className="btn btn-acao" onClick={() => trocar('inicio')}>Ver catálogo</button></main>
  )

  return (
    <m.main className="miolo !max-w-[1040px] pb-40 pt-3 md:pb-16 md:pt-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={tela}>
      <button type="button" className="btn -ml-2.5 !px-2.5" onClick={() => voltar()}><ArrowLeft size={22} />Voltar</button>
      <h1 className="mb-6 mt-2 text-[38px] font-extrabold md:text-[56px]">Revise e envie</h1>
      <form className="grid items-start gap-8 md:grid-cols-[1fr_400px] md:gap-14" onSubmit={enviar} noValidate>
        <div className="space-y-6">
          <fieldset>
            <legend className="mb-3 font-titulo text-xl font-bold tracking-tight">Para qual cliente? <span className="text-base font-normal text-suave tracking-normal font-sans">Opcional</span></legend>
            <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
              <div><label className="rotulo" htmlFor="cc">Código</label><input id="cc" className="campo num" inputMode="numeric" maxLength={20} value={d.clienteCodigo} onChange={(e) => por('clienteCodigo', e.target.value)} /></div>
              <div><label className="rotulo" htmlFor="cn">Nome do PDV</label><input id="cn" className="campo" maxLength={80} autoComplete="off" value={d.clienteNome} onChange={(e) => por('clienteNome', e.target.value)} /></div>
            </div>
          </fieldset>
          <div>
            <label className="rotulo" htmlFor="data">Precisa até quando?</label>
            <div className="flex flex-wrap gap-2">
              {([['Hoje', dia()], ['Amanhã', dia(1)]] as const).map(([t, v]) => <button key={t} type="button" className="chip !min-h-12" aria-pressed={d.precisaEm === v} onClick={() => por('precisaEm', d.precisaEm === v ? '' : v)}>{t}</button>)}
              <input id="data" type="date" className="campo num !w-auto min-w-40 flex-1" min={dia()} value={d.precisaEm} onChange={(e) => por('precisaEm', e.target.value)} />
            </div>
          </div>
          <div><label className="rotulo" htmlFor="obs">Observação</label><textarea id="obs" className="campo" rows={3} maxLength={400} placeholder="Ex.: preciso para montar ponto extra" value={d.observacao} onChange={(e) => por('observacao', e.target.value)} /></div>
        </div>
        <section aria-label="Itens do pedido" className="rounded-[24px] bg-superficie p-4 md:p-6" style={{ boxShadow: 'var(--sombra)' }}>
          <div className="mb-1 flex items-center justify-between"><h2 className="text-xl">Seu pedido</h2><button type="button" className="min-h-11 px-1 text-[15px] font-semibold text-marca underline underline-offset-4" onClick={() => ir('carrinho')}>Editar</button></div>
          <ul>
            {carrinho.itens.map((i) => { const x = materiais?.find((y) => y.codigo === i.codigo); return x && (
              <li key={i.codigo} className="flex items-center gap-3 border-b border-linha py-2.5"><Miniatura m={x} className="h-[60px] w-12" /><div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{x.nome}</p><p className="text-sm text-suave">{x.marca}</p></div><strong className="num text-lg">{i.quantidade}</strong></li>
            ) })}
          </ul>
          <p className="num flex justify-between pt-3 text-[15px] text-suave"><span>{n} {n === 1 ? 'material' : 'materiais'}</span><span>{un} {un === 1 ? 'unidade' : 'unidades'}</span></p>
          <div role="alert">
            {erro && <div className="mt-4 rounded-xl bg-erro-fundo p-3.5 text-[15px] text-tinta">
              <p className="font-semibold text-erro">{erro.texto}</p>
              {erro.faltas.map((f) => <p key={f.codigo} className="mt-1">{f.disponivel ? `${f.nome}: agora só há ${f.disponivel}.` : f.disponivel === 0 || acabou(f.codigo) ? `${f.nome}: acabou.` : `${f.nome}: não temos essa quantidade. Diminua ou fale com o Trade.`}</p>)}
              {daParaAjustar && <button type="button" className="mt-1 min-h-11 font-bold underline underline-offset-4" onClick={ajustar}>Ajustar meu pedido ao saldo</button>}
            </div>}
          </div>
          <div className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:border-t max-md:border-linha max-md:bg-superficie max-md:px-4 max-md:pb-[max(14px,env(safe-area-inset-bottom))] max-md:pt-3 md:mt-4">
            <BotaoProgresso estado={estado} indo="Enviando pedido" pronto="Pronto" className="w-full !min-h-14 text-[17px]">Enviar pedido<ArrowRight size={20} /></BotaoProgresso>
          </div>
        </section>
      </form>
    </m.main>
  )
}
