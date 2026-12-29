import type { Material } from '../tipos'

export const foto = (codigo: string, tam: 400 | 1200 = 400) => `./fotos/${codigo}-${tam}.webp`

export function Miniatura({ m, className = '' }: { m: Pick<Material, 'codigo'>; className?: string }) {
  return (
    <span className={`nicho block shrink-0 ${className}`}>
      <img className="foto p-1" src={foto(m.codigo)} alt="" width={400} height={400} loading="lazy" decoding="async" />
    </span>
  )
}
