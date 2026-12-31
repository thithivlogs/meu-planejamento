import { Camera, Eye, EyeOff, ImagePlus, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { useId, useMemo, useRef, useState, type FormEvent } from 'react'
import type { ApiAdmin, FichaNova, Mudanca } from '../../lib/api'
import { numero } from '../../lib/excel'
import { useLoja } from '../../lib/loja'
import { poucoMovimento } from '../../lib/movimento'
import { bate, codigoDe, livre, paraVendedor } from '../../lib/regras'
import { ir, trocar, voltar } from '../../lib/rota'
import { Abas } from '../../pecas/Abas'
import { BotaoProgresso } from '../../pecas/BotaoProgresso'
import { Painel } from '../../pecas/Camada'
import { Foto } from '../../pecas/Foto'
import { Menu } from '../../pecas/Menu'
import { abrirFoto, Recorte, type Recortavel } from '../../pecas/Recorte'
import type { Ficha } from '../../tipos'
import { Saldo } from '../Cartao'
import { Caixas, semConta } from './Caixas'

/** O que o vendedor enxerga de fato: ligado e com estoque para pelo menos um pedido. */
const aVista = (f: Ficha) => f.ativo && livre(f) >= f.multiplo
type Salvar = (x: FichaNova) => Promise<string>
type Mudar = (codigos: string[], x: Mudanca) => Promise<boolean>

/** Materiais: estoque, valor, quantidade visível e foto de cada um. */
export function Materiais({ rota, camada, api, fichas, canais, temCaixas, trocar: setFichas }: { /** O servidor já sabe trabalhar com unidade e caixa. */ temCaixas: boolean; canais?: string[]; rota: string; camada: boolean; api: ApiAdmin; fichas: Ficha[] | null; trocar: (f: Ficha[]) => void }) {
  const [busca, setBusca] = useState(''), [ver, setVer] = useState('')
  const avisar = useLoja((e) => e.avisar), carregar = useLoja((e) => e.carregar), tratar = useLoja((e) => e.tratar)

  const mudar: Mudar = async (codigos, x) => {
    const antes = fichas
    // a chave responde na hora; se o servidor recusar, volta
    if (!x.foto && antes) setFichas(antes.map((f) => (codigos.includes(f.codigo) ? { ...f, ativo: x.ativo ?? f.ativo, mostrarQuantidade: x.mostrarQuantidade ?? f.mostrarQuantidade } : f)))
    try {
      // um por vez funciona até no servidor antigo; vários de uma vez só no novo, e ele responde o que gravou
      const l = x.ativo !== undefined && codigos.length === 1 ? await api.material({ codigo: codigos[0], ativo: x.ativo }) : await api.mudar(codigos, x)
      setFichas(l)
      if (x.ativo !== undefined && l.some((f) => codigos.includes(f.codigo) && f.ativo !== x.ativo)) { avisar('Para mudar vários de uma vez, cole o Code.gs novo no Google. Um por um já funciona.'); return false }
      void carregar(); return true } catch (e) { if (antes) setFichas(antes); avisar(tratar(e)); return false }
  }
  const lista = useMemo(() => fichas?.filter((f) => bate(f, busca) && (!ver || aVista(f) === (ver === 'mostrando'))) ?? [], [fichas, busca, ver])
  const salvar: Salvar = async (x) => {
    try {
      const antes = new Set(fichas?.map((f) => f.codigo)), l = await api.material(x), novo = !x.codigo && l.find((f) => !antes.has(f.codigo))
      setFichas(l); void carregar(); avisar(novo ? `${novo.nome} foi criado com o código ${novo.codigo}. Ligue quando quiser mostrar.` : 'Material salvo.')
      if (novo) trocar(`admin-m-${novo.codigo}`)
      return ''
    } catch (e) { return tratar(e) }
  }
  const aberta = rota.startsWith('admin-m-') ? fichas?.find((f) => f.codigo === rota.slice(8)) : undefined
  const faltaConta = fichas?.filter(semConta).length ?? 0
  const ocultos = fichas?.filter((f) => !aVista(f)).length ?? 0
  const quantos = (n: number) => `${n} ${n === 1 ? 'material' : 'materiais'}`
  // vale para o que está na tela: dá para buscar uma marca e mexer só nela
  const todos = (campo: 'ativo' | 'mostrarQuantidade', v: boolean) => {
    const alvo = lista.filter((f) => f[campo] !== v).map((f) => f.codigo)
    if (!alvo.length) return avisar('Esses materiais já estão assim.')
    void mudar(alvo, { [campo]: v }).then((ok) => ok && avisar(campo === 'ativo' ? `${quantos(alvo.length)} ${v ? 'à mostra para' : 'fora da vista de'} vendedores.` : `Quantidade ${v ? 'visível' : 'oculta'} em ${quantos(alvo.length)}.`, { rotulo: 'Desfazer', fazer: () => void mudar(alvo, { [campo]: !v }) }))
  }

  return (
    <>
      <div inert={camada}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3"><h1 className="text-[38px] font-extrabold md:text-[56px]">Materiais</h1><button type="button" className="btn btn-acao" onClick={() => ir('admin-m-novo')}><Plus size={20} />Novo material</button></div>

          <div className="sticky top-0 z-10 -mx-4 bg-fundo px-4 py-2 md:mx-0 md:px-0">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="relative min-w-0 flex-1 basis-64">
                <Search aria-hidden size={20} className="pointer-events-none absolute left-4 top-[15px] text-suave" />
                <input type="search" className="campo !rounded-full !pl-12 !pr-12 [&::-webkit-search-cancel-button]:hidden" placeholder="Buscar por nome ou código" aria-label="Buscar por nome ou código" value={busca} onChange={(e) => setBusca(e.target.value)} autoComplete="off" />
                {busca && <button type="button" className="btn-icone !absolute right-1 top-[3px]" aria-label="Limpar busca" onClick={() => setBusca('')}><X size={20} /></button>}
              </div>
              <Abas rotulo="O que o vendedor vê" opcoes={[['', 'Todos'], ['mostrando', 'À mostra'], ['ocultos', `Ocultos ${ocultos || ''}`]]} valor={ver} mudar={setVer} className="max-w-full rounded-full bg-superficie p-1" />
            </div>
          </div>

          {temCaixas && !!faltaConta && <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-superficie p-4"><p className="min-w-0 flex-1 basis-64 text-[15px]"><strong>{faltaConta === 1 ? '1 material ainda sai' : `${faltaConta} materiais ainda saem`} só por caixa ou pacote.</strong> Diga quantas unidades vêm em cada um para o vendedor poder pedir por unidade.</p><button type="button" className="btn btn-quieto" onClick={() => ir('admin-caixas')}>Preencher</button></div>}
          <p className="mt-2 max-w-[60ch] text-[15px] text-suave">Ligue Material para o vendedor ver. Ligue Quantidade para ele ver também quantos tem. Sem estoque, não aparece.</p>
          <div className="mb-1 mt-1 flex flex-wrap items-center justify-between gap-x-4">
            <p role="status" className="num text-[15px] text-suave">{fichas && `${lista.length} ${lista.length === 1 ? 'material' : 'materiais'}`}</p>
            {lista.length > 0 && <div className="flex items-center gap-4"><button type="button" className="link" onClick={() => todos('ativo', true)}>Ligar todos</button><button type="button" className="link" onClick={() => todos('ativo', false)}>Desligar todos</button><Menu rotulo="Mais opções para todos" opcoes={[
              { texto: 'Mostrar quantidades', icone: <Eye size={20} />, fazer: () => todos('mostrarQuantidade', true) },
              { texto: 'Ocultar quantidades', icone: <EyeOff size={20} />, fazer: () => todos('mostrarQuantidade', false) },
            ]} /></div>}
          </div>

          {!fichas ? <div role="status" aria-label="Carregando materiais" className="space-y-3">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="esqueleto h-[92px] !rounded-[20px]" />)}</div>
              : lista.length === 0 ? <p className="py-14 text-center text-suave">Nenhum material encontrado.</p>
                : <ul>{lista.map((f) => <Linha key={f.codigo} f={f} mudar={mudar} />)}</ul>}
      </div>
      <AnimatePresence>{rota === 'admin-m-novo' ? <Painel key="novo" titulo="Novo material" fechar={() => voltar('admin-materiais')}><Dados temCaixas={temCaixas} salvar={salvar} /></Painel> : rota === 'admin-caixas' && fichas && temCaixas ? <Caixas key="caixas" fichas={fichas} api={api} trocar={setFichas} /> : aberta && <Editor temCaixas={temCaixas} key={aberta.codigo} f={aberta} fichas={fichas!} canais={canais} mudar={mudar} salvar={salvar} />}</AnimatePresence>
    </>
  )
}

