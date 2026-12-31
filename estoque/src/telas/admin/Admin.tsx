import { ArrowLeft, ArrowRight, LogOut, TriangleAlert } from 'lucide-react'
import * as m from 'motion/react-m'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { api, NA_DEMO, recado } from '../../lib/api'
import { buscarFotos } from '../../lib/fotos'
import { useLoja } from '../../lib/loja'
import { tela } from '../../lib/movimento'
import { ir, trocar } from '../../lib/rota'
import { Abas } from '../../pecas/Abas'
import { BotaoProgresso } from '../../pecas/BotaoProgresso'
import type { Base, Ficha, PedidoAdmin, Saida } from '../../tipos'
import { Materiais } from './Materiais'
import { Pdvs } from './Pdvs'
import { SITE } from '../../config/site'
import { Pedidos } from './Pedidos'
import { Planilhas } from './Planilhas'

const PAGINAS: [string, string][] = [['admin', 'Pedidos'], ['admin-materiais', 'Materiais'], ['admin-pdvs', 'PDVs'], ['admin-planilhas', 'Planilhas']]

export default function Admin(p: { rota: string; pagina: string; camada: boolean }) {
  const token = useLoja((e) => e.admin)
  return token ? <Dentro key={token} {...p} token={token} /> : <Porta />
}

function Porta() {
  const [senha, setSenha] = useState(''), [erro, setErro] = useState(''), [indo, setIndo] = useState(false)
  async function entrar(e: FormEvent) {
    e.preventDefault()
    if (indo) return
    setErro(''); setIndo(true)
    try { useLoja.getState().entrarAdmin((await api.entrarAdmin(senha)).token) } catch (x) { setErro(recado(x)); setIndo(false) }
  }
  return (
    <main className="noite grid min-h-dvh place-items-center bg-[#050b07] p-3 text-[#f2f6ef]">
      <m.form className="w-full max-w-[460px] space-y-5 rounded-[28px] bg-[#0e1a12] p-6 md:p-9" style={{ boxShadow: 'var(--sombra-alta)' }} onSubmit={entrar} noValidate initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={tela}>
        <button type="button" className="btn -ml-2.5 !px-2.5 text-[#a6b8a9]" onClick={() => trocar('inicio')}><ArrowLeft size={20} />Voltar</button>
        <h1 className="!mt-1 text-[34px]">Área do administrador</h1>
        <div>
          <label className="rotulo" htmlFor="senha">Senha</label>
          <input id="senha" type="password" className="campo !min-h-14 !border-[#4d6655] !bg-[#07100a] !text-lg !text-white" autoComplete="current-password" autoFocus value={senha} onChange={(e) => setSenha(e.target.value)} aria-describedby="erro" />
          {NA_DEMO && <p className="mt-2 text-[15px] text-[#a6b8a9]">Nesta demonstração, qualquer senha com 4 letras ou mais entra.</p>}
        </div>
        <p id="erro" role="alert" className="text-[15px] font-medium text-[#ff9c90] empty:hidden">{erro}</p>
        <BotaoProgresso estado={indo ? 'indo' : 'livre'} indo="Conferindo" pronto="Certo" className="w-full !min-h-14 text-[17px] [--acao:#f4f7f1] [--acao-forte:#ffffff] [--sobre-acao:#0f3a1b]">Entrar<ArrowRight size={20} /></BotaoProgresso>
      </m.form>
    </main>
  )
}

