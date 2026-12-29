import { ArrowLeft, ArrowRight, LoaderCircle } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useState, type FormEvent } from 'react'
import { SITE } from '../config/site'
import { CODIGO_DEMO } from '../dados/exemplo'
import { api } from '../lib/api'
import { useLoja } from '../lib/loja'
import { gravar, ler } from '../lib/memoria'
import { tela } from '../lib/movimento'
import { ir, trocar } from '../lib/rota'
import { Abas } from '../pecas/Abas'
import { BotaoProgresso } from '../pecas/BotaoProgresso'
import { Linhas } from '../pecas/Linhas'
import type { Vendedor } from '../tipos'

export function Entrada() {
  const entrar = useLoja((e) => e.entrar)
  const [codigo, setCodigo] = useState(() => ler('codigo', ''))
  const [equipe, setEquipe] = useState<Vendedor[] | null>(null)
  const [mesa, setMesa] = useState('')
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState('')
  const mesas = [...new Set(equipe?.map((v) => v.mesa))]

  async function conferir(e: FormEvent) {
    e.preventDefault()
    if (indo) return
    setErro(''); setIndo('codigo')
    try { const l = await api.equipe(codigo); setEquipe(l); setMesa(l[0]?.mesa ?? ''); gravar('codigo', codigo) } catch (x) { setErro((x as Error).message) }
    setIndo('')
  }
  async function escolher(id: string) {
    if (indo) return
    setErro(''); setIndo(id)
    try { const s = await api.entrar(codigo, id); trocar('inicio'); entrar(s) } catch (x) { setErro((x as Error).message); setIndo('') }
  }

  return (
    <main className="noite relative min-h-dvh overflow-hidden bg-[#050b07] text-[#f2f6ef] md:grid md:w-full md:grid-rows-[1fr_auto]">
      <m.picture className="absolute inset-x-0 top-0 block h-[51dvh] md:inset-0 md:h-full" initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 1.4, ease: [0.2, 0.7, 0.2, 1] }}>
        <source media="(min-width: 768px)" srcSet="./cenas/larga.webp" /><img src="./cenas/alta.webp" alt="" className="h-full w-full object-cover object-[50%_85%] md:object-[80%_50%]" fetchPriority="high" />
      </m.picture>
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(5_11_7/.6),transparent_20%,transparent_40%,#050b07_51%)] md:bg-[linear-gradient(to_right,rgb(5_11_7/.55),transparent_60%)]" />
      <div className="relative flex h-[40dvh] flex-col px-6 pt-6 md:h-auto md:p-14 md:pb-6">
        <h1 className="text-[40px] font-extrabold md:text-[88px]"><Linhas atraso={0.15}>{matchMedia('(min-width: 768px)').matches ? SITE.nome.split(' ') : [SITE.nome]}</Linhas></h1>
      </div>
      <div className="relative m-3 flex flex-col justify-center rounded-[28px] bg-[#0e1a12] p-6 md:mx-14 md:mb-14 md:mt-0 md:min-h-[430px] md:w-[480px] md:p-9" style={{ boxShadow: 'var(--sombra-alta)' }} data-escuro>
        <AnimatePresence mode="wait" initial={false}>
          {!equipe ? (
            <m.form key="codigo" className="space-y-5" onSubmit={conferir} noValidate initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20, transition: { duration: 0.14 } }} transition={tela}>
              <h2 className="text-[30px] md:text-[34px]">Entre com o código da equipe</h2>
              <div>
                <label className="rotulo" htmlFor="codigo">Código de acesso</label>
                <input id="codigo" className="campo num !min-h-14 !border-[#4d6655] !bg-[#07100a] !text-lg font-semibold uppercase !text-white" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={codigo} onChange={(e) => setCodigo(e.target.value)} aria-describedby="dica erro" />
                <p id="dica" className="mt-2 text-[15px] text-[#a6b8a9]">Demonstração com dados fictícios. Use <strong className="text-white">{CODIGO_DEMO}</strong>.</p>
              </div>
              <p id="erro" role="alert" className="text-[15px] font-medium text-[#ff9c90] empty:hidden">{erro}</p>
              <BotaoProgresso estado={indo ? 'indo' : 'livre'} indo="Conferindo" pronto="Certo" className="w-full !min-h-14 text-[17px] [--acao:#f4f7f1] [--sobre-acao:#0f3a1b]">Continuar<ArrowRight size={20} /></BotaoProgresso>
              <button type="button" className="link !text-[#a6b8a9]" onClick={() => ir('admin')}>Entrar como administrador</button>
            </m.form>
          ) : (
            <m.div key="nome" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={tela}>
              <button type="button" className="btn -ml-2.5 mb-1 !px-2.5 text-[15px] text-[#a6b8a9]" onClick={() => { setEquipe(null); setErro('') }}><ArrowLeft size={20} />Código</button>
              <h2 className="text-[30px] md:text-[34px]">Quem está pedindo?</h2>
              <Abas rotulo="Mesa" opcoes={mesas.map((x) => [x, x])} valor={mesa} mudar={setMesa} className="-mx-1.5 mb-4 mt-5 rounded-full bg-[#07100a] p-1.5 [--suave:#a6b8a9] [--tinta:#fff] [--verde:#1f7a36]" />
              <ul key={mesa} className="grid min-h-[300px] md:min-h-0 content-start gap-1.5">
                {equipe.filter((v) => v.mesa === mesa).map((v, i) => (
                  <m.li key={v.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...tela, delay: i * 0.03 }}>
                    <button type="button" className="group flex min-h-12 w-full items-center justify-between rounded-2xl bg-[#16261b] px-4 text-left font-semibold transition-colors hover:bg-[#1f7a36]" onClick={() => escolher(v.id)}>{v.nome}{indo === v.id ? <LoaderCircle size={18} className="animate-spin" /> : <ArrowRight size={18} className="opacity-50 transition-transform group-hover:translate-x-1 group-hover:opacity-100" />}</button>
                  </m.li>
                ))}
              </ul>
              <p role="alert" className="mt-3 text-[15px] font-medium text-[#ff9c90] empty:hidden">{erro}</p>
              <p className="mt-4 text-[15px] text-[#a6b8a9]">Fica lembrado neste aparelho. Dá para trocar depois.</p>
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}