const Chave = ({ f, mudar, children }: { f: Ficha; mudar: Mudar; children?: React.ReactNode }) => (
  <button type="button" role="switch" aria-checked={f.mostrarQuantidade} aria-label={`Mostrar quantidade de ${f.nome}`} className="flex min-h-12 shrink-0 items-center justify-between gap-3 rounded-full text-left" onClick={() => void mudar([f.codigo], { mostrarQuantidade: !f.mostrarQuantidade })}>{children}<span aria-hidden className="chave" /></button>
)

/** Liga e desliga o material inteiro para os vendedores. */
const Aparece = ({ f, mudar, children }: { f: Ficha; mudar: Mudar; children?: React.ReactNode }) => (
  <button type="button" role="switch" aria-checked={f.ativo} aria-label={`Mostrar ${f.nome} para os vendedores`} className="flex min-h-12 shrink-0 items-center justify-between gap-3 rounded-full text-left" onClick={() => void mudar([f.codigo], { ativo: !f.ativo })}>{children}<span aria-hidden className="chave" /></button>
)

function Linha({ f, mudar }: { f: Ficha; mudar: Mudar }) {
  const d = livre(f), acabou = d < f.multiplo, abrir = () => ir(`admin-m-${f.codigo}`)
  return (
    <li className="flex flex-wrap items-start gap-x-3 border-b border-linha py-3 md:flex-nowrap md:items-center md:gap-5">
      <button type="button" className="h-[84px] w-[67px] shrink-0 overflow-hidden rounded-[14px]" aria-label={`Editar ${f.nome}`} onClick={abrir}><Foto x={f} /></button>
      <div className="min-w-0 flex-1 md:grid md:grid-cols-[1fr_120px] md:items-center md:gap-4">
          <div className="min-w-0"><h2 className="font-sans text-base font-semibold leading-snug tracking-normal">{f.nome}</h2><p className="num text-sm text-suave">{[f.marca, codigoDe(f)].filter(Boolean).join(', ')}</p><p className="text-sm font-semibold">{!f.ativo ? 'Vendedor não vê' : acabou ? 'Não aparece, sem estoque' : f.mostrarQuantidade ? 'Vendedor vê com a quantidade' : 'Vendedor vê sem a quantidade'}</p></div>
          <p className="mt-1 md:mt-0 md:text-right"><strong className={`numero text-[24px] ${acabou ? 'text-erro' : ''}`}>{d.toLocaleString('pt-BR')}</strong><span className="text-sm text-suave"> livres</span></p>
        </div>
        <div className="order-last mt-1.5 grid w-full grid-cols-2 gap-x-6 md:order-none md:mt-0 md:flex md:w-auto">
          <Aparece f={f} mudar={mudar}><span className="text-[15px]">Material</span></Aparece>
          <Chave f={f} mudar={mudar}><span className="text-[15px]">Quantidade</span></Chave>
        </div>
      <button type="button" className="btn-icone shrink-0" aria-label={`Abrir ${f.nome}`} onClick={abrir}><Pencil size={20} /></button>
    </li>
  )
}

