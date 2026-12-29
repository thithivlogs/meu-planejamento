import { ArrowRight, LoaderCircle } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useState, type FormEvent } from 'react'
import { SITE } from '../config/site'
import { CODIGO_DEMO } from '../dados/exemplo'
import { api } from '../lib/api'
import { useLoja } from '../lib/loja'
import { gravar, ler } from '../lib/memoria'
import { tela } from '../lib/movimento'
import { foto } from '../pecas/Foto'
import type { Vendedor } from '../tipos'

export function Entrada() {
  const entrar = useLoja((e) => e.entrar)
  const [codigo, setCodigo] = useState(() => ler('codigo', ''))
  const [equipe, setEquipe] = useState<Vendedor[] | null>(null)
  const [mesa, setMesa] = useState('')
  const [quem, setQuem] = useState('')
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState(false)
  const mesas = [...new Set(equipe?.map((v) => v.mesa))]

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (indo) return
    setErro('')
    if (equipe && !quem) return setErro(mesa ? 'Escolha seu nome na lista.' : 'Escolha sua mesa.')
    setIndo(true)
    try {
      if (!equipe) { setEquipe(await api.equipe(codigo)); gravar('codigo', codigo) }
      else entrar(await api.entrar(codigo, quem))
    } catch (x) { setErro((x as Error).message) }
    setIndo(false)
  }

  return (
    <main className="na-faixa grid min-h-dvh bg-faixa text-white md:grid-cols-[1.15fr_1fr]">
      <div className="relative flex min-h-[38dvh] flex-col justify-between overflow-hidden px-6 pt-8 md:p-12">
        <h1 className="relative z-10 max-w-[9ch] text-[44px] md:text-[76px]">{SITE.nome}</h1>
        <div aria-hidden className="absolute -right-20 top-14 w-[82%] max-w-[380px] md:-right-10 md:top-auto md:-bottom-24 md:w-[96%] md:max-w-[860px]">
          <m.img src={foto('OB-6002', 1200)} alt="" width={1200} height={1200} className="w-full" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...tela, duration: 0.45 }} />
        </div>
      </div>
      <div className="z-10 flex flex-col rounded-t-3xl bg-fundo px-6 py-8 text-tinta md:justify-center md:rounded-none md:px-14">
        <form className="mx-auto w-full max-w-md space-y-5" onSubmit={enviar} noValidate>
          <h2 className="text-[28px]">{equipe ? 'Quem está pedindo?' : 'Entre com o código da equipe'}</h2>
          {!equipe && (
            <div>
              <label className="rotulo" htmlFor="codigo">Código de acesso</label>
              <input id="codigo" className="campo num font-semibold uppercase" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={codigo} onChange={(e) => setCodigo(e.target.value)} aria-describedby="dica erro" />
              <p id="dica" className="mt-2 text-[15px] text-suave">Demonstração com dados fictícios. Use <strong className="text-tinta">{CODIGO_DEMO}</strong>.</p>
            </div>
          )}
          <AnimatePresence initial={false}>
            {equipe && (
              <m.div className="space-y-5" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={tela}>
                <fieldset>
                  <legend className="rotulo">Sua mesa</legend>
                  <div className="flex flex-wrap gap-2">
                    {mesas.map((x) => <button key={x} type="button" className="chip" aria-pressed={mesa === x} onClick={() => { setMesa(x); setQuem('') }}>{x}</button>)}
                  </div>
                </fieldset>
                <div>
                  <label className="rotulo" htmlFor="nome">Seu nome</label>
                  <select id="nome" className="campo" disabled={!mesa} value={quem} onChange={(e) => setQuem(e.target.value)} aria-describedby="erro">
                    <option value="">{mesa ? 'Escolha na lista' : 'Escolha a mesa primeiro'}</option>
                    {equipe.filter((v) => v.mesa === mesa).map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
                  </select>
                </div>
              </m.div>
            )}
          </AnimatePresence>
          <p id="erro" role="alert" className="text-[15px] font-medium text-erro empty:hidden">{erro}</p>
          <button className="btn btn-acao w-full" aria-busy={indo}>
            {equipe ? 'Ver catálogo' : 'Continuar'}
            {indo ? <LoaderCircle size={20} className="animate-spin" /> : <ArrowRight size={20} />}
          </button>
          <p className="text-[15px] text-suave">Fica lembrado neste aparelho. Dá para trocar de pessoa depois.</p>
        </form>
      </div>
    </main>
  )
}
