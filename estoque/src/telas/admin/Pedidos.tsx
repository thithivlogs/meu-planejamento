import { BellRing, History, RefreshCw, TriangleAlert } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { useEffect, useState } from 'react'
import type { ApiAdmin } from '../../lib/api'
import { useLoja } from '../../lib/loja'
import { deOnde, porExtenso } from '../../lib/regras'
import { ir, voltar } from '../../lib/rota'
import { Abas } from '../../pecas/Abas'
import { BotaoProgresso } from '../../pecas/BotaoProgresso'
import { Painel } from '../../pecas/Camada'
import { Miniatura } from '../../pecas/Foto'
import type { Aviso, Ficha as Materiais, MudancaPedido, PedidoAdmin, Saida, Status } from '../../tipos'
import { ABERTAS } from '../../lib/excel'
import { diaCurto } from '../Pdv'
import { Avisos } from './Avisos'
import { Controle, daPlanilha, PainelDaSaida } from './Controle'
import { CampoData, Transporte } from './Transporte'

const FILAS: [string, string, Status[]][] = [['novos', 'Novos', ['Recebido']], ['programados', 'Programados', ['Em separação', 'Pronto para retirada']], ['entregues', 'Entregues', ['Entregue']], ['fechados', 'Recusados', ['Recusado', 'Cancelado']]]
const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const quantos = (p: PedidoAdmin) => p.itens.reduce((s, i) => s + i.quantidade, 0)