function Editor({ temCaixas, f, fichas, canais, mudar, salvar: salvarDados }: { temCaixas: boolean; fichas: Ficha[]; canais?: string[]; f: Ficha; mudar: Mudar; salvar: Salvar }) {
  const [nova, setNova] = useState<Awaited<ReturnType<typeof abrirFoto>> | null>(null)
  const [erro, setErro] = useState(''), [estado, setEstado] = useState<'livre' | 'indo' | 'pronto'>('livre')
  const galeria = useRef<HTMLInputElement>(null), camera = useRef<HTMLInputElement>(null), recorte = useRef<Recortavel>(null)
  const avisar = useLoja((e) => e.avisar), visto = paraVendedor(f)
  const fechar = () => voltar('admin-materiais')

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
            <Aparece f={f} mudar={mudar}><span className="font-semibold">Mostrar para os vendedores</span></Aparece>
            <Chave f={f} mudar={mudar}><span className="font-semibold">Mostrar a quantidade</span></Chave>
            <dl className="mt-1 text-[15px]">
              <div className="flex items-baseline justify-between border-b border-linha py-2.5"><dt className="text-suave">Você vê</dt><dd className="num font-semibold">{livre(f).toLocaleString('pt-BR')} livres</dd></div>
              <div className="flex min-h-[49px] items-baseline justify-between py-2.5"><dt className="text-suave">O vendedor vê</dt><dd>{!f.ativo ? <span className="text-suave">Nada, está oculto</span> : visto.situacao === 'acabou' ? <span className="text-suave">Nada, sem estoque</span> : <Saldo x={visto} />}</dd></div>
            </dl>
          </div>
          <div className="mt-4 border-t border-linha pt-5"><Dados temCaixas={temCaixas} key={JSON.stringify([f.saldos, f.nome, f.caixa, f.custo])} f={f} salvar={salvarDados} /></div>
          {canais && <Canais key={JSON.stringify(f.canais)} f={f} fichas={fichas} canais={canais} mudar={mudar} />}
        </>
      )}
      <p role="alert" className="mt-3 text-[15px] font-medium text-erro empty:hidden">{erro}</p>
    </Painel>
  )
}

