import { useEffect, useState, type FormEvent } from 'react'
import type { ApiAdmin } from '../../lib/api'
import { useLoja } from '../../lib/loja'
import { voltar } from '../../lib/rota'
import { Painel } from '../../pecas/Camada'
import type { Aviso } from '../../tipos'

const quando = (s: string) => new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/** Para onde vai o email quando entra pedido novo. */
export function Avisos({ api, aviso, mudou }: { api: ApiAdmin; aviso: Aviso | null; mudou: (a: Aviso) => void }) {
  const [texto, setTexto] = useState(aviso?.para.join('\n') ?? ''), [erro, setErro] = useState(''), [indo, setIndo] = useState('')
  const { avisar, tratar } = useLoja.getState(), para = texto.split(/[\s,;]+/).filter(Boolean), salvo = !!aviso && aviso.para.join() === para.join().toLowerCase()
  useEffect(() => { if (aviso) setTexto(aviso.para.join('\n')) }, [aviso])
  async function mandar(m: Parameters<ApiAdmin['aviso']>[0], nome: string, ok: string) {
    if (indo) return
    setErro(''); setIndo(nome)
    try { mudou(await api.aviso(m)); avisar(ok) } catch (e) { setErro(tratar(e)) }
    setIndo('')
  }
  const salvar = (e: FormEvent) => { e.preventDefault(); void mandar({ para, ligado: para.length > 0 }, 'salvar', para.length ? 'Aviso ligado.' : 'Aviso desligado.') }
  return (
    <Painel titulo="Aviso por email" fechar={() => voltar('admin')}>
      <form className="space-y-4" onSubmit={salvar} noValidate>
        <p className="text-suave">Quando um vendedor envia um pedido, chega um email com o PDV, os materiais e as quantidades. Quem manda é o Gmail dono da planilha.</p>
        <div>
          <label className="rotulo" htmlFor="para">Mandar para</label>
          <textarea id="para" className="campo" rows={3} inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="voce@empresa.com.br" value={texto} onChange={(e) => setTexto(e.target.value)} aria-describedby="ajuda-para" />
          <p id="ajuda-para" className="mt-1 text-sm text-suave">Até 3 emails, um por linha. Pode ser o do trabalho e o pessoal.</p>
        </div>
        <p role="alert" className="rounded-xl bg-erro-fundo p-3.5 text-[15px] empty:hidden">{erro}</p>
        <button className="btn btn-acao w-full" disabled={!aviso || !!indo || (salvo && aviso.ligado) || (!para.length && !aviso.ligado)}>{indo === 'salvar' ? 'Salvando' : salvo && aviso.ligado ? 'Aviso ligado' : para.length ? 'Salvar e ligar' : 'Salvar'}</button>
        {aviso && aviso.para.length > 0 && <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-quieto !px-3" disabled={!!indo || !salvo} onClick={() => void mandar({ testar: true }, 'testar', 'Teste enviado. Confira a caixa de entrada e o lixo eletrônico.')}>{indo === 'testar' ? 'Enviando' : 'Mandar um teste'}</button>
          {aviso.ligado && <button type="button" className="btn !px-3 text-suave" disabled={!!indo} onClick={() => void mandar({ ligado: false }, 'desligar', 'Aviso desligado.')}>Desligar</button>}
        </div>}
        {aviso?.ultimo.quando && <p className="num text-[15px] text-suave">{aviso.ultimo.erro ? `Não saiu ${quando(aviso.ultimo.quando)}${aviso.ultimo.pedido ? `, pedido ${aviso.ultimo.pedido}` : ''}. ${aviso.ultimo.erro}` : `Último email: ${quando(aviso.ultimo.quando)}${aviso.ultimo.pedido ? `, pedido ${aviso.ultimo.pedido}` : ', teste'}.`}</p>}
      </form>
    </Painel>
  )
}