export function Pedidos({ rota, camada, api, lista, buscar, mudou, saidas, fichas, trocarSaidas, temAviso }: { /** O servidor já sabe mandar email. */ temAviso: boolean; saidas: Saida[] | null; fichas: Materiais[] | null; trocarSaidas: (l: Saida[]) => void; rota: string; camada: boolean; api: ApiAdmin; lista: PedidoAdmin[] | null; buscar: () => Promise<void>; mudou: (p: PedidoAdmin) => void }) {
  const [fila, setFila] = useState(rota.startsWith('admin-s-') ? 'planilha' : 'novos'), [indo, setIndo] = useState(false)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  useEffect(() => { if (temAviso) api.aviso().then(setAviso, () => {}) }, [api, temAviso, lista])
  const aqui = lista?.filter((p) => FILAS.find((f) => f[0] === fila)?.[2].includes(p.status)) ?? []
  if (fila === 'programados') aqui.sort((a, b) => (a.saidaEm || '9').localeCompare(b.saidaEm || '9'))
  const aberto = rota.startsWith('admin-p-') ? lista?.find((p) => p.numero === rota.slice(8)) : undefined
  const naPlanilha = daPlanilha(saidas).filter((s) => ABERTAS.includes(s.situacao)).length
  return (
    <>
      <div inert={camada}>
        <div className="mb-4 flex items-end justify-between gap-3"><h1 className="text-[38px] font-extrabold md:text-[56px]">Pedidos</h1><div className="flex gap-2">{temAviso && <button type="button" className="btn btn-quieto max-md:!px-3.5" aria-label={aviso?.ligado ? 'Aviso por email, ligado' : 'Aviso por email'} onClick={() => ir('admin-avisos')}><BellRing size={18} /><span className="max-md:hidden">{aviso?.ligado ? 'Aviso ligado' : 'Avisar por email'}</span></button>}<button type="button" className="btn btn-quieto" disabled={indo} onClick={async () => { setIndo(true); await buscar(); setIndo(false) }}><RefreshCw size={18} className={indo ? 'animate-spin' : ''} />Atualizar</button></div></div>
        {aviso?.ligado && aviso.ultimo.erro && <p role="alert" className="mb-4 rounded-xl bg-erro-fundo p-3.5 text-[15px]">O último aviso por email não saiu{aviso.ultimo.pedido && ` (${aviso.ultimo.pedido})`}. {aviso.ultimo.erro}</p>}
        {aviso && !aviso.ligado && <p className="mb-4 text-[15px] text-suave">Quer saber na hora quando entrar pedido? <button type="button" className="link" onClick={() => ir('admin-avisos')}>Ligar aviso por email</button></p>}
        <Abas rotulo="Situação" opcoes={[...FILAS.map(([v, t, s]): [string, string] => { const n = lista?.filter((p) => s.includes(p.status)).length; return [v, n ? `${t} ${n}` : t] }), ['planilha', naPlanilha ? `Da planilha ${naPlanilha}` : 'Da planilha']]} valor={fila} mudar={setFila} className="-mx-4 mb-4 px-4 md:mx-0 md:px-0" />
        {fila === 'planilha' ? <Controle saidas={saidas} /> : !lista ? <div role="status" aria-label="Carregando pedidos" className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="esqueleto h-28 !rounded-[22px]" />)}</div>
          : !aqui.length ? <p className="py-16 text-center text-suave">{fila === 'novos' ? 'Nenhum pedido novo por aqui.' : 'Nada nesta lista ainda.'}</p>
            : <ul className="grid gap-3">{aqui.map((p) => (
              <li key={p.numero}>
                <button type="button" className="grid w-full gap-x-6 gap-y-1 rounded-[22px] bg-superficie p-4 text-left transition-colors hover:bg-alta md:grid-cols-[130px_1fr_auto] md:items-center md:p-5" style={{ boxShadow: 'var(--sombra)' }} onClick={() => ir(`admin-p-${p.numero}`)}>
                  <span className="numero text-[26px]">{p.numero}</span>
                  <span className="min-w-0"><strong className="block truncate">{p.pdv.fantasia}</strong><span className="num block text-[15px] text-suave">{p.vendedor.nome}, {deOnde(p.vendedor).replace('Setor', 'setor')}. {quantos(p).toLocaleString('pt-BR')} un. em {p.itens.length} {p.itens.length === 1 ? 'material' : 'materiais'}</span>
                    {p.repetido && ['Recebido', 'Em separação'].includes(p.status) && <span className="mt-1 flex items-center gap-1.5 text-[15px] font-semibold"><History size={16} />Tem material repetido para esse PDV</span>}</span>
                  <span className="num text-[15px] font-semibold md:text-right">{p.saidaEm ? `${p.status === 'Entregue' ? 'Saiu' : 'Sai'} em ${diaCurto(p.saidaEm)}` : p.status === 'Recebido' ? `Pedido em ${diaCurto(p.criadoEm)}` : ABERTO(p) ? 'Sem data de saída' : p.status}{p.precisaEm && ABERTO(p) && <span className="block font-normal text-suave">Precisa até {diaCurto(p.precisaEm)}</span>}</span>
                </button>
              </li>
            ))}</ul>}
      </div>
      <AnimatePresence>{aberto && <Ficha key={aberto.numero} p={aberto} api={api} mudou={mudou} buscar={buscar} saidas={saidas} />}</AnimatePresence>
      <AnimatePresence>{rota === 'admin-avisos' && temAviso && <Avisos api={api} aviso={aviso} mudou={setAviso} />}</AnimatePresence>
      <PainelDaSaida rota={rota} saidas={saidas} fichas={fichas} api={api} trocar={trocarSaidas} />
    </>
  )
}
const MOTIVOS = ['Acabou o material.', 'Esse PDV já recebeu.', 'O material está reservado para uma ação.']
const ABERTO = (p: PedidoAdmin) => ['Recebido', 'Em separação', 'Pronto para retirada'].includes(p.status)

