import { Download, FileSpreadsheet, Upload, Users } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import type { ApiAdmin, TipoPlanilha } from '../../lib/api'
import { baixarExcel, CAMPOS, converter, dataDe, lerArquivo, lerTexto, mapear, type Aba, type Celula } from '../../lib/excel'
import { useLoja } from '../../lib/loja'
import { ir } from '../../lib/rota'
import { Equipe } from './Equipe'
import { BotaoProgresso } from '../../pecas/BotaoProgresso'
import type { Base, Ficha, Saida } from '../../tipos'

const TIPOS: Record<TipoPlanilha, { nome: string; explica: string; aviso: string }> = {
  hierarquia: { nome: 'Hierarquia', explica: 'Setor e nome de cada vendedor. É o que libera o acesso.', aviso: 'Pode ser a sua aba Base_Clientes: o site tira dela um vendedor por setor. A lista nova substitui a atual. Setor que não estiver nela perde o acesso.' },
  clientes: { nome: 'Base de clientes', explica: 'Código, nome fantasia, cliente e canal de cada PDV.', aviso: 'A base nova substitui a atual por inteiro. Pode enviar a Base_Clientes completa: os inativos ficam de fora sozinhos.' },
  materiais: { nome: 'Estoque contado', explica: 'Materiais e quantidades da sua contagem.', aviso: 'Atualiza a quantidade dos materiais que já existem e cria os que faltam. Nada é apagado.' },
  codigos: { nome: 'Só os códigos', explica: 'Código Pier e SAP dos materiais que já estão no site.', aviso: 'Envie a mesma planilha do estoque. Aqui só entram os códigos: quantidade, foto e o que está à mostra continuam como estão.' },
  saidas: { nome: 'Controle de saída', explica: 'O que já foi, o que está programado e o que falta chegar.', aviso: 'Só registra o histórico dos PDVs. O estoque contado não muda. Enviar a mesma planilha de novo não duplica, e o que você já mexeu aqui no site fica como está.' },
}
const mostrar = (v: Celula) => (v instanceof Date ? v.toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : String(v ?? ''))
const nTexto = (n: number, um: string, mais: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : mais}`

export function Planilhas({ rota, api, base, trocarBase, fichas, saidas, buscar }: { rota: string; trocarBase: (b: Base) => void; api: ApiAdmin; base: Base | null; fichas: Ficha[] | null; saidas: Saida[] | null; buscar: () => Promise<void> }) {
  const [tipo, setTipo] = useState<TipoPlanilha | null>(null)
  const tem: Record<TipoPlanilha, string> = {
    hierarquia: base ? nTexto(base.setores.length, 'setor', 'setores') : '', clientes: base ? nTexto(base.clientes, 'cliente', 'clientes') : '',
    materiais: fichas ? nTexto(fichas.length, 'material', 'materiais') : '', codigos: fichas ? nTexto(fichas.filter((f) => f.pier || f.sap).length, 'com código', 'com código') : '', saidas: base ? nTexto(base.historico, 'linha', 'linhas') : '',
  }
  if (tipo) return <Importar key={tipo} tipo={tipo} api={api} sair={() => setTipo(null)} pronto={buscar} />
  const velho = !!base && (base.versao ?? 0) < 3
  return (
    <>
      <h1 className="text-[38px] font-extrabold md:text-[56px]">Planilhas</h1>
      {base?.equipe && <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-superficie p-5 md:p-7" style={{ boxShadow: 'var(--sombra)' }}>
        <div className="flex min-w-0 flex-1 basis-72 gap-4"><Users aria-hidden size={26} className="mt-0.5 shrink-0 text-marca" /><div><h2 className="text-[26px]">Quem entra pelo nome</h2><p className="mt-1 text-suave">Supervisão, gestão e Trade fazem pedido sem setor. {base.equipe.length ? `Hoje: ${nTexto(base.equipe.length, 'pessoa', 'pessoas')}.` : 'Ainda não tem ninguém.'}</p></div></div>
        <button type="button" className="btn btn-quieto" onClick={() => ir('admin-equipe')}>{base.equipe.length ? 'Ver a lista' : 'Incluir pessoas'}</button>
      </section>}
      <AnimatePresence>{rota === 'admin-equipe' && base?.equipe && <Equipe equipe={base.equipe} api={api} mudou={trocarBase} />}</AnimatePresence>
      <Baixar fichas={fichas} saidas={saidas} />
      <h2 className="mb-1 mt-10 text-[28px]">Enviar</h2>
      <p className="mb-4 text-suave">Aceita .xlsx, .csv ou as células copiadas do Excel. Você confere tudo antes de gravar.</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {(Object.keys(TIPOS) as TipoPlanilha[]).map((t) => (
          <li key={t}><button type="button" disabled={velho} className="disabled:pointer-events-none disabled:opacity-60 flex h-full w-full items-start gap-4 rounded-[22px] bg-superficie p-5 text-left transition-colors hover:bg-alta" style={{ boxShadow: 'var(--sombra)' }} onClick={() => setTipo(t)}>
            <Upload aria-hidden size={22} className="mt-0.5 shrink-0 text-marca" /><span><strong className="block text-lg leading-tight">{TIPOS[t].nome}</strong><span className="mt-1 block text-[15px] text-suave">{TIPOS[t].explica}</span><span className="num mt-2 block text-[15px] font-semibold">{tem[t] && `Hoje: ${tem[t]}`}</span></span></button></li>
        ))}
      </ul>
    </>
  )
}

function Baixar({ fichas, saidas }: { fichas: Ficha[] | null; saidas: Saida[] | null }) {
  const [de, setDe] = useState(''), [ate, setAte] = useState(''), [indo, setIndo] = useState(false)
  async function baixar() {
    if (!fichas || !saidas) return
    setIndo(true)
    // o que ainda não saiu entra sempre, porque é o que está pendente hoje
    const l = saidas.filter((s) => s.situacao !== 'Entregue' || ((!de || dataDe(s) >= de) && (!ate || dataDe(s) <= ate)))
    try { await baixarExcel(fichas, l, `estoque-trade-${new Date().toLocaleDateString('sv')}.xlsx`) } catch { useLoja.getState().avisar('Não consegui gerar a planilha. Tente de novo.') }
    setIndo(false)
  }
  return (
    <section className="mt-5 rounded-[24px] bg-superficie p-5 md:p-7" style={{ boxShadow: 'var(--sombra)' }}>
      <div className="flex gap-4"><FileSpreadsheet aria-hidden size={26} className="mt-0.5 shrink-0 text-marca" /><div><h2 className="text-[26px]">Baixar em Excel</h2><p className="mt-1 text-suave">Um arquivo com quatro abas: estoque de hoje, entregues, a entregar e investido por PDV. Vai com placa, motorista e comentário.</p></div></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div><label className="rotulo" htmlFor="de">Entregues de</label><input id="de" type="date" className="campo num" value={de} onChange={(e) => setDe(e.target.value)} /></div>
        <div><label className="rotulo" htmlFor="ate">até</label><input id="ate" type="date" className="campo num" value={ate} min={de} onChange={(e) => setAte(e.target.value)} /></div>
        <BotaoProgresso type="button" estado={indo ? 'indo' : 'livre'} indo="Gerando" pronto="Pronto" className="!min-h-[50px]" disabled={!fichas || !saidas} onClick={() => void baixar()}><Download size={20} />Baixar planilha</BotaoProgresso>
      </div>
      <p className="mt-2 text-sm text-suave">Sem datas, vem tudo.</p>
    </section>
  )
}

function Importar({ tipo, api, sair, pronto }: { tipo: TipoPlanilha; api: ApiAdmin; sair: () => void; pronto: () => Promise<void> }) {
  const [abas, setAbas] = useState<Aba[]>([]), [qual, setQual] = useState(0), [cab, setCab] = useState(0), [mapa, setMapa] = useState<Record<string, number>>({})
  const [erro, setErro] = useState(''), [indo, setIndo] = useState(false), arquivo = useRef<HTMLInputElement>(null)
  const linhas = abas[qual]?.linhas, t = TIPOS[tipo], campos = CAMPOS[tipo]
  const usar = (l: Aba[], i: number) => { const r = mapear(tipo, l[i].linhas); setAbas(l); setQual(i); setCab(r.linha); setMapa(r.mapa); setErro('') }
  const receber = (l: Aba[]) => {
    if (!l.length) return setErro('Não achei nenhuma linha preenchida.')
    // na contagem, a aba mais nova costuma ser a última
    const pontos = l.map((a) => mapear(tipo, a.linhas).pontos)
    // começa pela aba em que mais colunas foram reconhecidas
    usar(l, l.reduce((m, _a, i) => { const d = pontos[i] - pontos[m]; return d > 0 || (!d && (tipo === 'materiais' || tipo === 'codigos')) ? i : m }, 0))
  }
  const lido = useMemo(() => (linhas ? converter(tipo, linhas, cab, mapa) : null), [linhas, cab, mapa, tipo])
  const falta = campos.filter((c) => c.precisa && !(mapa[c.id] >= 0)), semPdv = tipo === 'saidas' && !(mapa.pdv >= 0) && !(mapa.fantasia >= 0)
  const cabecalho = linhas?.[cab] ?? [], usados = campos.filter((c) => mapa[c.id] >= 0 && !c.so)

  async function gravar() {
    if (!lido?.linhas.length || indo) return
    setErro(''); setIndo(true)
    try {
      const r = await api.importar(tipo, lido.linhas)
      await pronto()
      useLoja.getState().avisar(`${t.nome}: ${(tipo === 'codigos' ? nTexto(r.gravadas, 'material com código', 'materiais com código') : nTexto(r.gravadas, 'linha gravada', 'linhas gravadas'))}${r.novos ? `, ${nTexto(r.novos, 'nova', 'novas')}` : ''}.${tipo === 'materiais' && r.novos ? ' Os novos entram desligados: ligue em Materiais o que o vendedor pode ver.' : ''}${r.faltou?.length ? ` Não achei no site: ${r.faltou.slice(0, 3).join(', ')}${r.faltou.length > 3 ? ` e mais ${r.faltou.length - 3}` : ''}.` : ''}`)
      sair()
    } catch (e) { setErro(useLoja.getState().tratar(e, 'A internet caiu no meio do envio. Confira se já gravou antes de enviar de novo.')); setIndo(false) }
  }

  return (
    <section>
      <button type="button" className="btn -ml-2.5 !px-2.5" onClick={sair}>Voltar para planilhas</button>
      <h1 className="mt-1 text-[34px] font-extrabold md:text-[48px]">{t.nome}</h1>
      <p className="mb-5 mt-2 max-w-[62ch] text-suave">{t.aviso}</p>
      <input ref={arquivo} type="file" hidden accept=".xlsx,.csv,.txt,.tsv" data-planilha onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setErro(''); try { receber(await lerArquivo(f)) } catch (x) { setErro((x as Error).message) } }} />
      {!linhas ? (
        <div className="grid gap-4 md:grid-cols-2">
          <button type="button" className="grid min-h-44 place-content-center justify-items-center gap-3 rounded-[24px] border-2 border-dashed border-[var(--contorno)] p-6 text-center transition-colors hover:bg-superficie" onClick={() => arquivo.current?.click()}
            onDragOver={(e) => e.preventDefault()} onDrop={async (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) try { receber(await lerArquivo(f)) } catch (x) { setErro((x as Error).message) } }}><Upload size={28} className="text-marca" /><strong className="text-lg">Escolher a planilha</strong><span className="text-[15px] text-suave">No computador, dá para arrastar até aqui</span></button>
          <div><label className="rotulo" htmlFor="colar">Ou cole as células do Excel</label><textarea id="colar" className="campo num h-36 whitespace-pre" placeholder="Copie com a linha dos títulos" onPaste={(e) => { const x = e.clipboardData.getData('text'); if (x.includes('\n')) { e.preventDefault(); receber([{ nome: 'Colado', linhas: lerTexto(x) }]) } }} /></div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {abas.length > 1 && <div><label className="rotulo" htmlFor="aba">Aba da planilha</label><select id="aba" className="campo" value={qual} onChange={(e) => usar(abas, Number(e.target.value))}>{abas.map((a, i) => <option key={i} value={i}>{a.nome}</option>)}</select></div>}
            <div><label className="rotulo" htmlFor="cab">Linha dos títulos</label><select id="cab" className="campo" value={cab} onChange={(e) => setCab(Number(e.target.value))}>{linhas.slice(0, 25).map((l, i) => <option key={i} value={i}>{`${i + 1}: ${Array.from(l, mostrar).filter(Boolean).slice(0, 4).join(', ').slice(0, 70)}`}</option>)}</select></div>
          </div>
          <fieldset><legend className="mb-3 font-titulo text-xl font-bold">Qual coluna é o quê?</legend>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{campos.map((c) => <div key={c.id}><label className="rotulo" htmlFor={`c-${c.id}`}>{c.nome}{c.precisa && <span className="font-normal text-suave"> (precisa)</span>}</label><select id={`c-${c.id}`} className="campo !px-3" value={mapa[c.id] ?? -1} onChange={(e) => setMapa({ ...mapa, [c.id]: Number(e.target.value) })}><option value={-1}>Não tem</option>{Array.from(cabecalho, (h, i) => <option key={i} value={i}>{mostrar(h) || `Coluna ${i + 1}`}</option>)}</select></div>)}</div>
          </fieldset>
          {lido && <>
            <p role="status" className="num text-lg"><strong>{nTexto(lido.linhas.length, 'linha pronta', 'linhas prontas')}</strong>{lido.erros.length > 0 && <span className="text-erro">, {nTexto(lido.erros.length, 'fica de fora', 'ficam de fora')}</span>}</p>
            {lido.pulados.length > 0 && <p className="num !mt-1 text-[15px] text-suave">Tirei {lido.pulados.map((x) => `${x.n.toLocaleString('pt-BR')} ${x.motivo}`).join(', ')}.</p>}
            <div className="rolagem rounded-[18px] bg-superficie" tabIndex={0} role="region" aria-label="Prévia das linhas"><table className="w-full whitespace-nowrap text-left text-[15px]"><thead><tr>{[...usados, ...(tipo === 'saidas' && !(mapa.situacao >= 0) ? [{ id: 'situacao', nome: 'Situação' }] : [])].map((c) => <th key={c.id} className="px-4 py-3 font-semibold text-suave">{c.nome}</th>)}</tr></thead>
              <tbody>{lido.linhas.slice(0, 8).map((l, i) => <tr key={i} className="border-t border-linha">{[...usados.map((c) => c.id), ...(tipo === 'saidas' && !(mapa.situacao >= 0) ? ['situacao'] : [])].map((c) => <td key={c} className="num max-w-72 truncate px-4 py-2.5">{l[c]}</td>)}</tr>)}</tbody></table></div>
            {lido.erros.length > 0 && <details className="rounded-[18px] bg-alta px-4 py-1"><summary className="flex min-h-11 cursor-pointer items-center font-semibold">Ver as linhas que ficam de fora</summary><ul className="num pb-3 text-[15px]">{lido.erros.slice(0, 50).map((e) => <li key={e.linha}>Linha {e.linha}: {e.motivo}</li>)}{lido.erros.length > 50 && <li>E mais {lido.erros.length - 50}.</li>}</ul></details>}
          </>}
          {(falta.length > 0 || semPdv) && <p className="font-medium text-erro">Falta indicar: {[...falta.map((c) => c.nome), ...(semPdv ? ['Código do PDV ou nome fantasia'] : [])].join(', ')}.</p>}
          <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-quieto" disabled={indo} onClick={() => setAbas([])}>Trocar arquivo</button><BotaoProgresso type="button" estado={indo ? 'indo' : 'livre'} indo="Gravando" pronto="Pronto" disabled={!lido?.linhas.length || falta.length > 0 || semPdv} onClick={() => void gravar()}>Gravar {nTexto(lido?.linhas.length ?? 0, 'linha', 'linhas')}</BotaoProgresso></div>
        </div>
      )}
      <p role="alert" className="mt-4 font-medium text-erro empty:hidden">{erro}</p>
    </section>
  )
}