/** Cadastro e contagem. A quantidade é a que existe de verdade no depósito, contando o que está reservado. */
function Dados({ f, temCaixas, salvar }: { temCaixas: boolean; f?: Ficha; salvar: Salvar }) {
  const v = (n?: number) => (n ? String(n).replace('.', ',') : '')
  const [d, setD] = useState({ nome: f?.nome ?? '', marca: f?.marca ?? '', categoria: f?.categoria ?? '', dimensoes: f?.dimensoes ?? '', medida: f?.medida ?? 'Unidade', pier: f?.pier ?? '', sap: f?.sap ?? '', observacoes: f?.observacoes ?? '', custo: v(f?.custo), minimo: v(f?.minimo), limite: v(f?.limite), caixa: (f?.caixa ?? 0) > 1 ? String(f!.caixa) : '' })
  const [saldos, setSaldos] = useState(() => (f?.saldos.length ? f.saldos : [{ campanha: 'Geral', total: 0, reservado: 0 }]).map((s) => ({ ...s, texto: f ? String(s.total) : '' })))
  const [motivo, setMotivo] = useState(''), [erro, setErro] = useState(''), [indo, setIndo] = useState(false)
  const contou = saldos.some((s) => numero(s.texto || '0') !== s.total), id = useId()
  const emb = (f?.caixa ? f.embalagem : d.medida !== 'Unidade' ? d.medida : f?.embalagem) ?? 'Caixa', virou = !!f?.caixa, vaiVirar = !virou && d.medida !== 'Unidade' && numero(d.caixa || '0') > 0
  const campo = (k: keyof typeof d, nome: string, mais: React.InputHTMLAttributes<HTMLInputElement> = {}) => <div><label className="rotulo" htmlFor={id + k}>{nome}</label><input id={id + k} className="campo" autoComplete="off" value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} {...mais} /></div>
  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (indo) return
    const n = (t: string) => numero(t || '0')
    if ([d.custo, d.minimo, d.limite, d.caixa, ...saldos.map((s) => s.texto)].some((t) => !(n(t) >= 0))) return setErro('Confira os números: só dá para usar algarismos.')
    setErro(''); setIndo(true)
    setErro(await salvar({ codigo: f?.codigo, ...d, caixa: temCaixas ? n(d.caixa) : undefined, custo: n(d.custo), minimo: n(d.minimo), limite: n(d.limite), ...(contou && { saldos: saldos.filter((s) => n(s.texto) !== s.total).map((s) => ({ campanha: s.campanha, total: n(s.texto) })), motivo }) }))
    setIndo(false)
  }
  return (
    <form className="space-y-4" onSubmit={enviar} noValidate>
      <h3 className="text-xl">Dados e estoque</h3>
      {campo('nome', 'Nome', { required: true, maxLength: 120 })}
      <div className="grid grid-cols-2 gap-3">{campo('pier', 'Código Pier', { maxLength: 30 })}{campo('sap', 'Código SAP', { maxLength: 30 })}{campo('marca', 'Marca')}{campo('categoria', 'Categoria')}{campo('dimensoes', 'Medidas')}{virou ? null : <div><label className="rotulo" htmlFor={id + 'medida'}>Contado em</label><select id={id + 'medida'} className="campo !px-3" value={d.medida} onChange={(e) => setD({ ...d, medida: e.target.value })}>{['Unidade', 'Caixa', 'Pacote'].map((x) => <option key={x}>{x}</option>)}</select></div>}{temCaixas && campo('caixa', `Unidades por ${emb.toLowerCase()}`, { inputMode: 'numeric', placeholder: 'Ex.: 12', maxLength: 4 })}{campo('custo', 'Valor unitário (R$)', { inputMode: 'decimal' })}</div>
      {temCaixas && (virou ? <p className="text-[15px] text-suave">O estoque deste material é em unidades. Se corrigir quantas vêm na {emb.toLowerCase()}, confira o total também: ele não muda sozinho.</p> : vaiVirar && <p role="status" className="rounded-xl bg-alta p-3.5 text-[15px]">Ao salvar, o estoque passa para unidades: {saldos.map((s) => `${s.texto || 0} vira ${((numero(s.texto || '0') || 0) * numero(d.caixa)).toLocaleString('pt-BR')}`).join(', ')}. Valor, mínimo e limite acompanham.</p>)}
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="so-leitor">Quantidade contada</legend>
        {saldos.map((s, i) => <div key={s.campanha}><label className="rotulo truncate" htmlFor={`${id}s${i}`}>{saldos.length > 1 || s.campanha !== 'Geral' ? `Total, ${s.campanha}` : 'Total no estoque'}</label><input id={`${id}s${i}`} className="campo num" inputMode="numeric" value={s.texto} onChange={(e) => setSaldos(saldos.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))} />{s.reservado > 0 && <p className="num mt-1 text-sm text-suave">{s.reservado} em pedidos abertos</p>}</div>)}
      </fieldset>
      {f && contou && <div><label className="rotulo" htmlFor={`${id}mot`}>Por que mudou a quantidade?</label><input id={`${id}mot`} className="campo" maxLength={200} placeholder="Ex.: chegou material novo" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></div>}
      <div className="grid grid-cols-2 gap-3">{campo('minimo', 'Avisar com menos de', { inputMode: 'numeric' })}{campo('limite', 'Limite por pedido', { inputMode: 'numeric', placeholder: 'Sem limite' })}</div>
      {campo('observacoes', 'Observação para o vendedor', { maxLength: 300 })}
      <p role="alert" className="text-[15px] font-medium text-erro empty:hidden">{erro}</p>
      <BotaoProgresso estado={indo ? 'indo' : 'livre'} indo="Salvando" pronto="Pronto" className="w-full">{f ? 'Salvar dados' : 'Criar material'}</BotaoProgresso>
    </form>
  )
}

