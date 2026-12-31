import { Moon, Sun } from 'lucide-react'
import { NA_DEMO } from '../lib/api'
import { useLoja } from '../lib/loja'
import { deOnde } from '../lib/regras'
import { trocar, voltar } from '../lib/rota'
import { Painel } from '../pecas/Camada'

export function Pessoa() {
  const s = useLoja((e) => e.sessao), entrar = useLoja((e) => e.entrar), tema = useLoja((e) => e.tema), alternarTema = useLoja((e) => e.alternarTema)
  const { trocarItens, carregar, avisar } = useLoja.getState()
  return (
    <Painel titulo={s?.vendedor.nome ?? ''}>
      <p className="mb-5 text-suave">{s && deOnde(s.vendedor)}{s?.vendedor.setor && s.vendedor.mesa && `, ${s.vendedor.mesa}`}</p>
      <div className="grid gap-2 pb-4">
        <button type="button" className="btn btn-quieto" onClick={alternarTema}>{tema === 'dark' ? <Sun size={20} /> : <Moon size={20} />}{tema === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}</button>
        <button type="button" className="btn btn-quieto" onClick={() => { trocar('inicio'); trocarItens([]); entrar(null) }}>{s?.vendedor.setor ? 'Sair deste setor' : 'Sair'}</button>
        {NA_DEMO && <button type="button" className="btn text-suave underline underline-offset-4" onClick={async () => { (await import('../lib/demo')).zerarDemo(); trocarItens([]); void carregar(); voltar(); avisar('Demonstração reiniciada.') }}>Reiniciar demonstração</button>}
      </div>
    </Painel>
  )
}
