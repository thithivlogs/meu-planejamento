import { useRef, useState, type ReactNode } from 'react'

/** Segurar para confirmar: o botão enche enquanto fica apertado. Soltou antes, nada acontece. */
export function Segurar({ children, fazer, disabled, ms = 900 }: { children: ReactNode; fazer: () => void; disabled?: boolean; ms?: number }) {
  const [vai, setVai] = useState(false), t = useRef(0), apertou = useRef(false)
  const comeca = () => { if (disabled || t.current) return; apertou.current = true; setVai(true); t.current = window.setTimeout(() => { t.current = 0; setVai(false); fazer() }, ms) }
  const para = () => { clearTimeout(t.current); t.current = 0; setVai(false) }
  return (
    <button type="button" disabled={disabled} className="btn relative select-none overflow-hidden bg-erro-fundo text-erro [-webkit-touch-callout:none]"
      onPointerDown={(e) => { if (e.button === 0) comeca() }} onPointerUp={para} onPointerLeave={para} onPointerCancel={para} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); comeca() } }} onKeyUp={para} onBlur={para}
      // leitor de tela aciona o clique direto, sem apertar
      onClick={(e) => { if (e.detail === 0 && !apertou.current) fazer(); apertou.current = false }}>
      <span aria-hidden className="absolute inset-0 origin-left bg-erro/30" style={{ transform: `scaleX(${vai ? 1 : 0})`, transition: `transform ${vai ? ms : 220}ms ${vai ? 'linear' : 'ease-out'}` }} />
      <span className="relative">{children}</span>
    </button>
  )
}
