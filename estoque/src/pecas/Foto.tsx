import { Package } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NA_DEMO } from '../lib/api'
import { buscarFotos, fotoPronta } from '../lib/fotos'
import { useLoja } from '../lib/loja'
import type { Foto as Enviada } from '../tipos'

type Alvo = { codigo: string; foto?: Enviada; versaoFoto?: string }
/** Foto enviada pelo administrador ou, na demonstração, a imagem de estúdio. */
export const foto = (x: Alvo, tam: 'p' | 'g' = 'p') => x.foto?.[tam] ?? fotoPronta(x, tam) ?? fotoPronta(x, 'p') ?? (NA_DEMO && !x.versaoFoto ? `./fotos/${x.codigo}-${tam}.webp` : '')

const vazias = new Set<string>()
/** Imagem 4:5. Sem foto cadastrada, mostra um desenho neutro no lugar. */
export function Foto({ x, tam = 'p', alt = '', className = '', cedo, onLoad }: { x: Alvo; tam?: 'p' | 'g'; alt?: string; className?: string; cedo?: boolean; onLoad?: () => void }) {
  useLoja((e) => e.fotosV)
  const src = foto(x, tam)
  useEffect(() => {
    if (tam !== 'g' || !x.versaoFoto) return
    const { sessao, admin } = useLoja.getState(), comoAdmin = !!admin && location.hash.startsWith('#admin')
    if (comoAdmin || sessao) void buscarFotos([x], 'g', comoAdmin ? admin : sessao!.token, comoAdmin, () => useLoja.setState((e) => ({ fotosV: e.fotosV + 1 })))
  }, [x, tam])
  const [falhou, setFalhou] = useState('')
  if (!src || falhou === src || vazias.has(src)) return <span role={alt ? 'img' : undefined} aria-label={alt || undefined} className={`grid h-full w-full place-items-center bg-alta text-suave ${className}`}><Package strokeWidth={1.2} className="h-2/5 w-2/5" /></span>
  return <img className={`foto ${className}`} src={src} alt={alt} width={tam === 'p' ? 400 : 800} height={tam === 'p' ? 500 : 1000} loading={cedo ? 'eager' : 'lazy'} fetchPriority={cedo ? 'high' : undefined} decoding="async" draggable={false} onLoad={onLoad} onError={() => { vazias.add(src); setFalhou(src) }} />
}

export function Miniatura({ m, className = '' }: { m: Alvo; className?: string }) {
  // pedidos antigos só guardam o código, então procura a foto atual no catálogo
  const atual = useLoja((e) => e.materiais?.find((x) => x.codigo === m.codigo))
  return <span className={`block shrink-0 overflow-hidden rounded-xl bg-alta ${className}`}><Foto x={atual ?? m} /></span>
}
