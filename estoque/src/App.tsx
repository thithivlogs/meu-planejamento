import { deOnde } from './lib/regras'
import { ClipboardList, LayoutGrid, Moon, ShoppingBasket, Sun, UserRound, type LucideIcon } from 'lucide-react'
import { AnimatePresence, LazyMotion, MotionConfig, domMax } from 'motion/react'
import * as m from 'motion/react-m'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { SITE } from './config/site'
import { useLoja } from './lib/loja'
import { elastica } from './lib/movimento'
import { ehCamada, ir, trocar, useRota, voltar } from './lib/rota'
import { Aviso } from './pecas/Aviso'
import { useContador, usePulso } from './pecas/BotaoCarrinho'
import { Numero } from './pecas/Numero'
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

const Admin = lazy(() => import('./telas/admin/Admin'))
const NAV: [string, string, LucideIcon][] = [['inicio', 'Catálogo', LayoutGrid], ['carrinho', 'Carrinho', ShoppingBasket], ['pedidos', 'Pedidos', ClipboardList]]

function Contador({ className = '' }: { className?: string }) {
  const { n, un } = useContador(), ref = usePulso(un)
  return <span ref={ref} aria-hidden className={`grid h-[22px] min-w-[22px] place-items-center rounded-full bg-[#f4f7f1] px-1.5 text-[13px] font-bold leading-none text-[#0f3a1b] shadow-md ${className}`} style={{ display: n ? undefined : 'none' }}><Numero n={n} /></span>
}

