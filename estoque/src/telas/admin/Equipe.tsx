import { X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { ApiAdmin } from '../../lib/api'
import { useLoja } from '../../lib/loja'
import { voltar } from '../../lib/rota'
import { Painel } from '../../pecas/Camada'
import type { Base } from '../../tipos'

/** Supervisão, gestão e Trade: quem faz pedido com o nome, sem setor. */
export function Equipe({ equipe, api, mudou }: { equipe: NonNullable<Base['equipe']>; api: ApiAdmin; mudou: (b: Base) => void }) {
  const [nome, setNome] = useState(''), [funcao, setFuncao] = useState(''), [pin, setPin] = useState(''), [erro, setErro] = useState(''), [indo, setIndo] = useState(false)
  // o PIN de quem já está na lista não volta para a tela: sem ele no envio, o servidor mantém
  const atuais = equipe.map((x) => ({ nome: x.nome, funcao: x.funcao }))
  async function gravar(lista: Parameters<ApiAdmin['equipe']>[0], ok: string) {
    if (indo) return false
    setErro(''); setIndo(true)
    try { mudou(await api.equipe(lista)); useLoja.getState().avisar(ok); setIndo(false); return true } catch (e) { setErro(useLoja.getState().tratar(e)); setIndo(false); return false }
  }
  const incluir = async (e: FormEvent) => {
    e.preventDefault()
    if (await gravar([...atuais, { nome, funcao, pin }], `${nome.trim()} já pode entrar.`)) { setNome(''); setPin(''); document.getElementById('eq-nome')?.focus() }
  }
  return (
    <Painel titulo="Quem entra pelo nome" fechar={() => voltar('admin-planilhas')}>
      <p className="mb-5 text-suave">Só entra quem está aqui, porque o site fica aberto na internet. Os vendedores já entram pelo setor ou pelo nome da hierarquia.</p>
      <form className="grid grid-cols-2 gap-3" onSubmit={incluir} noValidate>
        <div className="col-span-2"><label className="rotulo" htmlFor="eq-nome">Nome e sobrenome</label><input id="eq-nome" className="campo" maxLength={80} autoCapitalize="words" autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
        <div><label className="rotulo" htmlFor="eq-funcao">Função</label><input id="eq-funcao" className="campo" maxLength={40} list="eq-funcoes" autoComplete="off" value={funcao} onChange={(e) => setFuncao(e.target.value)} /><datalist id="eq-funcoes">{['Trade', 'Supervisão', 'Gestão'].map((x) => <option key={x}>{x}</option>)}</datalist></div>
        <div><label className="rotulo" htmlFor="eq-pin">PIN, se quiser</label><input id="eq-pin" className="campo num" inputMode="numeric" maxLength={8} autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} /></div>
        <p role="alert" className="col-span-2 text-[15px] font-medium text-erro empty:hidden">{erro}</p>
        <button className="btn btn-acao col-span-2" disabled={!nome.trim() || indo}>{indo ? 'Salvando' : 'Incluir'}</button>
      </form>
      {equipe.length > 0 && <ul className="mt-6 border-t border-linha">{equipe.map((x) => (
        <li key={x.nome} className="flex items-center gap-3 border-b border-linha py-2"><span className="min-w-0 flex-1"><strong className="block break-words">{x.nome}</strong><span className="text-[15px] text-suave">{[x.funcao, x.pin && 'com PIN'].filter(Boolean).join(', ') || 'Sem função'}</span></span>
          <button type="button" className="btn-icone" aria-label={`Tirar ${x.nome}`} disabled={indo} onClick={() => void gravar(atuais.filter((y) => y.nome !== x.nome), `${x.nome} não entra mais.`)}><X size={20} /></button></li>
      ))}</ul>}
    </Painel>
  )
}
