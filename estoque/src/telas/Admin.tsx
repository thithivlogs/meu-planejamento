import { ArrowLeft, Camera, Eye, EyeOff, ImagePlus, Search, SquareArrowOutUpRight, Trash2, X } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useMemo, useRef, useState } from 'react'
import { api, type Mudanca } from '../lib/api'
import { useLoja } from '../lib/loja'
import { poucoMovimento, tela } from '../lib/movimento'
import { bate, livre, paraVendedor } from '../lib/regras'
import { ir, trocar, voltar } from '../lib/rota'
import { Abas } from '../pecas/Abas'
import { BotaoProgresso } from '../pecas/BotaoProgresso'
import { Painel } from '../pecas/Camada'
import { Foto } from '../pecas/Foto'
import { Menu } from '../pecas/Menu'
import { abrirFoto, Recorte, type Recortavel } from '../pecas/Recorte'
import type { Ficha } from '../tipos'
import { Saldo } from './Cartao'

type Mudar = (codigos: string[], x: Mudanca) => Promise<boolean>

/** Prévia da administração: quantidade visível e foto de cada material. O resto do painel vem na Fase 3. */
export default function Admin({ rota, camada }: { rota: string; camada: boolean }) {
  const [fichas, setFichas] = useState<Ficha[] | null>(null), [erro, setErro] = useState(false)
  const [busca, setBusca] = useState(''), [ver, setVer] = useState('')
  const avisar = useLoja((e) => e.avisar), carregar = useLoja((e) => e.carregar)
  const buscar = () => { setErro(false); api.admin.fichas().then(setFichas, () => setErro(true)) }
  useEffect(buscar, [])

  const mudar: Mudar = async (codigos, x) => {
    const antes = fichas
    // a chave responde na hora; se o servidor recusar, volta
    if (x.mostrarQuantidade !== undefined) setFichas((l) => l && l.map((f) => (codigos.includes(f.codigo) ? { ...f, mostrarQuantidade: x.mostrarQuantidade! } : f)))
    try { setFichas(await api.admin.mudar(codigos, x)); void carregar(); return true } catch (e) { setFichas(antes); avisar((e as Error).message); return false }
  }
  const lista = useMemo(() => fichas?.filter((f) => bate(f, busca) && (!ver || f.mostrarQuantidade === (ver === 'mostrando'))) ?? [], [fichas, busca, ver])
  const aberta = rota.startsWith('admin-') ? fichas?.find((f) => f.codigo === rota.slice(6)) : undefined
  const ocultos = fichas?.filter((f) => !f.mostrarQuantidade).length ?? 0
  const todos = (mostrarQuantidade: boolean) => {
    const alvo = lista.filter((f) => f.mostrarQuantidade !== mostrarQuantidade).map((f) => f.codigo)
    if (!alvo.length) return avisar(mostrarQuantidade ? 'Todos já estão mostrando.' : 'Todos já estão ocultos.')
    void mudar(alvo, { mostrarQuantidade }).then((ok) => ok && avisar(`Quantidade ${mostrarQuantidade ? 'visível' : 'oculta'} em ${alvo.length} ${alvo.length === 1 ? 'material' : 'materiais'}.`, { rotulo: 'Desfazer', fazer: () => void mudar(alvo, { mostrarQuantidade: !mostrarQuantidade }) }))
  }

  return (
    <>
      <div id="fundo" inert={camada}>
        <m.main className="miolo !max-w-[1080px] pb-20 pt-[max(12px,env(safe-area-inset-top))] md:pt-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={tela}>
          <button type="button" className="btn -ml-2.5 !px-2.5" onClick={() => voltar()}><ArrowLeft size={22} />Voltar</button>
          <h1 className="mt-2 text-[38px] font-extrabold md:text-[56px]">Materiais</h1>
          <p className="mb-6 mt-2 max-w-[62ch] text-suave">Escolha o que o vendedor vê e troque as fotos. Esta é uma demonstração aberta. Na versão final, só entra aqui quem tiver e-mail e senha de administrador.</p>

          <div className="sticky top-0 z-10 -mx-4 bg-fundo px-4 py-2 md:mx-0 md:px-0">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="relative min-w-0 flex-1 basis-64">
                <Search aria-hidden size={20} className="pointer-events-none absolute left-4 top-[15px] text-suave" />
                <input type="search" className="campo !rounded-full !pl-12 !pr-12 [&::-webkit-search-cancel-button]:hidden" placeholder="Buscar por nome ou código" aria-label="Buscar por nome ou código" value={busca} onChange={(e) => setBusca(e.target.value)} autoComplete="off" />
                {busca && <button type="button" className="btn-icone !absolute right-1 top-[3px]" aria-label="Limpar busca" onClick={() => setBusca('')}><X size={20} /></button>}
              </div>
              <Abas rotulo="Quantidade" opcoes={[['', 'Todos'], ['mostrando', 'Mostrando'], ['ocultos', `Ocultos ${ocultos || ''}`]]} valor={ver} mudar={setVer} className="max-w-full rounded-full bg-superficie p-1" />
            </div>
          </div>

          <div className="mb-1 mt-3 flex flex-wrap items-center justify-between gap-x-4">
            <p role="status" className="num text-[15px] text-suave">{fichas && `${lista.length} ${lista.length === 1 ? 'material' : 'materiais'}`}</p>
            {lista.length > 0 && <div className="flex gap-5"><button type="button" className="link" onClick={() => todos(true)}>Mostrar todos</button><button type="button" className="link" onClick={() => todos(false)}>Ocultar todos</button></div>}
          </div>

          {erro ? <p className="py-10">Os materiais não carregaram. <button type="button" className="link" onClick={buscar}>Tentar de novo</button></p>
            : !fichas ? <div role="status" aria-label="Carregando materiais" className="space-y-3">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="esqueleto h-[92px] !rounded-[20px]" />)}</div>
              : lista.length === 0 ? <p className="py-14 text-center text-suave">Nenhum material encontrado.</p>
                : <ul>{lista.map((f) => <Linha key={f.codigo} f={f} mudar={mudar} />)}</ul>}
        </m.main>
      </div>
      <AnimatePresence>{aberta && <Editor key={aberta.codigo} f={aberta} mudar={mudar} />}</AnimatePresence>
    </>
  )
}

