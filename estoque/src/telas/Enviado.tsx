import { useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useRef, useState } from 'react'
import { SITE } from '../config/site'
import { suave } from '../lib/movimento'
import { ir, trocar } from '../lib/rota'

/** Segundo do vídeo em que o lacre bate na caixa. É a deixa para o número entrar. */
const LACRE = 1.9
const MASCARA = 'radial-gradient(50% 50% at 50% 50%, #000 58%, transparent 99%)'

/** A cena 3D: os materiais caem na caixa, ela fecha, recebe o lacre e solta papel picado. Sem vídeo, mostra a foto final. */
export function Enviado({ numero }: { numero: string }) {
  const calmo = useReducedMotion(), video = useRef<HTMLVideoElement>(null)
  const [fase, setFase] = useState<'espera' | 'video' | 'foto'>(calmo ? 'foto' : 'espera'), [bateu, setBateu] = useState(!!calmo)
  useEffect(() => {
    if (fase === 'foto') return setBateu(true)
    // internet lenta ou vídeo bloqueado: não deixa ninguém esperando
    const t = setTimeout(() => (fase === 'espera' ? setFase('foto') : setBateu(true)), fase === 'espera' ? 1500 : LACRE * 1000 + 600)
    return () => clearTimeout(t)
  }, [fase])
  const surge = (i: number) => ({ initial: false as const, animate: bateu ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 }, transition: { duration: calmo ? 0 : 0.5, ease: suave, delay: bateu && !calmo ? i * 0.08 : 0 } })

  return (
    <main className="noite relative grid min-h-dvh items-center overflow-hidden bg-[#07140b] text-white lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_34%,#174a26,transparent)] lg:bg-[radial-gradient(46%_70%_at_28%_52%,#174a26,transparent)]" />
      <div className="relative mx-auto aspect-[4/5] w-[min(100%,56dvh)] lg:w-[min(100%,82dvh)]" style={{ maskImage: MASCARA, WebkitMaskImage: MASCARA }}>
        {fase !== 'video' && fase !== 'espera' && <img src="./cenas/caixa.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />}
        {fase !== 'foto' && (
          <video ref={video} src="./cenas/caixa.mp4" aria-hidden muted playsInline autoPlay disablePictureInPicture className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${fase === 'video' ? '' : 'opacity-0'}`}
            onPlaying={() => setFase('video')} onError={() => setFase('foto')} onTimeUpdate={(e) => { if (e.currentTarget.currentTime >= LACRE) setBateu(true) }} />
        )}
      </div>
      <div className="relative px-5 pb-10 max-lg:-mt-10 max-lg:text-center lg:pr-16">
        <m.p {...surge(0)} className="text-lg font-semibold text-[#82d293]">Pedido enviado</m.p>
        <m.h1 {...surge(1)} className="num mt-1 whitespace-nowrap text-[clamp(64px,19vw,84px)] font-extrabold lg:text-[clamp(84px,9.4vw,148px)]">{numero}</m.h1>
        <m.p {...surge(2)} className="mt-3 max-w-[36ch] text-white/85 max-lg:mx-auto lg:text-lg">O Trade já recebeu. Quando ficar pronto, retire no {SITE.retirada}.</m.p>
        <div className="mt-7 flex flex-col gap-2 lg:mt-9 lg:flex-row">
          <button type="button" className="btn btn-acao !min-h-14 text-[17px] [--acao-forte:#fff] [--acao:#f4f7f1] [--acao-forte:#ffffff] [--sobre-acao:#0f3a1b]" onClick={() => ir('pedidos')}>Acompanhar pedido</button>
          <button type="button" className="btn !min-h-14 hover:bg-white/10" onClick={() => trocar('inicio')}>Voltar ao catálogo</button>
        </div>
      </div>
    </main>
  )
}
