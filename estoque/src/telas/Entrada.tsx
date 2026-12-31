import { ArrowLeft, ArrowRight } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useState, type FormEvent } from 'react'
import { SITE } from '../config/site'
import { CODIGO_DEMO, NOME_DEMO } from '../dados/exemplo'
import { api, NA_DEMO, recado } from '../lib/api'
import { useLoja } from '../lib/loja'
import { gravar, ler } from '../lib/memoria'
import { tela } from '../lib/movimento'
import { ir, trocar } from '../lib/rota'
import { Abas } from '../pecas/Abas'
import { BotaoProgresso } from '../pecas/BotaoProgresso'
import { Linhas } from '../pecas/Linhas'

const CAMPO = 'campo num !min-h-14 !border-[#4d6655] !bg-[#07100a] !text-lg font-semibold uppercase !text-white'

export function Entrada() {
  const entrar = useLoja((e) => e.entrar)
  const [porNome, setPorNome] = useState(() => ler('porNome', false)), [setor, setSetor] = useState(() => ler('setor', '')), [nome, setNome] = useState(() => ler('nome', '')), [pin, setPin] = useState('')
  const [pedePin, setPedePin] = useState(false)
  const [erro, setErro] = useState(''), [indo, setIndo] = useState(false)

  async function conferir(e: FormEvent) {
    e.preventDefault()
    if (indo) return
    setErro(''); setIndo(true)
    try {
      const r = await (porNome ? api.entrarPorNome(nome, pedePin ? pin : undefined) : api.entrar(setor, pedePin ? pin : undefined))
      gravar('porNome', porNome); if (porNome) gravar('nome', nome.trim()); else gravar('setor', setor.trim())
      if ('precisaPin' in r) setPedePin(true)
      else { trocar('inicio'); entrar(r); useLoja.getState().avisar(`Oi, ${r.vendedor.nome.split(' ')[0]}! ${r.vendedor.setor ? `Você entrou no setor ${r.vendedor.setor}.` : 'Pode montar seu pedido.'}`) }
    } catch (x) { setErro(recado(x)) }
    setIndo(false)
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
          <m.form key={pedePin ? 'pin' : 'setor'} className="space-y-5" onSubmit={conferir} noValidate initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20, transition: { duration: 0.14 } }} transition={tela}>
            {pedePin && <button type="button" className="btn -ml-2.5 !mb-0 !px-2.5 text-[15px] text-[#a6b8a9]" onClick={() => { setPedePin(false); setPin(''); setErro('') }}><ArrowLeft size={20} />{porNome ? 'Trocar o nome' : 'Trocar o setor'}</button>}
            <h2 className="text-[30px] md:text-[34px]">{pedePin ? 'Agora, o seu PIN' : porNome ? 'Entre com o seu nome' : 'Entre com o código do seu setor'}</h2>
            {!pedePin && <Abas rotulo="Entrar com" opcoes={[['setor', 'Setor'], ['nome', 'Nome']]} valor={porNome ? 'nome' : 'setor'} mudar={(v) => { setPorNome(v === 'nome'); setErro('') }} className="w-fit rounded-full bg-[#1a2b1f] p-1 [&_button]:!text-white" />}
            <div>
              <label className="rotulo" htmlFor="codigo">{pedePin ? porNome ? `PIN de ${nome}` : `PIN do setor ${setor}` : porNome ? 'Nome e sobrenome' : 'Código do setor'}</label>
              {pedePin ? <input id="codigo" type="password" inputMode="numeric" autoFocus className={CAMPO} autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value)} aria-describedby="erro" />
                : porNome ? <input id="codigo" className={CAMPO.replace(' uppercase', '')} autoComplete="name" autoCapitalize="words" maxLength={80} spellCheck={false} value={nome} onChange={(e) => setNome(e.target.value)} aria-describedby="dica erro" />
                  : <input id="codigo" inputMode="numeric" className={CAMPO} autoComplete="off" maxLength={30} spellCheck={false} value={setor} onChange={(e) => setSetor(e.target.value)} aria-describedby="dica erro" />}
              {!pedePin && <p id="dica" className="mt-2 text-[15px] text-[#a6b8a9]">{NA_DEMO ? <>Demonstração com dados fictícios. Use <strong className="text-white">{porNome ? NOME_DEMO : CODIGO_DEMO}</strong>.</> : porNome ? 'Para supervisão, gestão e Trade. O pedido sai no seu nome.' : 'Fica lembrado neste aparelho.'}</p>}
            </div>
            <p id="erro" role="alert" className="text-[15px] font-medium text-[#ff9c90] empty:hidden">{erro}</p>
            <BotaoProgresso estado={indo ? 'indo' : 'livre'} indo="Conferindo" pronto="Certo" className="w-full !min-h-14 text-[17px] [--acao:#f4f7f1] [--acao-forte:#ffffff] [--sobre-acao:#0f3a1b]">Entrar<ArrowRight size={20} /></BotaoProgresso>
            {!pedePin && <button type="button" className="link !text-[#a6b8a9]" onClick={() => ir('admin')}>Entrar como administrador</button>}
          </m.form>
        </AnimatePresence>
      </div>
    </main>
  )
}