const Chave = ({ f, mudar, children }: { f: Ficha; mudar: Mudar; children?: React.ReactNode }) => (
  <button type="button" role="switch" aria-checked={f.mostrarQuantidade} aria-label={`Mostrar quantidade de ${f.nome}`} className="flex min-h-12 shrink-0 items-center justify-between gap-3 rounded-full text-left" onClick={() => void mudar([f.codigo], { mostrarQuantidade: !f.mostrarQuantidade })}>{children}<span aria-hidden className="chave" /></button>
)

function Linha({ f, mudar }: { f: Ficha; mudar: Mudar }) {
  const d = livre(f), abrir = () => ir(`admin-${f.codigo}`)
  return (
    <li className="flex items-center gap-3 border-b border-linha py-3 md:gap-5">
      <button type="button" className="h-[84px] w-[67px] shrink-0 overflow-hidden rounded-[14px]" aria-label={`Editar ${f.nome}`} onClick={abrir}><Foto x={f} /></button>
      <div className="min-w-0 flex-1 md:grid md:grid-cols-[1fr_120px] md:items-center md:gap-4">
        <div className="min-w-0"><h2 className="font-sans text-base font-semibold leading-snug tracking-normal">{f.nome}</h2><p className="num text-sm text-suave">{f.marca}, {f.codigo}</p></div>
        <p className="mt-1 md:mt-0 md:text-right"><strong className={`numero text-[24px] ${d < f.multiplo ? 'text-erro' : ''}`}>{d.toLocaleString('pt-BR')}</strong><span className="text-sm text-suave"> livres</span></p>
      </div>
      <div className="flex shrink-0 items-center gap-1 max-sm:flex-col-reverse max-sm:items-end md:gap-4">
        <Chave f={f} mudar={mudar}><span className="hidden w-[165px] whitespace-nowrap text-right text-[15px] text-suave md:block">{f.mostrarQuantidade ? 'Vendedor vê o número' : 'Número oculto'}</span></Chave>
        <Menu rotulo={`Opções de ${f.nome}`} opcoes={[
          { texto: 'Trocar a foto', icone: <ImagePlus size={20} />, fazer: abrir },
          { texto: f.mostrarQuantidade ? 'Ocultar quantidade' : 'Mostrar quantidade', icone: f.mostrarQuantidade ? <EyeOff size={20} /> : <Eye size={20} />, fazer: () => void mudar([f.codigo], { mostrarQuantidade: !f.mostrarQuantidade }) },
          { texto: 'Ver como vendedor', icone: <SquareArrowOutUpRight size={20} />, fazer: () => ir(useLoja.getState().sessao ? `m-${f.codigo}` : 'inicio') },
        ]} />
      </div>
    </li>
  )
}

