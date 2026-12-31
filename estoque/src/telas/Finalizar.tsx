import { ArrowLeft, ArrowRight, Ban, History } from 'lucide-react'
import * as m from 'motion/react-m'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, ErroApi } from '../lib/api'
import { useLoja } from '../lib/loja'
import { gravar, ler } from '../lib/memoria'
import { poucoMovimento, tela } from '../lib/movimento'
import { chaveCodigo, chaveMaterial, deCaixaEmCaixa, encaixar, porExtenso, temCaixa } from '../lib/regras'
import { ir, trocar, voltar } from '../lib/rota'
import { useContador } from '../pecas/BotaoCarrinho'
import { BotaoProgresso } from '../pecas/BotaoProgresso'
import { Miniatura } from '../pecas/Foto'
import type { Falta } from '../tipos'
import { Pdv, quando, type Achado } from './Pdv'

const dia = (mais = 0) => { const d = new Date(); d.setDate(d.getDate() + mais); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
const VAZIO = { pdvCodigo: '', pdvFantasia: '', precisaEm: '', observacao: '' }

export function Finalizar() {
  const sessao = useLoja((e) => e.sessao)!, carrinho = useLoja((e) => e.carrinho), materiais = useLoja((e) => e.materiais)
  const { trocarItens, carregar } = useLoja.getState()
  const { n, un } = useContador()
  const [d, setD] = useState(() => ({ ...VAZIO, ...ler('rascunho2', VAZIO) }))
  const [estado, setEstado] = useState<'livre' | 'indo' | 'pronto'>('livre'), trava = useRef(false), aviso = useRef<HTMLDivElement>(null)
  const [erro, setErro] = useState<{ texto: string; faltas: Falta[]; campo?: boolean } | null>(null)
  const por = (muda: Partial<typeof VAZIO>) => setD((v) => { const x = { ...v, ...muda }; gravar('rascunho2', x); return x })
  const [achado, setAchado] = useState<Achado | null>(null)
  const jaTem = (codigo: string, nome: string, marca: string) => (achado?.chave === chaveCodigo(d.pdvCodigo) ? achado.recebidos.find((r) => (r.codigo ? r.codigo === codigo : chaveMaterial(r.material) === chaveMaterial(nome, marca))) : undefined)
  // o canal do PDV pode não aceitar o material, ou aceitar só até uma quantidade
  const regra = (codigo: string) => (achado?.chave === chaveCodigo(d.pdvCodigo) ? achado.regras?.[codigo] : undefined)
  const fora = carrinho.itens.filter((i) => { const r = regra(i.codigo); return r !== undefined && i.quantidade > r })
  const repetidos = carrinho.itens.filter((i) => { const x = materiais?.find((y) => y.codigo === i.codigo); return x && jaTem(x.codigo, x.nome, x.marca) }).length

  // deixa a animação do pedido enviado pronta antes de precisar dela
  useEffect(() => { if (!poucoMovimento()) void fetch('./cenas/caixa.mp4').then((r) => r.blob()).catch(() => {}); new Image().src = './cenas/caixa.webp' }, [])

  // no celular o botão fica preso embaixo e o aviso pode estar fora da tela
  useEffect(() => { if (erro && !erro.campo) aviso.current?.scrollIntoView({ block: 'center', behavior: poucoMovimento() ? 'auto' : 'smooth' }) }, [erro])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (trava.current || !n) return
    const falta = !d.pdvCodigo.trim() ? ['cc', 'Informe o código do PDV.'] : !d.pdvFantasia.trim() ? ['cn', 'Informe o nome fantasia do PDV.'] : null
    if (falta) { document.getElementById(falta[0])?.focus(); return setErro({ texto: falta[1], faltas: [], campo: true }) }
    if (d.precisaEm && d.precisaEm < dia()) return setErro({ texto: 'A data em que precisa já passou. Escolha de hoje em diante.', faltas: [] })
    if (fora.length) return setErro({ texto: 'Ajuste os materiais que não vão para esse canal.', faltas: [] })
    trava.current = true; setEstado('indo'); setErro(null)
    try {
      const limpo = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.trim() || undefined]))
      const p = await api.criarPedido(sessao, { chave: carrinho.chave, itens: carrinho.itens.map((i) => { const x = materiais?.find((y) => y.codigo === i.codigo); return x && temCaixa(x) ? { ...i, por: x.caixa } : { codigo: i.codigo, quantidade: i.quantidade } }), ...limpo, pdvCodigo: d.pdvCodigo.trim() })
      setEstado('pronto')
      await new Promise((r) => setTimeout(r, poucoMovimento() ? 0 : 420))
      trocar(`enviado-${p.numero}`)
      trocarItens([]); gravar('rascunho2', VAZIO); void carregar()
    } catch (x) {
      setErro({ texto: x instanceof ErroApi ? useLoja.getState().tratar(x) : 'O pedido não foi enviado. Confira a internet e toque em enviar de novo. Ele não vai duplicar.', faltas: x instanceof ErroApi ? x.faltas : [] })
      if (x instanceof ErroApi && !x.sessao) void carregar()
      trava.current = false; setEstado('livre')
    }
  }

  const ajustar = () => {
    trocarItens(carrinho.itens.flatMap((i) => {
      const x = materiais?.find((y) => y.codigo === i.codigo), q = x ? encaixar(deCaixaEmCaixa(x, i.emCaixa), i.quantidade) || encaixar(x, i.quantidade) : 0
      return q ? [{ ...i, quantidade: q, emCaixa: !!i.emCaixa && !!x?.caixa && q % x.caixa === 0 }] : []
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
          <Pdv codigo={d.pdvCodigo} fantasia={d.pdvFantasia} mudar={por} achou={setAchado} />
          <div>
            <label className="rotulo" htmlFor="data">Precisa até quando?</label>
            <div className="flex flex-wrap gap-2">
              {([['Hoje', dia()], ['Amanhã', dia(1)]] as const).map(([t, v]) => <button key={t} type="button" className="chip !min-h-12" aria-pressed={d.precisaEm === v} onClick={() => por({ precisaEm: d.precisaEm === v ? '' : v })}>{t}</button>)}
              <input id="data" type="date" className="campo num !w-auto min-w-40 flex-1" min={dia()} value={d.precisaEm} onChange={(e) => por({ precisaEm: e.target.value })} />
            </div>
          </div>
          <div><label className="rotulo" htmlFor="obs">Observação</label><textarea id="obs" className="campo" rows={3} maxLength={400} placeholder="Ex.: preciso para montar ponto extra" value={d.observacao} onChange={(e) => por({ observacao: e.target.value })} /></div>
        </div>
        <section aria-label="Itens do pedido" className="rounded-[24px] bg-superficie p-4 md:p-6" style={{ boxShadow: 'var(--sombra)' }}>
          <div className="mb-1 flex items-center justify-between"><h2 className="text-xl">Seu pedido</h2><button type="button" className="min-h-11 px-1 text-[15px] font-semibold text-marca underline underline-offset-4" onClick={() => ir('carrinho')}>Editar</button></div>
          <ul>
            {carrinho.itens.map((i) => { const x = materiais?.find((y) => y.codigo === i.codigo); return x && (
              <li key={i.codigo} className="flex items-center gap-3 border-b border-linha py-2.5"><Miniatura m={x} className="h-[60px] w-12" /><div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{x.nome}</p><p className="text-sm text-suave">{x.marca}</p>{fora.includes(i) && <p className="mt-0.5 flex items-start gap-1.5 text-sm font-semibold text-erro"><Ban aria-hidden size={16} className="mt-0.5 shrink-0" />{regra(i.codigo) ? `Para esse canal, vão até ${regra(i.codigo)}` : 'Não vai para esse canal'}</p>}{jaTem(x.codigo, x.nome, x.marca) && <p className="mt-0.5 flex items-start gap-1.5 text-sm font-semibold"><History aria-hidden size={16} className="mt-0.5 shrink-0" />Já recebeu: {quando(jaTem(x.codigo, x.nome, x.marca)!)}</p>}</div><strong className="num max-w-[42%] text-right leading-snug">{porExtenso({ quantidade: i.quantidade, medida: x.medida, por: i.emCaixa ? x.caixa : 0, embalagem: x.embalagem })}</strong></li>
            ) })}
          </ul>
          <p className="num flex justify-between pt-3 text-[15px] text-suave"><span>{n} {n === 1 ? 'material' : 'materiais'}</span><span>{un} {un === 1 ? 'unidade' : 'unidades'}</span></p>
          {repetidos > 0 && <p role="status" className="mt-3 rounded-xl bg-[#ffd27a] p-3.5 text-[15px] font-medium text-[#2e1f00]">{repetidos === 1 ? 'Um material deste pedido já foi' : `${repetidos} materiais deste pedido já foram`} para esse PDV. Se for para repor mesmo, conte o motivo na observação.</p>}
          {fora.length > 0 && <div className="mt-3 rounded-xl bg-erro-fundo p-3.5 text-[15px]"><p>O canal {achado?.cliente?.canal} não aceita {fora.length === 1 ? 'um material' : `${fora.length} materiais`} nessa quantidade.</p><button type="button" className="mt-1 min-h-11 font-bold underline underline-offset-4" onClick={() => { setErro(null); trocarItens(carrinho.itens.flatMap((i) => { const x = materiais?.find((y) => y.codigo === i.codigo), q = fora.includes(i) && x ? Math.floor(regra(i.codigo)! / x.multiplo) * x.multiplo : i.quantidade; return q ? [{ ...i, quantidade: q, emCaixa: !!i.emCaixa && !!x?.caixa && q % x.caixa === 0 }] : [] })) }}>Ajustar meu pedido</button></div>}
          <div role="alert" ref={aviso}>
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