function Dentro({ rota, pagina, camada, token }: { rota: string; pagina: string; camada: boolean; token: string }) {
  const servidor = useMemo(() => api.admin(token), [token]), tratar = useLoja((e) => e.tratar)
  const [pedidos, setPedidos] = useState<PedidoAdmin[] | null>(null), [fichas, setFichas] = useState<Ficha[] | null>(null)
  const [saidas, setSaidas] = useState<Saida[] | null>(null), [base, setBase] = useState<Base | null>(null), [erro, setErro] = useState('')

  const buscar = useCallback(async () => {
    setErro('')
    const pega = async <T,>(p: Promise<T>, poe: (v: T) => void) => poe(await p)
    try { await Promise.all([pega(servidor.pedidos(), setPedidos), pega(servidor.fichas(), setFichas), pega(servidor.saidas(), setSaidas), pega(servidor.base(), setBase)]) } catch (e) { setErro(tratar(e)) }
  }, [servidor, tratar])
  useEffect(() => { void buscar() }, [buscar])
  useEffect(() => { if (fichas) void buscarFotos(fichas, 'p', token, true, () => useLoja.setState((e) => ({ fotosV: e.fotosV + 1 }))) }, [fichas, token])

  const novos = pedidos?.filter((p) => p.status === 'Recebido').length ?? 0
  const props = { rota, camada, api: servidor, buscar }
  const trocarSaidas = (l: Saida[]) => { setSaidas(l); void servidor.fichas().then(setFichas, () => {}) }
  const onde = PAGINAS.some(([r]) => r === pagina) ? pagina : 'admin'
  return (
    <m.main id="fundo-admin" className="miolo !max-w-[1080px] pb-20 pt-[max(12px,env(safe-area-inset-top))] md:pt-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tela}>
      <header inert={camada} className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <p className="font-titulo text-lg font-extrabold tracking-tight">{SITE.nome}</p>
        <Abas rotulo="Área do administrador" opcoes={PAGINAS.map(([r, t]) => [r, r === 'admin' && novos ? `${t} ${novos}` : t])} valor={onde} mudar={ir} className="max-w-full rounded-full bg-superficie p-1 max-md:order-last max-md:w-full" />
        <button type="button" className="btn !px-3 text-suave" onClick={() => { trocar('inicio'); useLoja.getState().entrarAdmin('') }}><LogOut size={19} />Sair</button>
      </header>
      {erro && <p role="alert" className="mb-5 rounded-xl bg-erro-fundo p-3.5">{erro} <button type="button" className="link" onClick={() => void buscar()}>Tentar de novo</button></p>}
      {(base?.versao === 2 || base?.versao === 3) && <p className="mb-6 flex gap-3 rounded-2xl bg-[#ffd27a] p-4 text-[15px] text-[#2e1f00]"><TriangleAlert aria-hidden size={21} className="shrink-0" /><span><strong>Falta colar o código novo no Google.</strong> É ele que liga o aviso por email, a entrada pelo nome e o pedido por unidade ou caixa{base.versao === 2 && ', e guarda o código Pier e SAP'}. {base.versao === 2 ? 'Até lá, o envio de planilhas fica desligado. O resto funciona.' : 'O resto continua funcionando.'}</span></p>}
      {base && !base.versao && <p className="mb-6 flex gap-3 rounded-2xl bg-[#ffd27a] p-4 text-[15px] text-[#2e1f00]"><TriangleAlert aria-hidden size={21} className="shrink-0" /><span><strong>Falta atualizar o código na sua planilha do Google.</strong> Até lá, a consulta de PDV, a regra por canal, a placa do carro e o envio das planilhas ficam desligados. Os pedidos continuam funcionando.</span></p>}
      {onde === 'admin' ? <Pedidos {...props} temAviso={(base?.versao ?? 0) >= 4} lista={pedidos} saidas={saidas} fichas={fichas} trocarSaidas={trocarSaidas} mudou={(p) => { setPedidos((l) => l && l.map((x) => (x.numero === p.numero ? p : x))); void servidor.fichas().then(setFichas, () => {}); void servidor.saidas().then(setSaidas, () => {}) }} />
        : onde === 'admin-materiais' ? <Materiais {...props} temCaixas={(base?.versao ?? 0) >= 4} canais={base?.canais} fichas={fichas} trocar={setFichas} />
          : onde === 'admin-pdvs' ? <Pdvs rota={rota} camada={camada} trocar={trocarSaidas} saidas={saidas} fichas={fichas} api={servidor} novo={!!base?.versao} /> : <Planilhas {...props} trocarBase={setBase} base={base} fichas={fichas} saidas={saidas} />}
    </m.main>
  )
}