/** Regra de material por canal: livre, até uma quantidade ou não vai. */
function Canais({ f, fichas, canais, mudar }: { f: Ficha; fichas: Ficha[]; canais: string[]; mudar: Mudar }) {
  const [r, setR] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(f.canais ?? {}).map(([c, n]) => [c, String(n)]))), [indo, setIndo] = useState(false), id = useId()
  const nomes = [...new Set([...canais, ...Object.keys(r)])], iguais = f.categoria ? fichas.filter((x) => x.categoria === f.categoria).map((x) => x.codigo) : [], n = Object.keys(f.canais ?? {}).length
  const errado = Object.values(r).some((x) => x === '' || !Number.isInteger(Number(x)))
  async function gravar(codigos: string[]) {
    setIndo(true)
    if (await mudar(codigos, { canais: Object.fromEntries(Object.entries(r).map(([c, x]) => [c, Number(x)])) })) useLoja.getState().avisar(codigos.length > 1 ? `Regra salva em ${codigos.length} materiais.` : 'Regra por canal salva.')
    setIndo(false)
  }
  if (!nomes.length) return null
  return (
    <details className="mt-4 border-t border-linha pt-2">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between font-titulo text-xl font-bold">Regra por canal<span className="font-sans text-[15px] font-normal text-suave">{n ? `${n} com regra` : 'livre para todos'}</span></summary>
      <p className="mb-2 text-[15px] text-suave">O vendedor é avisado na hora do pedido e o servidor não deixa passar.</p>
      <ul>{nomes.map((c, i) => { const v = r[c], modo = v === undefined ? 'livre' : v === '0' ? 'nao' : 'ate'; return (
        <li key={c} className="flex min-h-14 items-center gap-2 border-b border-linha py-1.5"><label className="min-w-0 flex-1 text-[15px] leading-tight" htmlFor={`${id}${i}`}>{c}</label>
          <select id={`${id}${i}`} className="campo !min-h-11 !w-[116px] !px-2.5" value={modo} onChange={(e) => setR((x) => { const { [c]: _, ...resto } = x; return e.target.value === 'livre' ? resto : { ...resto, [c]: e.target.value === 'nao' ? '0' : '2' } })}><option value="livre">Pode</option><option value="ate">Até</option><option value="nao">Não vai</option></select>
          {modo === 'ate' && <input className="campo num !min-h-11 !w-16 !px-2 text-center" inputMode="numeric" aria-label={`Máximo para ${c}`} value={v} onChange={(e) => setR({ ...r, [c]: e.target.value.replace(/^0+|\D/g, '').slice(0, 4) })} />}</li>) })}</ul>
      <div className="mt-3 grid gap-2"><button type="button" className="btn btn-acao" disabled={indo || errado} onClick={() => void gravar([f.codigo])}>Salvar regra</button>{iguais.length > 1 && <button type="button" className="btn btn-quieto" disabled={indo || errado} onClick={() => void gravar(iguais)}>Salvar em toda a categoria {f.categoria} ({iguais.length})</button>}</div>
    </details>
  )
}