/** Menu do computador: a marcação escorrega entre as telas. */
function Trilho({ tela }: { tela: string }) {
  const s = useLoja((e) => e.sessao)!, tema = useLoja((e) => e.tema), alternar = useLoja((e) => e.alternarTema), { n } = useContador()
  const linha = 'relative flex min-h-12 w-full items-center gap-3 rounded-2xl px-3.5 text-left font-semibold transition-colors max-xl:justify-center'
  return (
    <aside className="fixed inset-y-3 left-3 z-30 hidden w-[76px] flex-col rounded-[26px] bg-superficie p-3 md:flex xl:w-[232px]" style={{ boxShadow: 'var(--sombra)' }}>
      <button type="button" className="mb-6 min-h-12 px-3 pt-2 text-left font-titulo text-[23px] font-extrabold leading-[.95] tracking-[-.035em] max-xl:px-0 max-xl:text-center max-xl:text-[15px]" onClick={() => ir('inicio')}>{SITE.nome}</button>
      <nav aria-label="Principal" className="grid gap-1">
        {NAV.map(([rota, nome, Icone]) => (
          <button key={rota} type="button" data-alvo-carrinho={rota === 'carrinho' || undefined} aria-label={rota === 'carrinho' ? `Carrinho, ${n} ${n === 1 ? 'material' : 'materiais'}` : nome} aria-current={tela === rota ? 'page' : undefined} className={`${linha} ${tela === rota ? 'text-white' : 'text-suave hover:text-tinta'}`} onClick={() => ir(rota)}>
            {tela === rota && <m.span layoutId="trilho" aria-hidden className="absolute inset-0 bg-verde" style={{ borderRadius: 16 }} transition={elastica} />}
            <Icone size={22} className="relative shrink-0" /><span className="relative max-xl:hidden">{nome}</span>
            {rota === 'carrinho' && <Contador className="relative ml-auto max-xl:!absolute max-xl:right-0.5 max-xl:top-0.5" />}
          </button>
        ))}
      </nav>
      <div className="mt-auto grid gap-1">
        <button type="button" className={`${linha} text-suave hover:text-tinta`} aria-label={tema === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'} onClick={alternar}>{tema === 'dark' ? <Sun size={22} className="shrink-0" /> : <Moon size={22} className="shrink-0" />}<span className="max-xl:hidden">{tema === 'dark' ? 'Tema claro' : 'Tema escuro'}</span></button>
        <button type="button" className={`${linha} bg-alta`} aria-label={`${s.vendedor.nome}, ${s.vendedor.mesa}. Abrir opções`} onClick={() => ir('pessoa')}><UserRound size={22} className="shrink-0" /><span className="min-w-0 py-2 leading-tight max-xl:hidden"><span className="block truncate">{s.vendedor.nome}</span><span className="block text-[13px] font-normal text-suave">{deOnde(s.vendedor)}</span></span></button>
      </div>
    </aside>
  )
}

/** Menu do celular, na altura do polegar. */
function Doca({ tela }: { tela: string }) {
  const { n } = useContador()
  return (
    <nav aria-label="Principal" className="noite fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 grid grid-cols-3 rounded-[24px] border border-white/10 bg-[#101e15] p-1.5 text-white md:hidden" style={{ boxShadow: '0 18px 40px -12px rgb(0 0 0 / .65)' }}>
      {NAV.map(([rota, nome, Icone]) => (
        <button key={rota} type="button" data-alvo-carrinho={rota === 'carrinho' || undefined} aria-label={rota === 'carrinho' ? `Carrinho, ${n} ${n === 1 ? 'material' : 'materiais'}` : nome} aria-current={tela === rota ? 'page' : undefined} className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[13px] font-semibold ${tela === rota ? '' : 'text-[#b4c4b7]'}`} onClick={() => ir(rota)}>
          {tela === rota && <m.span layoutId="doca" aria-hidden className="absolute inset-0 bg-[#1f7a36]" style={{ borderRadius: 18 }} transition={elastica} />}
          <Icone size={22} className="relative" /><span className="relative">{nome}</span>
          {rota === 'carrinho' && <Contador className="!absolute left-[calc(50%+7px)] top-0.5" />}
        </button>
      ))}
    </nav>
  )
}

export function App() {
  const rota = useRota(), sessao = useLoja((e) => e.sessao), materiais = useLoja((e) => e.materiais), carregar = useLoja((e) => e.carregar)
  // com um setor aberto, a área do administrador não existe, nem digitando o endereço
  const rotaAdmin = rota === 'admin' || rota.startsWith('admin-'), admin = rotaAdmin && !sessao
  useEffect(() => { if (rotaAdmin && sessao) trocar('inicio') }, [rotaAdmin, sessao])
  const camada = (admin || !!sessao) && ehCamada(rota)
  // a tela de baixo continua montada enquanto uma camada está aberta
  const paginaAdmin = rota.startsWith('admin-p-') || rota.startsWith('admin-s-') || rota === 'admin-avisos' ? 'admin' : rota === 'admin-equipe' ? 'admin-planilhas' : 'admin-materiais'
  const [base, setBase] = useState(camada ? (admin ? paginaAdmin : 'inicio') : rota)
  const certa = !camada ? rota : admin ? (base.startsWith('admin') ? base : paginaAdmin) : base.startsWith('admin') ? 'inicio' : base
  if (certa !== base) setBase(certa)
  const foco = useRef<HTMLElement | null>(null)

  const token = sessao?.token
  useEffect(() => { if (token) void carregar() }, [carregar, token])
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
  const naTela = rota === 'carrinho' ? 'carrinho' : base === 'finalizar' ? 'carrinho' : base
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Abertura />
        {admin ? <Suspense fallback={<div role="status" aria-label="Carregando" className="min-h-dvh" />}><Admin rota={rota} pagina={base} camada={camada} /></Suspense> : !sessao ? <Entrada /> : (
          <>
            <div id="fundo" inert={camada}>
              {enviado ? <Enviado numero={enviado} /> : (
                <>
                  <Trilho tela={naTela} />
                  <div className="md:pl-[88px] xl:pl-[244px]">{base === 'finalizar' ? <Finalizar /> : base === 'pedidos' ? <Pedidos /> : <Catalogo />}</div>
                  {base !== 'finalizar' && <Doca tela={naTela} />}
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
