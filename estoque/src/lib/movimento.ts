export const suave = [0.22, 0.8, 0.24, 1] as const
export const mola = { type: 'spring', stiffness: 420, damping: 38, mass: 0.9 } as const
/** Passa um pouco do ponto e volta: abas e menus. */
export const elastica = { type: 'spring', stiffness: 460, damping: 30, mass: 0.8 } as const
export const tela = { duration: 0.36, ease: suave } as const
export const micro = { duration: 0.2, ease: suave } as const

export const poucoMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** A miniatura faz uma curva até o carrinho visível. Roda fora do React e não bloqueia nada. */
export function voarParaCarrinho(origem: Element | null, src: string) {
  const alvo = [...document.querySelectorAll('[data-alvo-carrinho]')].filter((e) => !e.closest('[inert]')).map((e) => e.getBoundingClientRect()).find((r) => r.width > 0)
  if (!origem || !alvo || poucoMovimento()) return
  const de = origem.getBoundingClientRect(), lado = Math.min(de.width, de.height, 160)
  const x0 = de.left + (de.width - lado) / 2, y0 = de.top + (de.height - lado) / 2
  const dx = alvo.left + alvo.width / 2 - lado / 2 - x0, dy = alvo.top + alvo.height / 2 - lado / 2 - y0
  const fora = document.createElement('div'), img = new Image()
  img.src = src; img.alt = ''
  fora.style.cssText = `position:fixed;left:${x0}px;top:${y0}px;width:${lado}px;height:${lado}px;z-index:90;pointer-events:none`
  img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:18px'
  fora.append(img); document.body.append(fora)
  // eixo x constante + eixo y com arranque para cima = curva
  const t = { duration: 520, fill: 'forwards' } as const
  fora.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { ...t, easing: 'cubic-bezier(.3,.1,.6,1)' })
  img.animate([{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: `translateY(${Math.min(0, dy) * 0.45 - 60}px) scale(.72)`, opacity: 1, offset: 0.42 }, { transform: `translateY(${dy}px) scale(.14)`, opacity: 0.4 }], { ...t, easing: 'ease-in-out' }).finished.finally(() => fora.remove())
}


/** O cartão inclina na direção do cursor (só com mouse). */
export const inclinar = {
  onPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse') return
    const c = e.currentTarget, r = c.getBoundingClientRect()
    c.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 7}deg`)
    c.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 5}deg`)
  },
  onPointerLeave(e: React.PointerEvent<HTMLElement>) { e.currentTarget.style.removeProperty('--rx'); e.currentTarget.style.removeProperty('--ry') },
}
