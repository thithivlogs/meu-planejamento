import * as m from 'motion/react-m'

/** Título que sobe linha por linha, saindo de trás de uma borda invisível. */
export function Linhas({ children, atraso = 0 }: { children: string[]; atraso?: number }) {
  return children.map((t, i) => (
    <span key={i} className="-mb-[.16em] block overflow-hidden pb-[.16em]">
      <m.span className="block" initial={{ y: '112%' }} animate={{ y: 0 }} transition={{ duration: 0.7, delay: atraso + i * 0.09, ease: [0.16, 0.9, 0.2, 1] }}>{t}{' '}</m.span>
    </span>
  ))
}
