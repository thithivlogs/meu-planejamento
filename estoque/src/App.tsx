import { ClipboardList, LayoutGrid, Moon, Sun, UserRound } from 'lucide-react'
import { AnimatePresence, LazyMotion, MotionConfig, domMax } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { SITE } from './config/site'
import { useLoja } from './lib/loja'
import { ehCamada, ir, trocar, useRota, voltar } from './lib/rota'
import { Aviso } from './pecas/Aviso'
import { BotaoCarrinho } from './pecas/BotaoCarrinho'
import { Abertura } from './telas/Abertura'
import { Carrinho } from './telas/Carrinho'
import { Catalogo } from './telas/Catalogo'
import { Detalhe } from './telas/Detalhe'
import { Entrada } from './telas/Entrada'
import { Enviado } from './telas/Enviado'
import { Filtros } from './telas/Filtros'
import { Finalizar } from './telas/Finalizar'
import { Pedidos } from './telas/Pedidos'
import { Pessoa } from './telas/Pessoa'

function Topo({ folga }: { folga: boolean }) {
  const s = useLoja((e) => e.sessao)!, tema = useLoja((e) => e.tema), alternar = useLoja((e) => e.alternarTema)
  return (
    <header className="na-faixa bg-faixa text-white">
      <div className={`miolo flex items-center gap-1 pt-[max(8px,env(safe-area-inset-top))] md:pt-4 ${folga ? 'pb-1 md:pb-4' : ''}`}>
        <button type="button" className="mr-auto min-h-11 text-left text-lg font-bold tracking-tight [font-stretch:122%] md:text-xl" onClick={() => ir('inicio')}>{SITE.nome}</button>
        <button type="button" className="btn !px-3 hover:bg-white/10 max-md:!hidden" onClick={() => ir('pedidos')}><ClipboardList size={20} />Meus pedidos</button>
        <button type="button" className="btn !px-3 text-[15px] hover:bg-white/10 max-md:!min-h-11" onClick={() => ir('pessoa')} aria-label={`${s.vendedor.nome}, ${s.vendedor.mesa}. Abrir opções`}><UserRound size={20} />{s.vendedor.mesa}</button>
        <button type="button" className="btn-icone" aria-label={tema === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'} onClick={alternar}>{tema === 'dark' ? <Sun size={21} /> : <Moon size={21} />}</button>
        <BotaoCarrinho texto className="ml-2 border border-white/35 hover:bg-white/10 max-md:!hidden" />
      </div>
    </header>
  )
}

function Barra({ tela }: { tela: string }) {
  const aba = (rota: string, nome: string, Icone: typeof LayoutGrid) => (
    <button type="button" aria-current={tela === rota ? 'page' : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[13px] ${tela === rota ? 'font-bold text-marca' : 'text-suave'}`} onClick={() => ir(rota)}><Icone size={22} />{nome}</button>
  )
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-linha bg-superficie px-2 pb-[env(safe-area-inset-bottom)] md:hidden">
      {aba('inicio', 'Catálogo', LayoutGrid)}
      <div className="relative flex min-h-14 flex-col items-center justify-end pb-1 text-[13px] text-suave">
        <BotaoCarrinho className="!-mt-5 !h-[52px] !w-[52px] !rounded-2xl bg-[#205527] text-white [&]:hover:bg-[#205527]" /><span aria-hidden>Carrinho</span>
      </div>
      {aba('pedidos', 'Pedidos', ClipboardList)}
    </nav>
  )
}

export function App() {
  const rota = useRota(), sessao = useLoja((e) => e.sessao), materiais = useLoja((e) => e.materiais), carregar = useLoja((e) => e.carregar)
  const camada = !!sessao && ehCamada(rota)
  // a tela de baixo continua montada enquanto uma camada está aberta
  const [base, setBase] = useState(camada ? 'inicio' : rota)
  if (!camada && base !== rota) setBase(rota)
  const foco = useRef<HTMLElement | null>(null)

  useEffect(() => { void carregar() }, [carregar])
  useEffect(() => { if (base !== 'inicio') scrollTo(0, 0) }, [base])
  // guarda o último foco do fundo, porque ele se perde assim que o fundo fica inerte
  useEffect(() => {
    const f = (e: FocusEvent) => { const t = e.target as HTMLElement; if (t.closest('#fundo')) foco.current = t }
    addEventListener('focusin', f)
    return () => removeEventListener('focusin', f)
  }, [])
  useEffect(() => {
    if (!camada) return
    // trava a rolagem sem deixar a página pular quando a barra some
    const raiz = document.documentElement.style
    raiz.paddingRight = `${innerWidth - document.documentElement.clientWidth}px`
    raiz.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') voltar() }
    addEventListener('keydown', esc)
    return () => { raiz.overflow = raiz.paddingRight = ''; removeEventListener('keydown', esc); requestAnimationFrame(() => foco.current?.isConnected && foco.current.focus({ preventScroll: true })) }
  }, [camada])

  const material = rota.startsWith('m-') ? materiais?.find((x) => x.codigo === rota.slice(2)) : undefined
  useEffect(() => { if (rota.startsWith('m-') && materiais && !material) trocar('inicio') }, [rota, materiais, material])

  const enviado = base.startsWith('enviado-') ? base.slice(8) : ''
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Abertura />
        {!sessao ? <Entrada /> : (
          <>
            <div id="fundo" inert={camada}>
              {enviado ? <Enviado numero={enviado} /> : (
                <>
                  <Topo folga={base !== 'inicio'} />
                  {base === 'finalizar' ? <Finalizar /> : base === 'pedidos' ? <Pedidos /> : <Catalogo />}
                  {base !== 'finalizar' && <Barra tela={base} />}
                </>
              )}
            </div>
            <AnimatePresence>
              {material && <Detalhe key={material.codigo} x={material} />}
              {rota === 'carrinho' && <Carrinho key="carrinho" />}
              {rota === 'filtros' && <Filtros key="filtros" />}
              {rota === 'pessoa' && <Pessoa key="pessoa" />}
            </AnimatePresence>
          </>
        )}
        <Aviso />
      </MotionConfig>
    </LazyMotion>
  )
}