function Ficha({ p, api, mudou, buscar, saidas }: { saidas: Saida[] | null; p: PedidoAdmin; api: ApiAdmin; mudou: (p: PedidoAdmin) => void; buscar: () => Promise<void> }) {
  const [saida, setSaida] = useState(p.saidaEm ?? ''), [nota, setNota] = useState(p.nota ?? ''), [motivo, setMotivo] = useState<string | null>(null)
  const [leva, setLeva] = useState({ carro: p.carro ?? '', motorista: p.motorista ?? '', pier: !!p.pier })
  const [qtd, setQtd] = useState<Record<string, string>>({}), [erro, setErro] = useState(''), [indo, setIndo] = useState('')
  const { avisar, tratar, carregar } = useLoja.getState(), aberto = ABERTO(p), valor = p.itens.reduce((s, i) => s + i.quantidade * (i.custo ?? 0), 0)
  useEffect(() => { setSaida(p.saidaEm ?? ''); setQtd({}) }, [p])
  const mexeu = saida !== (p.saidaEm ?? '') || leva.carro !== (p.carro ?? '') || leva.motorista !== (p.motorista ?? '') || leva.pier !== !!p.pier || nota.trim() !== (p.nota ?? '') || p.itens.some((i) => i.id in qtd && Number(qtd[i.id]) !== i.quantidade)

  async function mandar(m: Partial<MudancaPedido>, texto: string, nome: string) {
    if (indo) return
    setErro(''); setIndo(nome)
    const itens = p.itens.filter((i) => i.id in qtd && Number(qtd[i.id]) !== i.quantidade).map((i) => ({ id: i.id, quantidade: qtd[i.id].trim() === '' ? NaN : Number(qtd[i.id]) }))
    if (itens.some((i) => !Number.isInteger(i.quantidade) || i.quantidade < 0)) { setIndo(''); return setErro('Confira as quantidades: use só números inteiros.') }
    try {
      const novo = await api.pedido({ numero: p.numero, era: p.status, nota, ...leva, ...(aberto || p.status === 'Entregue' ? { saidaEm: saida } : {}), ...(itens.length && m.status !== 'Recusado' && { itens }), ...m })
      mudou(novo); setMotivo(null); avisar(texto); void carregar()
      if (m.status) voltar('admin')
    } catch (e) { setErro(tratar(e)); if (/mudou para/.test((e as Error).message)) void buscar() }
    setIndo('')
  }
  const proximo: [Status, string, string] | null = p.status === 'Recebido' ? ['Em separação', 'Aprovar e separar', `${p.numero} aprovado.`] : p.status === 'Em separação' ? ['Pronto para retirada', 'Marcar como pronto', `${p.numero} pronto para sair.`] : p.status === 'Pronto para retirada' ? ['Entregue', 'Confirmar saída', `${p.numero} saiu. O estoque já baixou.`] : null

  return (
    <Painel titulo={p.numero} fechar={() => voltar('admin')} rodape={motivo !== null ? (
      <div className="flex gap-2"><button type="button" className="btn btn-quieto" onClick={() => setMotivo(null)}>Voltar</button><BotaoProgresso type="button" estado={indo ? 'indo' : 'livre'} indo="Enviando" pronto="Pronto" className="flex-1" onClick={() => void mandar({ status: 'Recusado', motivo }, `${p.numero} ${p.status === 'Recebido' ? 'recusado' : 'cancelado'}. O material voltou para o estoque.`, 'recusar')}>{p.status === 'Recebido' ? 'Recusar pedido' : 'Cancelar pedido'}</BotaoProgresso></div>
    ) : aberto ? (
      <div className="grid gap-2">
        <BotaoProgresso type="button" estado={indo && indo !== 'salvar' ? 'indo' : 'livre'} indo="Salvando" pronto="Pronto" className="w-full !min-h-[52px]" onClick={() => void mandar({ status: proximo![0] }, proximo![2], 'passo')}>{proximo![1]}</BotaoProgresso>
        <div className="flex gap-2">{mexeu && <button type="button" className="btn btn-quieto flex-1 !px-3" disabled={!!indo} onClick={() => void mandar({}, 'Pedido atualizado.', 'salvar')}>Só salvar</button>}{p.status !== 'Pronto para retirada' && <button type="button" className="btn btn-quieto flex-1 !px-3" disabled={!!indo} onClick={() => void mandar({ status: 'Entregue' }, `${p.numero} saiu. O estoque já baixou.`, 'saida')}>Já saiu</button>}<button type="button" className="btn flex-1 !px-3 text-erro" disabled={!!indo} onClick={() => setMotivo('')}>{p.status === 'Recebido' ? 'Recusar' : 'Cancelar'}</button></div>
      </div>
    ) : p.status === 'Entregue' ? (
      <div className="flex gap-2">{mexeu && <button type="button" className="btn btn-acao flex-1" disabled={!!indo} onClick={() => void mandar({}, 'Pedido atualizado.', 'salvar')}>Salvar</button>}<button type="button" className="btn btn-quieto flex-1" disabled={!!indo} onClick={() => void mandar({ status: 'Pronto para retirada' }, `Saída de ${p.numero} desfeita. O material voltou para o estoque.`, 'desfazer')}>Desfazer saída</button></div>
    ) : undefined}>
      {motivo !== null ? (
        <div><label className="rotulo" htmlFor="motivo">Por que não dá para atender?</label><textarea id="motivo" className="campo" rows={4} maxLength={300} autoFocus value={motivo} onChange={(e) => setMotivo(e.target.value)} /><p className="mt-2 text-[15px] text-suave">Aparece para quem pediu, em Meus pedidos.</p><div className="mt-3 flex flex-wrap gap-2">{MOTIVOS.map((x) => <button key={x} type="button" className="btn btn-quieto !min-h-11 !px-4 text-[15px]" onClick={() => setMotivo(x)}>{x}</button>)}</div></div>
      ) : (
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-x-5 gap-y-3 text-[15px]">
            {[['PDV', `${p.pdv.fantasia}`], ['Código', p.pdv.codigo], ['Cliente', p.pdv.nome || 'Não informado'], ['Canal', p.pdv.canal || 'Não informado'], ['Quem pediu', p.vendedor.nome], [p.vendedor.setor ? 'Setor' : 'Função', [p.vendedor.setor, p.vendedor.mesa].filter(Boolean).join(', ') || 'Equipe'], ['Situação', p.status], ['Pedido em', diaCurto(p.criadoEm)]].map(([a, b]) => <div key={a} className="min-w-0"><dt className="text-suave">{a}</dt><dd className="break-words font-semibold">{b}</dd></div>)}
          </dl>
          {p.foraDaBase && <p className="flex gap-2.5 rounded-xl bg-alta p-3.5 text-[15px]"><TriangleAlert size={20} className="shrink-0" />Esse código não estava na base de clientes quando o pedido foi feito.</p>}
          {p.repetido && <p className="flex gap-2.5 rounded-xl bg-[#ffd27a] p-3.5 text-[15px] text-[#2e1f00]"><History size={20} className="shrink-0" /><span>Esse PDV já tinha recebido ou pedido: <strong>{p.repetido}</strong>.</span></p>}
          {p.observacao && <p className="break-words rounded-xl bg-alta p-3.5 text-[15px]">{p.observacao}</p>}
          {p.motivo && <p className="break-words rounded-xl bg-erro-fundo p-3.5 text-[15px]">{p.motivo}</p>}
          <ul className="border-t border-linha">
            {p.itens.map((i) => <li key={i.id} className="flex items-center gap-3 border-b border-linha py-2"><Miniatura m={i} className="h-[60px] w-12" /><span className="min-w-0 flex-1 text-[15px] leading-snug">{i.nome}{((i.por ?? 0) > 1 || (i.medida && i.medida !== 'Unidade')) && <strong className="num block">{porExtenso({ ...i, quantidade: Number(qtd[i.id] ?? i.quantidade) || 0 })}</strong>}</span>
              {aberto ? <input className="campo num !min-h-11 !w-[84px] !px-2 text-center font-bold" inputMode="numeric" aria-label={`Quantidade de ${i.nome}${(i.por ?? 0) > 1 ? ', em unidades' : ''}`} value={qtd[i.id] ?? i.quantidade} onChange={(e) => setQtd({ ...qtd, [i.id]: e.target.value.replace(/\D/g, '').slice(0, 5) })} /> : <strong className="num">{i.quantidade}</strong>}</li>)}
          </ul>
          {valor > 0 && <p className="num flex justify-between text-[15px]"><span className="text-suave">Valor do material</span><strong>{reais(valor)}</strong></p>}
          {(aberto || p.status === 'Entregue') && <><CampoData valor={saida} mudar={setSaida} /><Transporte valor={leva} mudar={(x) => setLeva({ ...leva, ...x })} saidas={saidas} /></>}
          <div><label className="rotulo" htmlFor="nota">Anotação só sua</label><textarea id="nota" className="campo" rows={2} maxLength={400} value={nota} onChange={(e) => setNota(e.target.value)} readOnly={!aberto && p.status !== 'Entregue'} /></div>
        </div>
      )}
      <p role="alert" className="mt-4 text-[15px] font-medium text-erro empty:hidden">{erro}</p>
    </Painel>
  )
}