function Editor({ f, mudar }: { f: Ficha; mudar: Mudar }) {
  const [nova, setNova] = useState<Awaited<ReturnType<typeof abrirFoto>> | null>(null)
  const [erro, setErro] = useState(''), [estado, setEstado] = useState<'livre' | 'indo' | 'pronto'>('livre')
  const galeria = useRef<HTMLInputElement>(null), camera = useRef<HTMLInputElement>(null), recorte = useRef<Recortavel>(null)
  const avisar = useLoja((e) => e.avisar), visto = paraVendedor(f)
  const fechar = () => voltar('admin')

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (!arquivo) return
    setErro('')
    try { setNova(await abrirFoto(arquivo)) } catch (x) { setErro((x as Error).message) }
  }
  async function salvar() {
    if (!recorte.current || estado !== 'livre') return
    setEstado('indo')
    // deixa o botão pintar antes de comprimir a imagem
    await new Promise((r) => setTimeout(r, 60))
    if (!(await mudar([f.codigo], { foto: recorte.current.gerar() }))) return setEstado('livre')
    setEstado('pronto')
    setTimeout(() => { setNova(null); setEstado('livre'); avisar(`Foto nova em ${f.nome}.`) }, poucoMovimento() ? 0 : 500)
  }

  return (
    <Painel titulo={f.nome} fechar={fechar} rodape={nova ? (
      <div className="flex gap-2"><button type="button" className="btn btn-quieto" disabled={estado !== 'livre'} onClick={() => setNova(null)}>Descartar</button><BotaoProgresso type="button" estado={estado} indo="Salvando" pronto="Pronto" className="flex-1" onClick={salvar}>Salvar foto</BotaoProgresso></div>
    ) : undefined}>
      <input ref={galeria} type="file" accept="image/*" hidden onChange={escolher} data-foto />
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={escolher} />
      {nova ? <Recorte foto={nova} ref={recorte} /> : (
        <>
          <div className="cartaz mx-auto w-full max-w-[300px]"><Foto x={f} tam="g" alt={`Foto atual: ${f.nome}`} cedo /></div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-acao !px-3" onClick={() => galeria.current?.click()}><ImagePlus size={20} />Enviar foto</button>
            <button type="button" className="btn btn-quieto !px-3" onClick={() => camera.current?.click()}><Camera size={20} />Tirar foto</button>
          </div>
          {f.foto && <button type="button" className="btn mt-1 w-full text-suave" onClick={() => { const antes = f.foto; void mudar([f.codigo], { foto: null }).then((ok) => ok && avisar('Foto removida.', { rotulo: 'Desfazer', fazer: () => void mudar([f.codigo], { foto: antes }) })) }}><Trash2 size={19} />Remover a foto enviada</button>}
          <div className="mt-5 border-t border-linha pt-3 [&>button]:w-full">
            <Chave f={f} mudar={mudar}><span className="font-semibold">Mostrar a quantidade</span></Chave>
            <dl className="mt-1 text-[15px]">
              <div className="flex items-baseline justify-between border-b border-linha py-2.5"><dt className="text-suave">Você vê</dt><dd className="num font-semibold">{livre(f).toLocaleString('pt-BR')} livres</dd></div>
              <div className="flex min-h-[49px] items-baseline justify-between py-2.5"><dt className="text-suave">O vendedor vê</dt><dd><Saldo x={visto} /></dd></div>
            </dl>
          </div>
          {useLoja.getState().sessao && <button type="button" className="btn btn-quieto mt-2 w-full" onClick={() => trocar(`m-${f.codigo}`)}>Abrir como vendedor</button>}
        </>
      )}
      <p role="alert" className="mt-3 text-[15px] font-medium text-erro empty:hidden">{erro}</p>
    </Painel>
  )
}
